"""The live website and staging, kept up to date with what's published.

There are two, by id. Every few seconds each one's `check` works out
what's published:

- `staging` takes it at once. When a digest of the post files differs
  from the one it last took, `check` schedules `run_sync`, which writes
  the difference onto staging's branch in one commit.
- `site`, the live website, only keeps the list of what's waiting. An
  editor's `send_live` is the one way to update it, and it refuses until
  staging has everything it would send.

An update changes a post file only while it reads as the CMS last left
it (`repository.py`), so work done outside the CMS stays; `replace_file`
is an editor agreeing that one such file may go.

Before anything else, the CMS takes in the posts the live website
already has (`take_in`), and staging starts from the same files. With no
live website set up, it takes in staging's.

Borrowed from the Reboot editor's staging servicer.
"""

import hashlib
import json
import logging
import os
from dataclasses import dataclass
from datetime import timedelta

from access import is_editor
from export import content_dir, published_files
from history import record
from mokira.v1.cms import (
    AlreadySyncingError,
    ContentFile,
    LeftAloneFile,
    NotLeftAloneError,
    NotOnStagingError,
    NoWebsiteError,
    UseSendLiveError,
    WaitingChange,
    WaitingChangedError,
    WebsiteState,
    WrittenFile,
)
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
from repository import (
    CHANGED,
    MISSING,
    UNKNOWN,
    RepositoryProblem,
    SyncOutcome,
    blob_sha,
    sync_files,
)
from repository import STAGING as KEPT_ON_STAGING
from take_in import UnreadablePost, read_posts, shown_files
from website_github import SITE, STAGING, open_repository, target

WEBSITE_ID = SITE
STAGING_ID = STAGING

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


def slug_of(path: str) -> str:
    return path.rsplit("/", 1)[-1].removesuffix(".md")


def _field(content: str, key: str) -> str:
    """A front matter field of a file `export.py` wrote."""
    for line in content.split("\n"):
        if line.startswith(f"{key}: "):
            return str(json.loads(line.removeprefix(f"{key}: ")))
    return ""


def _only_moved(content: str, sha: str) -> bool:
    """Whether the file with this hash differs only in its place in the
    list, which every new post changes for those after it."""
    order = _field(content, "order")
    if not order.isdigit():
        return False
    now = int(order)
    return any(
        blob_sha(content.replace(f"\norder: {now}\n", f"\norder: {was}\n", 1))
        == sha for was in range(max(1, now - 5), now + 6)
    )


def waiting_changes(
    files: list[ContentFile],
    written: list[WrittenFile],
    left_alone: list[LeftAloneFile],
) -> list[WaitingChange]:
    """What sending live would change, by the CMS's own record of the
    website: new, changed and moved posts in their order on the blog,
    then the ones to take off. A file left alone isn't waiting."""
    shas = {file.path: file.sha for file in written}
    skip = {file.path for file in left_alone if file.reason != KEPT_ON_STAGING}
    waiting = []
    for file in files:
        sha = shas.pop(file.path, None)
        if file.path in skip or sha == blob_sha(file.content):
            continue
        if sha is None:
            change = "new"
        else:
            change = "moved" if _only_moved(file.content, sha) else "changed"
        waiting.append(
            WaitingChange(
                slug=slug_of(file.path),
                title=_field(file.content, "title"),
                change=change,
            )
        )
    for path in sorted(shas):
        if path not in skip:
            waiting.append(WaitingChange(slug=slug_of(path), change="removed"))
    return waiting


def _outcome_message(name: str, outcome: SyncOutcome) -> str:
    parts = []
    if outcome.sent:
        parts.append(f"{_plural(len(outcome.sent), 'changed file')} written")
    if outcome.removed:
        parts.append(f"{_plural(len(outcome.removed), 'file')} taken out")
    if parts:
        message = f"{name} updated: " + " and ".join(parts) + "."
    elif any(file.reason != UNKNOWN for file in outcome.left_alone):
        message = f"{name}: nothing was written."
    elif name == "Staging":
        message = "Staging already has everything published here."
    else:
        message = "The website already has everything published here."
    counts = {
        reason: sum(file.reason == reason for file in outcome.left_alone)
        for reason in (CHANGED, MISSING, KEPT_ON_STAGING, UNKNOWN)
    }
    left = []
    if counts[CHANGED] + counts[MISSING]:
        left.append(
            f"{_plural(counts[CHANGED] + counts[MISSING], 'post')} changed "
            "outside the CMS"
        )
    if counts[KEPT_ON_STAGING]:
        left.append(
            f"{_plural(counts[KEPT_ON_STAGING], 'post')} staging didn't take"
        )
    if counts[UNKNOWN]:
        left.append(f"{_plural(counts[UNKNOWN], 'post')} the CMS doesn't have")
    if left:
        message += " Left alone: " + ", ".join(left) + "."
    return message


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
            send_live=editors,
            replace_file=editors,
            baseline=app_only,
            on_staging=app_only,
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
        to = target(context.state_id)
        return Website.StatusResponse(
            repository="" if to.folder else to.repository,
            branch=to.branch,
            folder=to.folder,
            syncing=self.state.syncing,
            last_synced_at=self.state.last_synced_at,
            last_commit_url=(
                f"https://github.com/{to.repository}/commit/"
                f"{self.state.last_commit}"
                if to.repository and not to.folder and
                self.state.last_commit else ""
            ),
            message=self.state.message,
            failed=self.state.failed,
            site_url=to.url,
            waiting=self.state.waiting,
            published_digest=self.state.published_digest,
            left_alone=self.state.left_alone,
        )

    async def baseline(
        self,
        context: ReaderContext,
    ) -> Website.BaselineResponse:
        return Website.BaselineResponse(
            took_in=self.state.took_in,
            written=self.state.written,
        )

    async def _begin(
        self,
        context: TransactionContext,
        files: list[ContentFile],
        held: list[str] | None = None,
    ) -> None:
        name = target(context.state_id).name
        self.state.syncing = True
        self.state.files = files
        self.state.held = held or []
        self.state.pending_digest = digest(files)
        self.state.failed = False
        self.state.message = (
            "Updating staging…" if name == "Staging" else "Updating the website…"
        )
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
        if target(context.state_id).is_set_up and not self.state.syncing:
            if context.state_id == STAGING_ID:
                await self._check_staging(context)
            else:
                await self._check_site(context)
        if self.state.active:
            await self.ref().schedule(when=check_every()).check(context)

    async def _check_staging(self, context: TransactionContext) -> None:
        if not self.state.took_in and not target(WEBSITE_ID).is_set_up:
            # With no live website, staging's own posts are the ones the
            # CMS starts from. One that failed waits for an editor.
            if not self.state.taking_in and not self.state.failed:
                await self._begin_take_in(context)
            return
        if not self.state.took_in:
            # Staging is a copy of the live website, so it starts from the
            # files the CMS took in there. Until then, it waits.
            baseline = await Website.ref(WEBSITE_ID).baseline(context)
            if not baseline.took_in:
                return
            self.state.written = baseline.written
            self.state.took_in = True
        files = await published_files(context)
        if digest(files) != self.state.synced_digest:
            await self._begin(context, files)

    async def _check_site(self, context: TransactionContext) -> None:
        if not self.state.took_in:
            # Nothing is written until the website's posts are taken in. A
            # take-in that failed waits for an editor to try again rather
            # than asking GitHub every few seconds.
            if not self.state.taking_in and not self.state.failed:
                await self._begin_take_in(context)
            return
        # The live website is never updated from here, only `send_live`.
        files = await published_files(context)
        self.state.waiting = waiting_changes(
            files,
            self.state.written,
            self.state.left_alone,
        )
        self.state.published_digest = digest(files)

    async def update_now(
        self,
        context: TransactionContext,
    ) -> None:
        if self.state.syncing or self.state.taking_in:
            raise Website.UpdateNowAborted(AlreadySyncingError())
        staging = context.state_id == STAGING_ID
        if not target(context.state_id).is_set_up:
            self.state.failed = True
            self.state.message = (
                "No staging site is set up: set STAGING_FOLDER or "
                "STAGING_REPOSITORY." if staging else
                "No website is set up: set SITE_REPOSITORY to `owner/name`."
            )
            return
        if staging:
            if self.state.took_in:
                await self._begin(context, await published_files(context))
            elif not target(WEBSITE_ID).is_set_up:
                await self._begin_take_in(context)
            return
        if self.state.took_in:
            raise Website.UpdateNowAborted(UseSendLiveError())
        await self._begin_take_in(context)

    async def send_live(
        self,
        context: TransactionContext,
        request: Website.SendLiveRequest,
    ) -> None:
        if context.state_id != WEBSITE_ID:
            raise Website.SendLiveAborted(UseSendLiveError())
        if not target(WEBSITE_ID).is_set_up:
            raise Website.SendLiveAborted(NoWebsiteError())
        if self.state.syncing or not self.state.took_in:
            raise Website.SendLiveAborted(AlreadySyncingError())
        files = await published_files(context)
        if digest(files) != request.digest:
            raise Website.SendLiveAborted(WaitingChangedError())
        held: list[str] = []
        if target(STAGING_ID).is_set_up:
            staging = await Website.ref(STAGING_ID).on_staging(context)
            if staging.digest != digest(files):
                raise Website.SendLiveAborted(NotOnStagingError())
            held = staging.left_alone
        await record(context, subject="website", action="sent the blog live")
        await self._begin(context, files, held)

    async def on_staging(
        self,
        context: ReaderContext,
    ) -> Website.OnStagingResponse:
        settled = not self.state.syncing and not self.state.failed
        return Website.OnStagingResponse(
            digest=self.state.synced_digest if settled else "",
            left_alone=[
                file.path for file in self.state.left_alone
                if file.reason != UNKNOWN
            ],
        )

    async def replace_file(
        self,
        context: TransactionContext,
        request: Website.ReplaceFileRequest,
    ) -> None:
        if self.state.syncing:
            raise Website.ReplaceFileAborted(AlreadySyncingError())
        for file in self.state.left_alone:
            if (
                file.path == request.path and file.sha == request.sha and
                file.reason in (CHANGED, MISSING)
            ):
                break
        else:
            raise Website.ReplaceFileAborted(NotLeftAloneError())
        # From here on that version is the CMS's to change, as if it had
        # written it; a later one still isn't.
        self.state.left_alone.remove(file)
        self.state.written = [
            known for known in self.state.written if known.path != file.path
        ]
        if file.sha != "":
            self.state.written.append(
                WrittenFile(path=file.path, sha=file.sha)
            )
        await record(
            context,
            subject=f"post-{file.slug}",
            action=(
                "chose the CMS's version for staging of"
                if context.state_id == STAGING_ID else
                "chose the CMS's version for the live website of"
            ),
            title=file.slug,
        )
        if context.state_id == STAGING_ID:
            await self._begin(context, await published_files(context))

    @classmethod
    async def take_in(
        cls,
        context: WorkflowContext,
    ) -> None:

        async def read() -> ReadResult:
            try:
                repository = await open_repository(context.state_id)
                files = await repository.read_files(
                    target(context.state_id).branch,
                    content_dir(),
                )
                return ReadResult(files, "")
            except RepositoryProblem as error:
                return ReadResult({}, str(error))
            # Anything else (GitHub down, a timeout) is raised, so the
            # workflow tries again.

        result = await at_least_once("Read the website's posts", context, read)
        problem = result.problem
        taken_in = 0
        shown: dict[str, str] = {}
        if problem == "":
            try:
                shown = shown_files(result.files)
                posts = read_posts(shown)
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
                    f"{problem} Once that's fixed, try again."
                )
                return
            state.took_in = True
            state.written = [
                WrittenFile(path=path, sha=blob_sha(content))
                for path, content in shown.items()
            ]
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
                repository = await open_repository(context.state_id)
                outcome = await sync_files(
                    repository,
                    files={file.path: file.content for file in website.files},
                    written={
                        file.path: file.sha for file in website.written
                    },
                    held=website.held,
                    folder=content_dir(),
                    branch=target(context.state_id).branch,
                    message="Update the blog from the CMS",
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
            # seconds, and an editor can try again at once.
            state.synced_digest = state.pending_digest
            if result.problem != "":
                state.failed = True
                state.message = result.problem
                return
            outcome = result.outcome
            assert outcome is not None, "an update has an outcome or a problem"
            state.message = _outcome_message(
                target(context.state_id).name,
                outcome,
            )
            state.written = [
                WrittenFile(path=path, sha=sha)
                for path, sha in sorted(outcome.written.items())
            ]
            state.left_alone = [
                LeftAloneFile(
                    path=file.path,
                    slug=slug_of(file.path),
                    sha=file.sha,
                    reason=file.reason,
                ) for file in outcome.left_alone
            ]
            if context.state_id == WEBSITE_ID:
                state.waiting = waiting_changes(
                    website.files,
                    state.written,
                    state.left_alone,
                )
            if outcome.commit is not None:
                state.last_commit = outcome.commit
                state.last_synced_at = result.at

        await Website.ref().per_workflow("Record how the update went").write(
            context,
            record,
        )
