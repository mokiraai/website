import asyncio
from uuid import uuid4

from access import SITE_ID, caller_email, caller_name, is_editor
from history import (
    ACTIVITY_ID,
    KIND_NAMES,
    post_subject,
    published_changes,
    record,
)
from mokira.v1.cms import (
    AddressTakenError,
    InvalidAddressError,
    InvalidKindError,
    MissingBylineError,
    NoSuchPostError,
    NotOnTeamError,
    NothingToPublishError,
    NotPublishedError,
    PostCard,
    PostText,
    StillPublishedError,
)
from mokira.v1.cms_rbt import Activity, Blog, Post, Site
from publishing import POST_KINDS, is_slug, page_limit, post_key
from reboot.aio.auth.authorizers import allow_if, is_app_internal
from reboot.aio.contexts import ReaderContext, TransactionContext
from reboot.std.collections.ordered_map.v1.ordered_map import OrderedMap

BLOG_ID = "mokira"


class BlogServicer(Blog.Servicer):

    def authorizer(self):
        app_only = allow_if(all=[is_app_internal])
        editors = allow_if(all=[is_editor])
        return Blog.Authorizer(
            take_in_posts=app_only,
            fill_in_bylines=app_only,
            create=app_only,
            new_post=editors,
            publish_post=editors,
            unpublish_post=editors,
            delete_post=editors,
            assign_owner=editors,
            post_draft=editors,
            posts=editors,
            published_posts=editors,
        )

    async def create(
        self,
        context: TransactionContext,
    ) -> None:
        if not context.constructor:
            return
        self.state.posts_index_id = str(uuid4())
        self.state.published_index_id = str(uuid4())
        # Both are read before anything is in them (an empty blog), so
        # they are constructed now, not on a first insert.
        await asyncio.gather(
            OrderedMap.ref(self.state.posts_index_id).create(context),
            OrderedMap.ref(self.state.published_index_id).create(context),
        )

    async def _address_taken(
        self,
        context: ReaderContext | TransactionContext,
        slug: str,
    ) -> bool:
        found = await OrderedMap.ref(self.state.posts_index_id).search(
            context,
            key=slug,
        )
        return found.found

    async def take_in_posts(
        self,
        context: TransactionContext,
        request: Blog.TakeInPostsRequest,
    ) -> Blog.TakeInPostsResponse:
        taken_in = 0
        # A byline that names someone on the team makes them the owner,
        # so they can publish it again; any other byline (Mokira Team, a
        # guest) is kept as the author, with no owner until one is chosen.
        team = (await Site.ref(SITE_ID).team(context)).team
        members = {member.name.casefold(): member for member in team}
        for taken in request.posts:
            post = taken.post
            # A deleted post's address is one the team chose to empty.
            if (
                post is None or
                taken.slug in self.state.deleted_addresses or
                await self._address_taken(context, taken.slug)
            ):
                continue
            text = post.text or PostText()
            owner = members.get(text.byline.casefold())
            await Post.take_in(
                context,
                taken.slug,
                kind=post.kind,
                text=text,
                owner_email=owner.email if owner is not None else "",
                owner_name=owner.name if owner is not None else "",
                human_edited_by=post.human_edited_by,
                first_published_at=post.first_published_at,
                published_at=post.published_at,
            )
            await OrderedMap.ref(self.state.posts_index_id).insert(
                context,
                key=taken.slug,
                bytes=taken.slug.encode(),
            )
            card = PostCard(
                slug=taken.slug,
                kind=post.kind,
                title=text.title,
                summary=text.summary,
                published_at=post.first_published_at,
                owner_name=owner.name if owner is not None else "",
                authorship=text.authorship,
                human_edited=text.human_edited,
            )
            await OrderedMap.ref(self.state.published_index_id).insert(
                context,
                key=post_key(post.first_published_at, taken.slug),
                bytes=card.model_dump_json().encode(),
            )
            await record(
                context,
                subject=post_subject(taken.slug),
                action="took in from the website",
                title=text.title,
                who="Mokira CMS",
            )
            taken_in += 1
        return Blog.TakeInPostsResponse(taken_in=taken_in)

    async def fill_in_bylines(
        self,
        context: TransactionContext,
    ) -> None:
        index = OrderedMap.ref(self.state.posts_index_id)
        start = ""
        while True:
            page = (
                await index.range(context, limit=100) if start == "" else
                await index.range(context, start_key=start, limit=100)
            )
            entries = list(page.entries)
            for entry in entries:
                if entry.key != start:
                    await Post.ref(entry.bytes.decode()).fill_in_byline(context)
            if len(entries) < 100:
                return
            start = entries[-1].key

    async def new_post(
        self,
        context: TransactionContext,
        request: Blog.NewPostRequest,
    ) -> None:
        if not is_slug(request.slug):
            raise Blog.NewPostAborted(InvalidAddressError(slug=request.slug))
        if request.kind not in POST_KINDS:
            raise Blog.NewPostAborted(InvalidKindError(kind=request.kind))
        if await self._address_taken(context, request.slug):
            raise Blog.NewPostAborted(AddressTakenError(slug=request.slug))
        # Whoever starts a post owns it, named as the team knows them.
        email = await caller_email(context)
        member = await Site.ref(SITE_ID).role_for(context, email=email)
        name = member.name or await caller_name(context)
        text = (request.text or PostText()).model_copy(deep=True)
        # A new post's author is whoever starts it, unless they name one.
        text.byline = text.byline.strip() or name
        fields = dict(
            kind=request.kind,
            text=text,
            author=name,
            owner_email=email,
            owner_name=name,
            # A post that starts confirmed edited is confirmed by whoever
            # starts it, as ticking the box would record.
            human_edited_by=name if text.human_edited else "",
        )
        # A deleted post's emptied state is still at its address, and a
        # state is made only once: the new post starts over in it.
        if request.slug in self.state.deleted_addresses:
            await Post.ref(request.slug).reopen(context, **fields)
            self.state.deleted_addresses.remove(request.slug)
        else:
            await Post.create(context, request.slug, **fields)
        await record(
            context,
            subject=post_subject(request.slug),
            action="created",
            title=text.title,
            detail=KIND_NAMES.get(request.kind, request.kind),
            who=name,
        )
        await OrderedMap.ref(self.state.posts_index_id).insert(
            context,
            key=request.slug,
            bytes=request.slug.encode(),
        )

    async def publish_post(
        self,
        context: TransactionContext,
        request: Blog.PublishPostRequest,
    ) -> None:
        if not await self._address_taken(context, request.slug):
            raise Blog.PublishPostAborted(NoSuchPostError(slug=request.slug))
        post = Post.ref(request.slug)
        before = await post.draft(context)
        # What readers saw before, to say what this publish changed.
        previous = (
            (await post.published(context)).text or PostText()
            if before.is_published else None
        )
        try:
            response = await post.publish(context)
        except Post.PublishAborted as aborted:
            if isinstance(
                aborted.error,
                (NothingToPublishError, MissingBylineError),
            ):
                raise Blog.PublishPostAborted(aborted.error)
            raise
        card = response.card
        assert card is not None
        published = await post.published(context)
        await record(
            context,
            subject=post_subject(request.slug),
            action="published",
            title=card.title,
            detail=published_changes(previous, published.text or PostText()),
        )
        index = OrderedMap.ref(self.state.published_index_id)
        # A post given a new day leaves its old place in the list.
        if (
            before.is_published and
            before.first_published_at != card.published_at
        ):
            await index.remove(
                context,
                key=post_key(before.first_published_at, request.slug),
            )
        # Keyed by when it was first published, so a republish lands on
        # the same entry and the list keeps its order.
        await index.insert(
            context,
            key=post_key(card.published_at, card.slug),
            bytes=card.model_dump_json().encode(),
        )

    async def unpublish_post(
        self,
        context: TransactionContext,
        request: Blog.UnpublishPostRequest,
    ) -> None:
        if not await self._address_taken(context, request.slug):
            raise Blog.UnpublishPostAborted(NoSuchPostError(slug=request.slug))
        post = Post.ref(request.slug)
        draft = await post.draft(context)
        try:
            await post.unpublish(context)
        except Post.UnpublishAborted as aborted:
            if isinstance(aborted.error, NotPublishedError):
                raise Blog.UnpublishPostAborted(aborted.error)
            raise
        await record(
            context,
            subject=post_subject(request.slug),
            action="unpublished",
            title=(draft.text or PostText()).title,
        )
        await OrderedMap.ref(self.state.published_index_id).remove(
            context,
            key=post_key(draft.first_published_at, request.slug),
        )

    async def delete_post(
        self,
        context: TransactionContext,
        request: Blog.DeletePostRequest,
    ) -> None:
        if not await self._address_taken(context, request.slug):
            raise Blog.DeletePostAborted(NoSuchPostError(slug=request.slug))
        post = Post.ref(request.slug)
        draft = await post.draft(context)
        # Readers never lose a page to a deletion: it is unpublished first.
        if draft.is_published:
            raise Blog.DeletePostAborted(StillPublishedError(slug=request.slug))
        subject = post_subject(request.slug)
        # The log across the blog keeps who deleted it; the post's own
        # history goes with it.
        await record(
            context,
            subject=subject,
            action="deleted",
            title=(draft.text or PostText()).title,
        )
        await Activity.ref(ACTIVITY_ID).forget(context, subject=subject)
        # Off the website, so it is in the list of every post only.
        await OrderedMap.ref(self.state.posts_index_id).remove(
            context,
            key=request.slug,
        )
        await post.clear(context)
        self.state.deleted_addresses.append(request.slug)

    async def assign_owner(
        self,
        context: TransactionContext,
        request: Blog.AssignOwnerRequest,
    ) -> None:
        if not await self._address_taken(context, request.slug):
            raise Blog.AssignOwnerAborted(NoSuchPostError(slug=request.slug))
        email = request.email.strip().lower()
        # Only someone on the team, who can sign in, owns a post.
        member = await Site.ref(SITE_ID).role_for(context, email=email)
        if member.role == "":
            raise Blog.AssignOwnerAborted(NotOnTeamError(email=email))
        name = member.name
        post = Post.ref(request.slug)
        await post.set_owner(context, email=email, name=name)
        draft = await post.draft(context)
        await record(
            context,
            subject=post_subject(request.slug),
            action="changed the owner",
            title=(draft.text or PostText()).title,
            detail=f"to {name}",
        )

    async def post_draft(
        self,
        context: ReaderContext,
        request: Blog.PostDraftRequest,
    ) -> Blog.PostDraftResponse:
        # The index first: an address no post has is never read, so it
        # answers "not found" rather than an error a page's live
        # subscription would keep asking again.
        if not await self._address_taken(context, request.slug):
            return Blog.PostDraftResponse(found=False)
        post = await Post.ref(request.slug).draft(context)
        return Blog.PostDraftResponse(found=True, post=post)

    async def posts(
        self,
        context: ReaderContext,
        request: Blog.PostsRequest,
    ) -> Blog.PostsResponse:
        limit = page_limit(request.limit)
        index = OrderedMap.ref(self.state.posts_index_id)
        if request.start_key == "":
            page = await index.range(context, limit=limit + 1)
        else:
            page = await index.range(
                context,
                start_key=request.start_key,
                limit=limit + 1,
            )
        entries = list(page.entries)
        drafts = await asyncio.gather(
            *[
                Post.ref(entry.bytes.decode()).draft(context)
                for entry in entries[:limit]
            ]
        )
        return Blog.PostsResponse(
            posts=list(drafts),
            next_key=entries[limit].key if len(entries) > limit else "",
        )

    async def published_posts(
        self,
        context: ReaderContext,
        request: Blog.PublishedPostsRequest,
    ) -> Blog.PublishedPostsResponse:
        limit = page_limit(request.limit)
        index = OrderedMap.ref(self.state.published_index_id)
        # Newest first. One more than the page, to know where the next
        # page starts.
        if request.start_key == "":
            page = await index.reverse_range(context, limit=limit + 1)
        else:
            page = await index.reverse_range(
                context,
                start_key=request.start_key,
                limit=limit + 1,
            )
        entries = list(page.entries)
        return Blog.PublishedPostsResponse(
            posts=[
                PostCard.model_validate_json(entry.bytes)
                for entry in entries[:limit]
            ],
            next_key=entries[limit].key if len(entries) > limit else "",
        )
