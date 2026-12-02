from datetime import date, datetime, timezone

from access import AUTHORSHIP_LABELS, caller_name, is_editor
from history import changed_fields, post_subject, record
from mokira.v1.cms import (
    InvalidAuthorshipError,
    InvalidPublishDateError,
    MissingBylineError,
    NothingToPublishError,
    NotPublishedError,
    PostCard,
    PostResponse,
    PostState,
    PostText,
)
from mokira.v1.cms_rbt import Post
from publishing import now_iso
from reboot.aio.auth.authorizers import allow_if, is_app_internal
from reboot.aio.contexts import ReaderContext, TransactionContext, WriterContext


def utc_day(moment: str) -> str:
    """The day, `YYYY-MM-DD`, of an ISO 8601 moment in UTC, as the blog
    shows it."""
    return datetime.fromisoformat(moment).astimezone(timezone.utc).date(
    ).isoformat()


def on_day(moment: str, day: str) -> str:
    """`moment` moved to `day`, keeping its time of day, in UTC: the day
    the blog shows is the UTC day, so the moment reads as that day too."""
    utc = datetime.fromisoformat(moment).astimezone(timezone.utc)
    moved = datetime.combine(date.fromisoformat(day), utc.timetz())
    return moved.isoformat(timespec="milliseconds")


class PostServicer(Post.Servicer):

    def authorizer(self):
        app_only = allow_if(all=[is_app_internal])
        editors = allow_if(all=[is_editor])
        return Post.Authorizer(
            # Through `Blog.take_in_posts`, once, for the website's posts.
            take_in=app_only,
            # Through the `Blog`, which checks the address and who asks.
            create=app_only,
            published=editors,
            draft=editors,
            edit=editors,
            # Through `Blog.publish_post`, so the list changes with it.
            publish=app_only,
            discard_draft=editors,
            # Through `Blog.unpublish_post`, so the list changes with it.
            unpublish=app_only,
            # Through `Blog.fill_in_bylines`, once, as the app starts.
            fill_in_byline=app_only,
            # Through `Blog.new_post`, at a deleted post's address.
            reopen=app_only,
            # Through `Blog.delete_post`, so the lists change with it.
            clear=app_only,
            # Through `Blog.assign_owner`, which checks the team.
            set_owner=app_only,
            set_publish_date=editors,
        )

    async def create(
        self,
        context: WriterContext,
        request: Post.CreateRequest,
    ) -> None:
        if not context.constructor:
            return
        self._start(request)

    async def reopen(
        self,
        context: WriterContext,
        request: Post.ReopenRequest,
    ) -> None:
        # A deleted post's state stays behind, emptied: a new post at its
        # address starts over in it, as `create` would have.
        assert self.state.slug == "", "only a deleted post is reopened"
        self._start(request)

    def _start(self, request: Post.CreateRequest | Post.ReopenRequest) -> None:
        text = request.text or PostText()
        self.state.slug = self.ref().state_id
        self.state.kind = request.kind
        self.state.author = request.author
        self.state.owner_email = request.owner_email
        self.state.owner_name = request.owner_name
        self.state.draft = text.model_copy(deep=True)
        if text.human_edited:
            self.state.human_edited_by = request.human_edited_by
        # Never published, so there is always something to publish.
        self.state.draft_changed = True

    async def take_in(
        self,
        context: WriterContext,
        request: Post.TakeInRequest,
    ) -> None:
        if not context.constructor:
            return
        text = request.text or PostText()
        self.state.slug = self.ref().state_id
        self.state.kind = request.kind
        self.state.author = request.owner_name
        self.state.owner_email = request.owner_email
        self.state.owner_name = request.owner_name
        # Live already, reading as the website shows it: the draft and the
        # published words are the same, so there is nothing to publish.
        self.state.draft = text.model_copy(deep=True)
        self.state.published_text = text.model_copy(deep=True)
        self.state.is_published = True
        self.state.draft_changed = False
        self.state.first_published_at = request.first_published_at
        self.state.published_at = (
            request.published_at or request.first_published_at
        )
        self.state.published_by = request.owner_name
        self.state.published_owner_name = request.owner_name
        self.state.human_edited_by = request.human_edited_by
        self.state.published_human_edited_by = request.human_edited_by

    async def clear(
        self,
        context: WriterContext,
    ) -> None:
        # Reboot keeps a state once it exists, so deleting a post empties
        # it: nothing of it is left to come back with a new post.
        for name, field in PostState.model_fields.items():
            setattr(
                self.state,
                name,
                field.get_default(call_default_factory=True),
            )

    def _response(self, text: PostText | None) -> PostResponse:
        return PostResponse(
            slug=self.state.slug,
            kind=self.state.kind,
            text=text,
            author=self.state.author,
            is_published=self.state.is_published,
            first_published_at=self.state.first_published_at,
            published_at=self.state.published_at,
            published_by=self.state.published_by,
        )

    async def published(
        self,
        context: ReaderContext,
    ) -> Post.PublishedResponse:
        if not self.state.is_published:
            raise Post.PublishedAborted(NotPublishedError(slug=self.state.slug))
        response = self._response(self.state.published_text)
        # The byline as published; the owner's address stays with the team.
        response.owner_name = self.state.published_owner_name
        response.human_edited_by = self.state.published_human_edited_by
        return response

    async def draft(
        self,
        context: ReaderContext,
    ) -> Post.DraftResponse:
        response = self._response(self.state.draft)
        response.draft_changed = self.state.draft_changed
        response.owner_name = self.state.owner_name
        response.owner_email = self.state.owner_email
        response.published_owner_name = self.state.published_owner_name
        response.human_edited_by = self.state.human_edited_by
        response.publish_date = self.state.draft_publish_date
        return response

    async def edit(
        self,
        context: TransactionContext,
        request: Post.EditRequest,
    ) -> None:
        text = (request.text or PostText()).model_copy(deep=True)
        text.byline = text.byline.strip()
        if text.authorship not in ["", *AUTHORSHIP_LABELS]:
            raise Post.EditAborted(
                InvalidAuthorshipError(authorship=text.authorship)
            )
        fields = changed_fields(self.state.draft, text)
        was_confirmed = (
            self.state.draft is not None and self.state.draft.human_edited
        )
        self.state.draft = text.model_copy(deep=True)
        # Who confirmed a person edited it is the app's record, made when
        # the box is ticked; unticking it clears the record, and later
        # edits keep it.
        if not text.human_edited:
            self.state.human_edited_by = ""
        elif not was_confirmed or self.state.human_edited_by == "":
            self.state.human_edited_by = await caller_name(context)
        self._note_draft_changed()
        if fields:
            await record(
                context,
                subject=post_subject(self.state.slug),
                action="edited",
                title=text.title,
                detail=fields,
            )

    def _note_draft_changed(self) -> None:
        # Words put back the way they were, and no new day waiting, leave
        # nothing to publish; a post not on the website always has
        # something. The owner isn't on the website, so a new one is
        # nothing to publish; the author, in the words, is.
        self.state.draft_changed = (
            not self.state.is_published or
            self.state.draft != self.state.published_text or
            self.state.draft_publish_date != ""
        )

    async def publish(
        self,
        context: WriterContext,
    ) -> Post.PublishResponse:
        text = (self.state.draft or PostText()).model_copy(deep=True)
        missing = []
        if self.state.owner_email == "":
            missing.append("owner")
        if text.authorship == "":
            missing.append("authorship")
        if text.byline == "":
            missing.append("author")
        if missing:
            raise Post.PublishAborted(
                MissingBylineError(slug=self.state.slug, missing=missing)
            )
        if self.state.is_published and not self.state.draft_changed:
            raise Post.PublishAborted(
                NothingToPublishError(slug=self.state.slug)
            )
        now = now_iso()
        self.state.published_text = text
        # A first publish dates the post; publishing it again, even after
        # it was unpublished, keeps that date.
        if self.state.first_published_at == "":
            self.state.first_published_at = now
        # A new day an editor gave the post moves its first-published
        # moment to that day.
        if self.state.draft_publish_date != "":
            self.state.first_published_at = on_day(
                self.state.first_published_at,
                self.state.draft_publish_date,
            )
            self.state.draft_publish_date = ""
        self.state.is_published = True
        self.state.draft_changed = False
        self.state.published_at = now
        self.state.published_by = await caller_name(context)
        self.state.published_owner_name = self.state.owner_name
        self.state.published_human_edited_by = self.state.human_edited_by
        return Post.PublishResponse(
            card=PostCard(
                slug=self.state.slug,
                kind=self.state.kind,
                title=text.title,
                summary=text.summary,
                published_at=self.state.first_published_at,
                owner_name=self.state.owner_name,
                authorship=text.authorship,
                human_edited=text.human_edited,
            ),
        )

    async def discard_draft(
        self,
        context: TransactionContext,
    ) -> None:
        if self.state.published_text is None:
            # Nothing published to go back to: the draft stays.
            return
        had_changes = self.state.draft_changed
        self.state.draft = self.state.published_text.model_copy(deep=True)
        self.state.human_edited_by = self.state.published_human_edited_by
        self.state.draft_publish_date = ""
        self._note_draft_changed()
        if had_changes:
            await record(
                context,
                subject=post_subject(self.state.slug),
                action="discarded the draft",
                title=self.state.draft.title,
            )

    async def unpublish(
        self,
        context: WriterContext,
    ) -> None:
        if not self.state.is_published:
            raise Post.UnpublishAborted(NotPublishedError(slug=self.state.slug))
        # Readers lose it; the team keeps every word as a draft, which
        # always has something to publish, and the first-published date.
        self.state.is_published = False
        self.state.draft_changed = True

    async def fill_in_byline(
        self,
        context: WriterContext,
    ) -> None:
        # Before posts had an author of their own, the blog named the
        # owner: the draft's author is the owner now, and the published
        # one the owner it was published under. Only an empty one is
        # filled, so a post given an author since keeps it.
        if self.state.draft is not None and self.state.draft.byline == "":
            self.state.draft.byline = self.state.owner_name
        published = self.state.published_text
        if published is not None and published.byline == "":
            published.byline = self.state.published_owner_name
        self._note_draft_changed()

    async def set_owner(
        self,
        context: WriterContext,
        request: Post.SetOwnerRequest,
    ) -> None:
        self.state.owner_email = request.email
        self.state.owner_name = request.name
        self._note_draft_changed()

    async def set_publish_date(
        self,
        context: TransactionContext,
        request: Post.SetPublishDateRequest,
    ) -> None:
        try:
            day = date.fromisoformat(request.date)
        except ValueError:
            day = None
        # Today or earlier, by the day the blog shows: UTC.
        today = datetime.now(timezone.utc).date()
        if day is None or len(request.date) != 10 or day > today:
            raise Post.SetPublishDateAborted(
                InvalidPublishDateError(date=request.date)
            )
        # The day it already shows is no change waiting.
        published_day = (
            utc_day(self.state.first_published_at)
            if self.state.first_published_at != "" else ""
        )
        self.state.draft_publish_date = (
            "" if request.date == published_day else request.date
        )
        self._note_draft_changed()
        await record(
            context,
            subject=post_subject(self.state.slug),
            action="changed the date",
            title=(self.state.draft or PostText()).title,
            detail=f"to {request.date}",
        )
