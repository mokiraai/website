"""The website, kept up to date with what's published.

Every few seconds `check` compares what's published here with what the
website last took, by a digest of the post files; when they differ it
schedules `run_sync`, which writes the difference straight onto the
website's branch in one commit. A post no longer published has its file
taken out. The check reschedules itself, so the chain runs as long as
the app does; `update_now` lets an editor update at once.

Before its first update, a CMS takes in the posts the website already
has (`take_in`), so a new CMS keeps them rather than taking them out.

Borrowed from the Reboot editor's staging servicer.
"""

import hashlib
import logging
import os
from dataclasses import dataclass
from datetime import timedelta

from access import is_editor
from export import content_dir, published_files
from mokira.v1.cms import AlreadySyncingError, ContentFile, WebsiteState
from mokira.v1.cms_rbt import Blog, Website
from publishing import now_iso
from reboot.aio.auth.authorizers import allow_if, is_app_internal
from reboot.aio.contexts import (
    EffectValidation,
    ReaderContext,
    TransactionContext,
    WorkflowContext,
    WriterContext,
)
from reboot.aio.workflows import at_least_once
from repository import RepositoryProblem, SyncOutcome, sync_files
from take_in import UnreadablePost, read_posts
from website_github import branch, open_repository, repository_name, site_url

WEBSITE_ID = "site"

UP_TO_DATE = "The website already has everything published here."

TAKING_IN = "Taking in the posts the website already has…"

BLOG_ID = "mokira"

logger = logging.getLogger(__name__)


def check_every() -> timedelta:
    """How often the regular check looks for published changes."""
    return timedelta(seconds=float(os.environ.get("WEBSITE_CHECK_SECONDS", "10")))


def digest(files: list[ContentFile]) -> str:
    """One digest of every file's path and words, so a check can tell in
    one comparison whether anything changed."""
    hasher = hashlib.sha256()
    for file in sorted(files, key=lambda file: file.path):
        hasher.update(file.path.encode())
        hasher.update(b"\0")
        hasher.update(file.content.encode())
        hasher.update(b"\0")
    return hasher.hexdigest()


def _plural(count: int, one: str) -> str:
    return f"{count} {one}{'' if count == 1 else 's'}"


def _outcome_message(outcome: SyncOutcome) -> str:
    parts = []
    if outcome.sent:
        parts.append(f"{_plural(len(outcome.sent), 'changed file')} written")
    if outcome.removed:
        parts.append(f"{_plural(len(outcome.removed), 'file')} taken out")
    return "Website updated: " + " and ".join(parts) + "."


def _problem(error: Exception) -> str:
    """An update's failure, in words an editor can act on."""
    if isinstance(error, RepositoryProblem):
        return str(error)
    logger.exception("Updating the website failed", exc_info=error)
    return "Updating the website failed: GitHub didn't take the change."


@dataclass
class ReadResult:
    files: dict[str, str]
    problem: str


@dataclass
class SyncResult:
    outcome: SyncOutcome | None
    problem: str
    at: str


class WebsiteServicer(Website.Servicer):

    def authorizer(self):
        app_only = allow_if(all=[is_app_internal])
        editors = allow_if(all=[is_editor])
        return Website.Authorizer(
            start=app_only,
            status=editors,
            check=app_only,
            update_now=editors,
            take_in=app_only,
            run_sync=app_only,
        )

    async def start(
        self,
        context: WriterContext,
    ) -> None:
        self.state.active = True
        await self.ref().schedule().check(context)

    async def status(
        self,
        context: ReaderContext,
    ) -> Website.StatusResponse:
        repository = repository_name()
        return Website.StatusResponse(
            repository=repository,
            branch=branch(),
            syncing=self.state.syncing,
            last_synced_at=self.state.last_synced_at,
            last_commit_url=(
                f"https://github.com/{repository}/commit/"
                f"{self.state.last_commit}"
                if repository and self.state.last_commit else ""
            ),
            message=self.state.message,
            failed=self.state.failed,
            site_url=site_url(),
        )

    async def _begin(self, context: TransactionContext) -> None:
        files = await published_files(context)
        self.state.syncing = True
        self.state.files = files
        self.state.pending_digest = digest(files)
        self.state.failed = False
        self.state.message = "Updating the website…"
        await self.ref().schedule().run_sync(context)

    async def _begin_take_in(self, context: TransactionContext) -> None:
        self.state.taking_in = True
        self.state.failed = False
        self.state.message = TAKING_IN
        await self.ref().schedule().take_in(context)

    async def check(
        self,
        context: TransactionContext,
    ) -> None:
        if repository_name() == "":
            pass
        elif not self.state.took_in:
            # Nothing is written until the website's posts are taken in. A
            # take-in that failed waits for an editor's "Update the website
            # now" rather than asking GitHub again every few seconds.
            if not self.state.taking_in and not self.state.failed:
                await self._begin_take_in(context)
        elif not self.state.syncing:
            files = await published_files(context)
            if digest(files) != self.state.synced_digest:
                await self._begin(context)
        if self.state.active:
            await self.ref().schedule(when=check_every()).check(context)

    async def update_now(
        self,
        context: TransactionContext,
    ) -> None:
        if self.state.syncing or self.state.taking_in:
            raise Website.UpdateNowAborted(AlreadySyncingError())
        if repository_name() == "":
            self.state.failed = True
            self.state.message = (
                "No website is set up: set SITE_REPOSITORY to `owner/name`."
            )
            return
        if not self.state.took_in:
            await self._begin_take_in(context)
            return
        await self._begin(context)

    @classmethod
    async def take_in(
        cls,
        context: WorkflowContext,
    ) -> None:

        async def read() -> ReadResult:
            try:
                repository = await open_repository()
                files = await repository.read_files(branch(), content_dir())
                return ReadResult(files, "")
            except RepositoryProblem as error:
                return ReadResult({}, str(error))
            # Anything else (GitHub down, a timeout) is raised, so the
            # workflow tries again.

        result = await at_least_once("Read the website's posts", context, read)
        problem = result.problem
        taken_in = 0
        if problem == "":
            try:
                posts = read_posts(result.files)
            except UnreadablePost as error:
                problem = f"{error} Nothing was written to the website."
            else:
                response = await Blog.ref(BLOG_ID).per_workflow(
                    "Take in the website's posts",
                ).take_in_posts(context, posts=posts)
                taken_in = response.taken_in

        async def record(state: WebsiteState) -> None:
            state.taking_in = False
            if problem != "":
                state.failed = True
                state.message = (
                    f"{problem} Use Update the website now to try again."
                )
                return
            state.took_in = True
            state.failed = False
            state.message = (
                f"Took in {_plural(taken_in, 'post')} from the website."
            )

        await Website.ref().per_workflow("Record the take-in").write(
            context,
            record,
        )

    @classmethod
    async def run_sync(
        cls,
        context: WorkflowContext,
    ) -> None:
        website: WebsiteState = await Website.ref().per_workflow(
            "Read what to send",
        ).read(context)

        async def push() -> SyncResult:
            at = now_iso()
            try:
                repository = await open_repository()
                outcome = await sync_files(
                    repository,
                    files={file.path: file.content for file in website.files},
                    folder=content_dir(),
                    branch=branch(),
                    message="Update the blog from Mokira CMS",
                )
                return SyncResult(outcome, "", at)
            except RepositoryProblem as error:
                # Something an editor must fix (no repository, no token,
                # no access): trying again won't help, so it's recorded.
                return SyncResult(None, _problem(error), at)
            # Anything else (GitHub down, a timeout) is raised, so the
            # workflow tries again until GitHub takes the change.

        # A validating re-run would find its own commit and report nothing
        # written, so effect validation is off here, as in the Reboot
        # editor's staging.
        result = await at_least_once(
            "Write to the website",
            context,
            push,
            effect_validation=EffectValidation.DISABLED,
        )

        async def record(state: WebsiteState) -> None:
            state.syncing = False
            state.files = []
            # Failed or not, these files were tried: the regular check
            # waits for the next publish rather than retrying every few
            # seconds, and "Update the website now" tries again at once.
            state.synced_digest = state.pending_digest
            if result.problem != "":
                state.failed = True
                state.message = (
                    f"{result.problem} Use Update the website now to try "
                    "again."
                )
                return
            outcome = result.outcome
            if outcome is None or outcome.commit is None:
                state.message = UP_TO_DATE
                return
            state.last_commit = outcome.commit
            state.last_synced_at = result.at
            state.message = _outcome_message(outcome)

        await Website.ref().per_workflow("Record how the update went").write(
            context,
            record,
        )
