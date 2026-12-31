"""Mokira CMS: the Mokira team writes and publishes the website's blog.

The `Site` (one, keyed `mokira`) knows the team: who may edit, by the
address their sign-in verified. A `User` is one person who signs in.
The `Blog` (one, keyed `mokira`) is the desk every `Post` goes through:
it refuses an address that's taken and keeps the list of published
posts, newest first, changing it in the same step as each publish. A
`Post` has a draft, which editors work on, and a published version,
which the website shows.

The `Website` (`site` and `staging`) keeps each site's repository up to
date: within seconds of a publish it writes every published post as a
Markdown file there, and takes out the file of a post no longer
published. `PostHistory` and `Activity` keep every change: each post's
own, and one log across the blog.

Borrowed from the Reboot editor (reboot-site), cut down to the blog.
"""

from typing import Optional

from reboot.api import (
    API,
    Exclusive,
    Field,
    Methods,
    Model,
    Reader,
    Transaction,
    Type,
    Workflow,
    Writer,
)

# ---------------------------------------------------------------------------
# Site: one, keyed `mokira`. The team, who may edit.
# ---------------------------------------------------------------------------


class TeamMember(Model):
    email: str = Field(
        tag=1,
        default="",
        description="The team member's sign-in address, lower-cased. They "
        "have their role only when a sign-in provider verified it.",
    )
    name: str = Field(
        tag=2,
        default="",
        description="Their name as the team knows them, and as the blog "
        "shows it.",
    )
    role: str = Field(
        tag=3,
        default="",
        description="What they may do: `editor` sees drafts, writes and "
        "publishes.",
    )


class SiteState(Model):
    team: list[TeamMember] = Field(
        tag=1,
        default_factory=list,
        description="Who on the Mokira team may do what, by verified "
        "address. A handful of people, always read whole.",
    )


class CreateSiteRequest(Model):
    team: list[TeamMember] = Field(
        tag=1,
        default_factory=list,
        description="The team, as the app's `EDITORS` setting lists it.",
    )


class TeamResponse(Model):
    team: list[TeamMember] = Field(
        tag=1,
        default_factory=list,
        description="Everyone on the team, for choosing who owns a post.",
    )


class SetTeamRequest(Model):
    team: list[TeamMember] = Field(
        tag=1,
        default_factory=list,
        description="The team as the app's `EDITORS` setting lists it now.",
    )


class RoleForRequest(Model):
    email: str = Field(
        tag=1,
        default="",
        description="A sign-in address, in any case.",
    )


class RoleResponse(Model):
    role: str = Field(
        tag=1,
        default="",
        description="The role held: `editor`, or empty for none.",
    )
    name: str = Field(
        tag=2,
        default="",
        description="The team member's name, or empty for someone not on "
        "the team.",
    )


SiteMethods = Methods(
    create=Writer(
        request=CreateSiteRequest,
        response=None,
        factory=True,
        description="Open the CMS with its team. Called once, by the app, "
        "when it starts.",
        mcp=None,
    ),
    set_team=Transaction(
        mode=Exclusive(),
        request=SetTeamRequest,
        response=None,
        description="Replace the team with the one the `EDITORS` setting "
        "lists, so a change there reaches a CMS that already exists. The "
        "app only, on start.",
        mcp=None,
    ),
    team=Reader(
        request=None,
        response=TeamResponse,
        description="Everyone on the team, with their address and role. "
        "Editors only.",
        mcp=None,
    ),
    my_role=Reader(
        request=None,
        response=RoleResponse,
        description="The caller's role on the team, found by the address "
        "their sign-in verified: `editor`, or empty for anyone else.",
        mcp=None,
    ),
    role_for=Reader(
        request=RoleForRequest,
        response=RoleResponse,
        description="The role a verified address holds, or empty for none. "
        "The app uses it to decide who may do what.",
        mcp=None,
    ),
)

# ---------------------------------------------------------------------------
# User: one per person who signs in.
# ---------------------------------------------------------------------------


class UserState(Model):
    email: str = Field(
        tag=1,
        default="",
        description="The address the sign-in provider gave, lower-cased.",
    )
    email_verified: bool = Field(
        tag=2,
        default=False,
        description="Whether the provider verified that address. A role is "
        "found only by a verified address.",
    )
    name: str = Field(
        tag=3,
        default="",
        description="The person's name, as the provider gave it.",
    )


class GetUserResponse(Model):
    email: str = Field(
        tag=1,
        default="",
        description="The address the sign-in provider gave.",
    )
    email_verified: bool = Field(
        tag=2,
        default=False,
        description="Whether the provider verified it.",
    )
    name: str = Field(
        tag=3,
        default="",
        description="The person's name.",
    )


UserMethods = Methods(
    get=Reader(
        request=None,
        response=GetUserResponse,
        description="The signed-in person's name and address.",
        mcp=None,
    ),
)

# ---------------------------------------------------------------------------
# Post: one per address, e.g. `running-a-model-on-your-mac`.
# ---------------------------------------------------------------------------


class PostText(Model):
    title: str = Field(
        tag=1,
        default="",
        description="The post's title, as a sentence.",
    )
    summary: str = Field(
        tag=2,
        default="",
        description="One sentence saying what the post is about, shown on "
        "the blog's list and in link previews.",
    )
    body: str = Field(
        tag=3,
        default="",
        description="The post itself, in Markdown: `##` headings, "
        "paragraphs, lists and fenced code blocks.",
    )
    authorship: str = Field(
        tag=4,
        default="",
        description="How the words were written: `human` (Human written), "
        "`human_and_ai` (Human and AI written) or `ai` (AI written). Empty "
        "until an editor chooses; a post isn't published without one.",
    )
    human_edited: bool = Field(
        tag=5,
        default=False,
        description="Whether an editor confirmed that a person edited this "
        "text. Optional; the blog shows \"Human edited\" when it's set.",
    )
    byline: str = Field(
        tag=6,
        default="",
        description="The author the blog names: "
        "someone on the team, `Mokira Team`, or a guest's name. Free text; "
        "a new post starts with its owner's name, and a post isn't "
        "published with it empty.",
    )


class PostState(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address, which is also its id: "
        "`/blog/<slug>/` on the website. Lower-case letters, digits and "
        "hyphens.",
    )
    kind: str = Field(
        tag=2,
        default="",
        description="What sort of post it is: `how_to` or `perspective`.",
    )
    draft: Optional[PostText] = Field(
        tag=3,
        default=None,
        description="The words editors work on. They become the published "
        "words when an editor publishes.",
    )
    published_text: Optional[PostText] = Field(
        tag=4,
        default=None,
        description="The words the website shows. Changed only by "
        "publishing; empty until the post is first published.",
    )
    is_published: bool = Field(
        tag=5,
        default=False,
        description="Whether the post is on the website now; false again "
        "once an editor unpublishes it.",
    )
    draft_changed: bool = Field(
        tag=6,
        default=False,
        description="Whether the draft differs from what's published, so "
        "there is something to publish.",
    )
    first_published_at: str = Field(
        tag=7,
        default="",
        description="When the post was first published, ISO 8601 with its "
        "time zone: the date the blog shows and sorts by.",
    )
    published_at: str = Field(
        tag=8,
        default="",
        description="When the post was last published, ISO 8601.",
    )
    published_by: str = Field(
        tag=9,
        default="",
        description="The name of the editor who last published it.",
    )
    author: str = Field(
        tag=10,
        default="",
        description="The name of the editor who started the post.",
    )
    owner_email: str = Field(
        tag=11,
        default="",
        description="The verified address of the team member who owns the "
        "post and will be named when it is next published. Never written "
        "to the website.",
    )
    owner_name: str = Field(
        tag=12,
        default="",
        description="The owner's name as the team knows them.",
    )
    published_owner_name: str = Field(
        tag=13,
        default="",
        description="The owner's name when the post was last published. "
        "Before posts had an author of their own, the byline the website "
        "showed; the byline is now the published text's `byline`.",
    )
    human_edited_by: str = Field(
        tag=14,
        default="",
        description="Who confirmed, on the draft, that a person edited it; "
        "empty while it's unconfirmed. Recorded by the app, never taken "
        "from the request.",
    )
    published_human_edited_by: str = Field(
        tag=15,
        default="",
        description="Who confirmed the published version was edited by a "
        "person; empty for none.",
    )
    draft_publish_date: str = Field(
        tag=16,
        default="",
        description="A new first-published day, `YYYY-MM-DD`, waiting in "
        "the draft to be published; empty for none.",
    )


class CreatePostRequest(Model):
    kind: str = Field(
        tag=1,
        default="",
        description="`how_to` or `perspective`.",
    )
    text: Optional[PostText] = Field(
        tag=2,
        default=None,
        description="The post's words, as the draft.",
    )
    author: str = Field(
        tag=3,
        default="",
        description="The name of the editor who starts it.",
    )
    owner_email: str = Field(
        tag=4,
        default="",
        description="The owner's verified address.",
    )
    owner_name: str = Field(
        tag=5,
        default="",
        description="The owner's name.",
    )
    human_edited_by: str = Field(
        tag=6,
        default="",
        description="Who confirmed a person edited the starting text, when "
        "it starts confirmed.",
    )


class PostCard(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address, `/blog/<slug>/`.",
    )
    kind: str = Field(
        tag=2,
        default="",
        description="`how_to` or `perspective`.",
    )
    title: str = Field(
        tag=3,
        default="",
        description="The post's published title.",
    )
    summary: str = Field(
        tag=4,
        default="",
        description="The post's published one-line summary.",
    )
    published_at: str = Field(
        tag=5,
        default="",
        description="When the post was first published, ISO 8601: the "
        "date the blog shows.",
    )
    owner_name: str = Field(
        tag=6,
        default="",
        description="Who the post is published by: its owner's name.",
    )
    authorship: str = Field(
        tag=7,
        default="",
        description="`human`, `human_and_ai` or `ai`.",
    )
    human_edited: bool = Field(
        tag=8,
        default=False,
        description="Whether the published post was confirmed edited by a "
        "person.",
    )


class PostResponse(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address.",
    )
    kind: str = Field(
        tag=2,
        default="",
        description="`how_to` or `perspective`.",
    )
    text: Optional[PostText] = Field(
        tag=3,
        default=None,
        description="The words: the published ones from `published`, the "
        "draft from `draft`.",
    )
    author: str = Field(
        tag=4,
        default="",
        description="Who started the post.",
    )
    is_published: bool = Field(
        tag=5,
        default=False,
        description="Whether the post is on the website now.",
    )
    draft_changed: bool = Field(
        tag=6,
        default=False,
        description="Whether the draft differs from what's published. "
        "Always false from `published`.",
    )
    first_published_at: str = Field(
        tag=7,
        default="",
        description="When it was first published, ISO 8601; empty for "
        "none.",
    )
    published_at: str = Field(
        tag=8,
        default="",
        description="When it was last published, ISO 8601; empty for none.",
    )
    published_by: str = Field(
        tag=9,
        default="",
        description="Who last published it; empty for none.",
    )
    owner_name: str = Field(
        tag=10,
        default="",
        description="From `published`, the byline. From `draft`, who owns "
        "it now.",
    )
    owner_email: str = Field(
        tag=11,
        default="",
        description="The owner's verified address; from `draft` only.",
    )
    human_edited_by: str = Field(
        tag=12,
        default="",
        description="Who confirmed a person edited it: for the published "
        "version from `published`, for the draft from `draft`.",
    )
    publish_date: str = Field(
        tag=13,
        default="",
        description="From `draft` only: a new first-published day, "
        "`YYYY-MM-DD`, waiting to be published; empty for none.",
    )
    published_owner_name: str = Field(
        tag=14,
        default="",
        description="The owner's name when the post was last published. "
        "The byline readers see is the text's `byline`.",
    )


class EditPostRequest(Model):
    text: Optional[PostText] = Field(
        tag=1,
        default=None,
        description="The draft's words as they should now read, whole.",
    )


class PublishPostResponse(Model):
    card: Optional[PostCard] = Field(
        tag=1,
        default=None,
        description="The post as the blog's list shows it, after "
        "publishing.",
    )


class SetOwnerRequest(Model):
    email: str = Field(
        tag=1,
        default="",
        description="The new owner's verified address.",
    )
    name: str = Field(
        tag=2,
        default="",
        description="The new owner's name.",
    )


class SetPublishDateRequest(Model):
    date: str = Field(
        tag=1,
        default="",
        description="The day the blog shows the post was first published, "
        "`YYYY-MM-DD`: today or earlier.",
    )


class NotPublishedError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post that isn't published.",
    )


class NothingToPublishError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post whose draft is the same as what's published.",
    )


class InvalidAuthorshipError(Model):
    authorship: str = Field(
        tag=1,
        default="",
        description="The label asked for; it must be `human`, "
        "`human_and_ai`, `ai`, or empty for not chosen yet.",
    )


class MissingBylineError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post that can't be published yet.",
    )
    missing: list[str] = Field(
        tag=2,
        default_factory=list,
        description="What it lacks: any of `owner`, `authorship` and "
        "`author`.",
    )


class InvalidPublishDateError(Model):
    date: str = Field(
        tag=1,
        default="",
        description="The day asked for, which isn't a `YYYY-MM-DD` day or "
        "is in the future.",
    )


class TakeInPostRequest(Model):
    kind: str = Field(
        tag=1,
        default="",
        description="`how_to` or `perspective`.",
    )
    text: Optional[PostText] = Field(
        tag=2,
        default=None,
        description="The words the website already shows, which become "
        "both the published words and the draft.",
    )
    owner_email: str = Field(
        tag=3,
        default="",
        description="The verified address of the team member the byline "
        "names, who owns the post; empty when it names no one on the team.",
    )
    owner_name: str = Field(
        tag=4,
        default="",
        description="The owner's name as the team knows them; empty when "
        "the byline names no one on the team. The byline itself is in the "
        "text.",
    )
    human_edited_by: str = Field(
        tag=5,
        default="",
        description="Who the website says confirmed a person edited it; "
        "empty for no one.",
    )
    first_published_at: str = Field(
        tag=6,
        default="",
        description="When the website says the post was first published, "
        "ISO 8601 with its time zone.",
    )
    published_at: str = Field(
        tag=7,
        default="",
        description="When the website says the post was last published, "
        "ISO 8601.",
    )


PostMethods = Methods(
    take_in=Writer(
        request=TakeInPostRequest,
        response=None,
        factory=True,
        description="Bring into existence, already published, a post the "
        "website had before this CMS did: its words, byline and dates as "
        "the website shows them. Called by the app, through "
        "`Blog.take_in_posts`.",
        mcp=None,
    ),
    create=Writer(
        request=CreatePostRequest,
        response=None,
        factory=True,
        description="Bring a post into existence as a draft. Called by the "
        "app, through `Blog.new_post`.",
        mcp=None,
    ),
    published=Reader(
        request=None,
        response=PostResponse,
        errors=[NotPublishedError],
        description="The post as the website shows it. Raises "
        "`NotPublishedError` for one that isn't published. Editors, and "
        "the app writing the website's files.",
        mcp=None,
    ),
    draft=Reader(
        request=None,
        response=PostResponse,
        description="The post as editors see it: the draft, whether it "
        "differs from what's published, and when and by whom it was last "
        "published. Editors only.",
        mcp=None,
    ),
    edit=Transaction(
        mode=Exclusive(),
        request=EditPostRequest,
        response=None,
        errors=[InvalidAuthorshipError],
        description="Replace the draft's words and labels. The website "
        "shows nothing of it until the post is published. Raises "
        "`InvalidAuthorshipError` for a label that isn't one of the three. "
        "Editors only.",
        mcp=None,
    ),
    publish=Writer(
        request=None,
        response=PublishPostResponse,
        errors=[NothingToPublishError, MissingBylineError],
        description="Make the draft the published post, bylined to its "
        "owner, and record when and by whom. Raises `MissingBylineError` "
        "without an owner or an authorship label, and "
        "`NothingToPublishError` when there is nothing new. Called by the "
        "app, through `Blog.publish_post`, so the blog's list changes with "
        "it.",
        mcp=None,
    ),
    discard_draft=Transaction(
        mode=Exclusive(),
        request=None,
        response=None,
        description="Throw the draft away: it goes back to what's "
        "published. A post never published keeps its draft. Editors only.",
        mcp=None,
    ),
    unpublish=Writer(
        request=None,
        response=None,
        errors=[NotPublishedError],
        description="Take the post off the website: it is a draft again "
        "with its words, owner and labels, keeping the day it was first "
        "published. Raises `NotPublishedError` when it isn't published. "
        "Called by the app, through `Blog.unpublish_post`.",
        mcp=None,
    ),
    reopen=Writer(
        request=CreatePostRequest,
        response=None,
        description="Start a new post as a draft at the address of a "
        "deleted one, whose emptied state is still there. Called by the "
        "app, through `Blog.new_post`.",
        mcp=None,
    ),
    fill_in_byline=Writer(
        request=None,
        response=None,
        description="Give a post from before posts had an author of their "
        "own the author it was published under: its owner then. Called by "
        "the app, once, through `Blog.fill_in_bylines`.",
        mcp=None,
    ),
    clear=Writer(
        request=None,
        response=None,
        description="Forget everything about the post: its words, owner, "
        "labels and dates. Called by the app, through `Blog.delete_post`, "
        "which takes it out of the blog's lists in the same step; a new "
        "post at its address then starts from nothing.",
        mcp=None,
    ),
    set_owner=Writer(
        request=SetOwnerRequest,
        response=None,
        description="Hand the post to another owner, named in the byline "
        "from its next publish. Called by the app, through "
        "`Blog.assign_owner`, which checks they're on the team.",
        mcp=None,
    ),
    set_publish_date=Transaction(
        mode=Exclusive(),
        request=SetPublishDateRequest,
        response=None,
        errors=[InvalidPublishDateError],
        description="Give the draft a new first-published day, which the "
        "blog shows, and sorts by, when the post is next published. Raises "
        "`InvalidPublishDateError` for a day that isn't one or is in the "
        "future. Editors only.",
        mcp=None,
    ),
)

# ---------------------------------------------------------------------------
# Blog: one, keyed `mokira`.
# ---------------------------------------------------------------------------


class BlogState(Model):
    posts_index_id: str = Field(
        tag=1,
        default="",
        description="The id of the `OrderedMap` of every post, drafts "
        "included, keyed by address: what refuses an address that's taken. "
        "An `OrderedMap` because a blog grows without limit.",
    )
    published_index_id: str = Field(
        tag=2,
        default="",
        description="The id of the `OrderedMap` of published posts, keyed "
        "by when each was first published, each entry holding the post's "
        "card, so the list reads newest first without opening every post.",
    )
    deleted_addresses: list[str] = Field(
        tag=3,
        default_factory=list,
        description="The addresses of deleted posts whose emptied state is "
        "still there. A new post at one of them starts over in that state, "
        "since a state, once made, can't be made again. Short: posts are "
        "seldom deleted, and an address leaves the list when it is reused.",
    )


class NewPostRequest(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address, `/blog/<slug>/`: lower-case "
        "letters, digits and single hyphens.",
    )
    kind: str = Field(
        tag=2,
        default="",
        description="`how_to` or `perspective`.",
    )
    text: Optional[PostText] = Field(
        tag=3,
        default=None,
        description="The post's words, as the draft.",
    )


class PostSlugRequest(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address.",
    )


class PageRequest(Model):
    start_key: str = Field(
        tag=1,
        default="",
        description="Where the page starts: the `next_key` of the page "
        "before, or empty for the first page.",
    )
    limit: int = Field(
        tag=2,
        default=0,
        description="How many to return at most; 0 means 100.",
    )


class PostsResponse(Model):
    posts: list[PostResponse] = Field(
        tag=1,
        default_factory=list,
        description="Every post, drafts included, by address, each as its "
        "draft reads.",
    )
    next_key: str = Field(
        tag=2,
        default="",
        description="The `start_key` of the next page, or empty when this "
        "is the last.",
    )


class PublishedPostsResponse(Model):
    posts: list[PostCard] = Field(
        tag=1,
        default_factory=list,
        description="Published posts, newest first.",
    )
    next_key: str = Field(
        tag=2,
        default="",
        description="The `start_key` of the next page, or empty when this "
        "is the last.",
    )


class FoundPostResponse(Model):
    found: bool = Field(
        tag=1,
        default=False,
        description="Whether a post has this address.",
    )
    post: Optional[PostResponse] = Field(
        tag=2,
        default=None,
        description="The post as its draft reads, when found.",
    )


class AssignOwnerRequest(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address.",
    )
    email: str = Field(
        tag=2,
        default="",
        description="The verified address of the team member to own it, "
        "or `mokira-team` for the Mokira team as a whole, which the blog "
        "names as Mokira Team.",
    )


class AddressTakenError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The address another post already has.",
    )


class InvalidAddressError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The address asked for, which isn't lower-case "
        "letters, digits and single hyphens.",
    )


class InvalidKindError(Model):
    kind: str = Field(
        tag=1,
        default="",
        description="The kind asked for; a post is `how_to` or "
        "`perspective`.",
    )


class NoSuchPostError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The address no post has.",
    )


class StillPublishedError(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post that is on the website, so it must be "
        "unpublished before it can be deleted.",
    )


class NotOnTeamError(Model):
    email: str = Field(
        tag=1,
        default="",
        description="The address no one on the team has, so it can't own a "
        "post.",
    )


class TakenInPost(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address, from its file's name.",
    )
    post: Optional[TakeInPostRequest] = Field(
        tag=2,
        default=None,
        description="The post as its file on the website has it.",
    )


class TakeInPostsRequest(Model):
    posts: list[TakenInPost] = Field(
        tag=1,
        default_factory=list,
        description="Every post file the website has, read.",
    )


class TakeInPostsResponse(Model):
    taken_in: int = Field(
        tag=1,
        default=0,
        description="How many posts were new here and were taken in; a "
        "post at an address the CMS already has is left as it is.",
    )


BlogMethods = Methods(
    take_in_posts=Transaction(
        mode=Exclusive(),
        request=TakeInPostsRequest,
        response=TakeInPostsResponse,
        description="Make each post the website already has a live post "
        "here, in the blog's lists, all at once. An address the CMS "
        "already has is skipped. The app only, through the website's "
        "first update.",
        mcp=None,
    ),
    create=Transaction(
        mode=Exclusive(),
        request=None,
        response=None,
        factory=True,
        description="Open the blog with its two empty indexes. Called once, "
        "by the app, when it starts.",
        mcp=None,
    ),
    fill_in_bylines=Transaction(
        mode=Exclusive(),
        request=None,
        response=None,
        description="Give every post from before posts had an author of "
        "their own the author it was published under. The app only, once, "
        "as it starts.",
        mcp=None,
    ),
    new_post=Transaction(
        mode=Exclusive(),
        request=NewPostRequest,
        response=None,
        errors=[AddressTakenError, InvalidAddressError, InvalidKindError],
        description="Start a post as a draft only the team sees, owned by "
        "the caller. Raises `AddressTakenError` when another post has the "
        "address, `InvalidAddressError` for a malformed one, and "
        "`InvalidKindError` for a kind other than `how_to` or "
        "`perspective`. Editors only.",
        mcp=None,
    ),
    publish_post=Transaction(
        mode=Exclusive(),
        request=PostSlugRequest,
        response=None,
        errors=[NoSuchPostError, NothingToPublishError, MissingBylineError],
        description="Publish a post's draft and put its card in the blog's "
        "list, both at once. Raises `NoSuchPostError` for an address no "
        "post has, `MissingBylineError` without an owner or an authorship "
        "label, and `NothingToPublishError` when there is nothing new. "
        "Editors only.",
        mcp=None,
    ),
    unpublish_post=Transaction(
        mode=Exclusive(),
        request=PostSlugRequest,
        response=None,
        errors=[NoSuchPostError, NotPublishedError],
        description="Take a published post off the website and its card "
        "out of the blog's list, both at once; it stays as a draft, and "
        "publishing it again puts it back under its first date. Raises "
        "`NoSuchPostError` for an address no post has and "
        "`NotPublishedError` when it isn't published. Editors only.",
        mcp=None,
    ),
    delete_post=Transaction(
        mode=Exclusive(),
        request=PostSlugRequest,
        response=None,
        errors=[NoSuchPostError, StillPublishedError],
        description="Delete a post that isn't on the website, for good: it "
        "leaves the blog's list of posts with its draft and its history, "
        "its address is free again, and the log across the blog records "
        "who deleted it. Raises `NoSuchPostError` for an address no post "
        "has and `StillPublishedError` for a post on the website, which is "
        "unpublished first. Editors only.",
        mcp=None,
    ),
    assign_owner=Transaction(
        mode=Exclusive(),
        request=AssignOwnerRequest,
        response=None,
        errors=[NoSuchPostError, NotOnTeamError],
        description="Hand a post to a team member, named in its byline from "
        "its next publish. Raises `NotOnTeamError` for an address no one on "
        "the team has. Editors only.",
        mcp=None,
    ),
    post_draft=Reader(
        request=PostSlugRequest,
        response=FoundPostResponse,
        description="The post at an address as editors see it, or "
        "`found=false` when there is none. Editors only.",
        mcp=None,
    ),
    posts=Reader(
        request=PageRequest,
        response=PostsResponse,
        description="Every post, drafts included, by address, with whether "
        "each is published and has changes. Editors only.",
        mcp=None,
    ),
    published_posts=Reader(
        request=PageRequest,
        response=PublishedPostsResponse,
        description="Published posts, newest first, a page at a time: what "
        "the blog lists. Editors only.",
        mcp=None,
    ),
)

# ---------------------------------------------------------------------------
# Website: two, keyed `site` (the live website) and `staging` (the private
# copy the team reads first). Each keeps one repository up to date.
# ---------------------------------------------------------------------------


class ContentFile(Model):
    path: str = Field(
        tag=1,
        default="",
        description="The file's path in the website's repository, e.g. "
        "`src/content/blog/running-a-model-on-your-mac.md`.",
    )
    content: str = Field(
        tag=2,
        default="",
        description="The file's whole text.",
    )


class WrittenFile(Model):
    path: str = Field(
        tag=1,
        default="",
        description="The post file's path in the repository.",
    )
    sha: str = Field(
        tag=2,
        default="",
        description="The Git hash of the file as the CMS last left it, "
        "which tells whether anyone has changed it since.",
    )


class WaitingChange(Model):
    slug: str = Field(
        tag=1,
        default="",
        description="The post's address.",
    )
    title: str = Field(
        tag=2,
        default="",
        description="The post's published title; empty for one being "
        "taken off.",
    )
    change: str = Field(
        tag=3,
        default="",
        description="What sending live does to it: `new`, `changed`, "
        "`moved` (only its place in the list) or `removed`.",
    )


class LeftAloneFile(Model):
    path: str = Field(
        tag=1,
        default="",
        description="The post file's path in the repository.",
    )
    slug: str = Field(
        tag=2,
        default="",
        description="The address the file is served at.",
    )
    sha: str = Field(
        tag=3,
        default="",
        description="The Git hash of the version that was left there, so "
        "replacing it replaces that version and no later one; empty when "
        "the file is gone.",
    )
    reason: str = Field(
        tag=4,
        default="",
        description="Why the update didn't touch it: `changed` (edited "
        "outside the CMS), `missing` (taken out outside the CMS), "
        "`unknown` (a post the CMS doesn't have) or `staging` (staging "
        "kept someone's own version, so this one hasn't been seen there).",
    )


class WebsiteState(Model):
    syncing: bool = Field(
        tag=1,
        default=False,
        description="Whether an update of the website is under way, so "
        "another waits for it.",
    )
    synced_digest: str = Field(
        tag=2,
        default="",
        description="A digest of the files the website last took, so a "
        "check that finds the same files sends nothing.",
    )
    pending_digest: str = Field(
        tag=3,
        default="",
        description="The digest of `files`, the update under way.",
    )
    files: list[ContentFile] = Field(
        tag=4,
        default_factory=list,
        description="The files the update under way writes: every "
        "published post, as the website reads it.",
    )
    last_synced_at: str = Field(
        tag=5,
        default="",
        description="When the website last took a change, ISO 8601; empty "
        "before the first.",
    )
    last_commit: str = Field(
        tag=6,
        default="",
        description="The commit the last change made on the website's "
        "branch.",
    )
    message: str = Field(
        tag=7,
        default="",
        description="What the last update came to, in words for editors, "
        "e.g. \"Website updated: 1 changed file written.\"",
    )
    failed: bool = Field(
        tag=8,
        default=False,
        description="Whether the last update failed, so `message` is an "
        "error.",
    )
    active: bool = Field(
        tag=9,
        default=False,
        description="Whether the regular check is running: it looks for "
        "newly published changes every few seconds.",
    )
    took_in: bool = Field(
        tag=10,
        default=False,
        description="Whether the CMS has taken in the posts the website "
        "already had. Until it has, it writes nothing to the website.",
    )
    taking_in: bool = Field(
        tag=11,
        default=False,
        description="Whether taking in the website's posts is under way.",
    )
    written: list[WrittenFile] = Field(
        tag=12,
        default_factory=list,
        description="Every post file as the CMS last wrote it or took it "
        "in. An update changes a file only while it still reads that way.",
    )
    left_alone: list[LeftAloneFile] = Field(
        tag=13,
        default_factory=list,
        description="The post files the last update didn't touch because "
        "they're someone's own work.",
    )
    waiting: list[WaitingChange] = Field(
        tag=14,
        default_factory=list,
        description="What's published but not yet on the live website, as "
        "of the last check. Always empty for staging.",
    )
    published_digest: str = Field(
        tag=15,
        default="",
        description="The digest of everything published, as of the last "
        "check: what `waiting` was worked out from.",
    )
    held: list[str] = Field(
        tag=16,
        default_factory=list,
        description="For the live update under way, the paths staging "
        "didn't take, which aren't sent live either.",
    )


class WebsiteStatusResponse(Model):
    repository: str = Field(
        tag=1,
        default="",
        description="The website's repository, `owner/name`; empty when "
        "none is set up.",
    )
    branch: str = Field(
        tag=2,
        default="",
        description="The branch the website is built from, which updates "
        "are committed to.",
    )
    syncing: bool = Field(
        tag=3,
        default=False,
        description="Whether an update is under way.",
    )
    last_synced_at: str = Field(
        tag=4,
        default="",
        description="When the website last took a change.",
    )
    last_commit_url: str = Field(
        tag=5,
        default="",
        description="The last change on GitHub; empty before the first.",
    )
    message: str = Field(
        tag=6,
        default="",
        description="What the last update came to.",
    )
    failed: bool = Field(
        tag=7,
        default=False,
        description="Whether the last update failed.",
    )
    site_url: str = Field(
        tag=8,
        default="",
        description="Where readers see the blog, if that's set; empty "
        "otherwise.",
    )
    waiting: list[WaitingChange] = Field(
        tag=9,
        default_factory=list,
        description="What's published but not yet on the live website; "
        "always empty for staging.",
    )
    published_digest: str = Field(
        tag=10,
        default="",
        description="Names what `waiting` was worked out from. Give it to "
        "`send_live`, which sends that and nothing published since.",
    )
    left_alone: list[LeftAloneFile] = Field(
        tag=11,
        default_factory=list,
        description="The post files the last update didn't touch because "
        "they're someone's own work.",
    )
    folder: str = Field(
        tag=12,
        default="",
        description="For staging that is a checkout on this computer, "
        "where it is; empty when it's a repository on GitHub.",
    )


class BaselineResponse(Model):
    took_in: bool = Field(
        tag=1,
        default=False,
        description="Whether the website's posts have been taken in.",
    )
    written: list[WrittenFile] = Field(
        tag=2,
        default_factory=list,
        description="Every post file as the CMS last left it.",
    )


class OnStagingResponse(Model):
    digest: str = Field(
        tag=1,
        default="",
        description="Names what staging last took; empty while an update "
        "is under way or after one failed.",
    )
    left_alone: list[str] = Field(
        tag=2,
        default_factory=list,
        description="The paths whose published version staging didn't take.",
    )


class SendLiveRequest(Model):
    digest: str = Field(
        tag=1,
        default="",
        description="The `published_digest` the editor was looking at.",
    )


class ReplaceFileRequest(Model):
    path: str = Field(
        tag=1,
        default="",
        description="The file that was left alone.",
    )
    sha: str = Field(
        tag=2,
        default="",
        description="The version of it the editor agrees to replace.",
    )


class AlreadySyncingError(Model):
    pass


class UseSendLiveError(Model):
    """The live website is updated with `send_live` only."""


class NoWebsiteError(Model):
    """No live website is set up."""


class NotOnStagingError(Model):
    """Staging doesn't have everything published yet."""


class WaitingChangedError(Model):
    """Something was published since the editor looked."""


class NotLeftAloneError(Model):
    """No such file was left alone, or it has changed again since."""


WebsiteMethods = Methods(
    start=Writer(
        request=None,
        response=None,
        factory=True,
        description="Bring the website's updater into existence and start "
        "its regular check. Called by the app when it starts.",
        mcp=None,
    ),
    status=Reader(
        request=None,
        response=WebsiteStatusResponse,
        description="Where the website is built from and how its last "
        "update went. Editors only.",
        mcp=None,
    ),
    check=Transaction(
        mode=Exclusive(),
        request=None,
        response=None,
        description="The regular check, every few seconds. Staging: when "
        "what's published differs from what it last took, start an update. "
        "The live website: work out what's waiting to be sent, and send "
        "nothing. Then schedule the next check. The app only.",
        mcp=None,
    ),
    update_now=Transaction(
        mode=Exclusive(),
        request=None,
        response=None,
        errors=[AlreadySyncingError, UseSendLiveError],
        description="Update staging now, even when nothing seems to have "
        "changed; for the live website, only try again to take in its "
        "posts. Raises `AlreadySyncingError` while an update is under way, "
        "and `UseSendLiveError` for a live website whose posts are in. "
        "Editors only.",
        mcp=None,
    ),
    send_live=Transaction(
        mode=Exclusive(),
        request=SendLiveRequest,
        response=None,
        errors=[
            AlreadySyncingError,
            UseSendLiveError,
            NoWebsiteError,
            NotOnStagingError,
            WaitingChangedError,
        ],
        description="Send everything published to the live website, the "
        "`site` only. Raises `NotOnStagingError` until staging, when there "
        "is one, has it all, `WaitingChangedError` when something was "
        "published since the caller looked, `AlreadySyncingError` while an "
        "update is under way, `NoWebsiteError` when none is set up, and "
        "`UseSendLiveError` when asked of staging. Editors only.",
        mcp=None,
    ),
    replace_file=Transaction(
        mode=Exclusive(),
        request=ReplaceFileRequest,
        response=None,
        errors=[AlreadySyncingError, NotLeftAloneError],
        description="Agree that a file someone changed outside the CMS may "
        "be replaced: staging takes the CMS's version at once, the live "
        "website the next time it's sent live. Raises `NotLeftAloneError` "
        "unless that version was left alone. Editors only.",
        mcp=None,
    ),
    on_staging=Reader(
        request=None,
        response=OnStagingResponse,
        description="What staging has, for `send_live` to check before it "
        "sends the same. The app only.",
        mcp=None,
    ),
    baseline=Reader(
        request=None,
        response=BaselineResponse,
        description="Every post file as the CMS last left it, for a new "
        "staging site to start from. The app only.",
        mcp=None,
    ),
    take_in=Workflow(
        request=None,
        response=None,
        description="Read the post files the website already has and take "
        "them in as live posts, before the first update writes anything; "
        "a file it can't read stops it, and nothing is written. The app "
        "only.",
        mcp=None,
    ),
    run_sync=Workflow(
        request=None,
        response=None,
        description="Write the update's files onto the branch in one "
        "commit, taking out the files of posts no longer published and "
        "leaving alone any file changed outside the CMS, then record how "
        "it went. The app only.",
        mcp=None,
    ),
)

# ---------------------------------------------------------------------------
# History: every change, who made it and when. Each post keeps its own,
# and the one activity log keeps every change across the blog.
# ---------------------------------------------------------------------------


class HistoryEntry(Model):
    at: str = Field(
        tag=1,
        default="",
        description="When it happened, ISO 8601; for edits merged into one "
        "entry, the latest of them.",
    )
    who: str = Field(
        tag=2,
        default="",
        description="Who made the change, by name; \"Mokira\" for the app "
        "itself.",
    )
    action: str = Field(
        tag=3,
        default="",
        description="What happened, in words: `created`, `edited`, "
        "`published`, `unpublished`, `discarded the draft`, `changed the "
        "owner`, `changed the date`.",
    )
    detail: str = Field(
        tag=4,
        default="",
        description="More about it: the fields an edit changed, e.g. "
        "`title, body`; what a publish changed from what was published "
        "before; the new owner or date.",
    )
    subject: str = Field(
        tag=5,
        default="",
        description="What changed: `post-<address>` or `site-team`.",
    )
    title: str = Field(
        tag=6,
        default="",
        description="What changed, as people know it: the post's title.",
    )
    log_key: str = Field(
        tag=7,
        default="",
        description="Its place in the activity log, so edits merged into "
        "it replace it there too.",
    )


class PostHistoryState(Model):
    entries: list[HistoryEntry] = Field(
        tag=1,
        default_factory=list,
        description="Everything that happened to one post, oldest first. "
        "Edits within 30 minutes merge, so it stays short.",
    )


class ActivityState(Model):
    log_id: str = Field(
        tag=1,
        default="",
        description="The `OrderedMap` of every change across the blog, "
        "keyed by when it happened.",
    )
    subjects: list[str] = Field(
        tag=2,
        default_factory=list,
        description="Every post with a history, so one with none reads as "
        "empty rather than missing.",
    )


class AddEntryRequest(Model):
    entry: Optional[HistoryEntry] = Field(
        tag=1,
        default=None,
        description="What happened.",
    )


class AddEntryResponse(Model):
    entry: Optional[HistoryEntry] = Field(
        tag=1,
        default=None,
        description="The entry as kept: the new one, or the edit it was "
        "merged into.",
    )


class EntriesResponse(Model):
    entries: list[HistoryEntry] = Field(
        tag=1,
        default_factory=list,
        description="The entries, newest first.",
    )


class RecordRequest(Model):
    entry: Optional[HistoryEntry] = Field(
        tag=1,
        default=None,
        description="What happened, to which post, by whom.",
    )


class HistoryRequest(Model):
    subject: str = Field(
        tag=1,
        default="",
        description="The post: `post-<address>`.",
    )


class RecentRequest(Model):
    limit: int = Field(
        tag=1,
        default=0,
        description="How many to return at most; 0 means 100.",
    )
    start_key: str = Field(
        tag=2,
        default="",
        description="Where the page starts: the `next_key` of the page "
        "before; empty for the newest.",
    )


class RecentResponse(Model):
    entries: list[HistoryEntry] = Field(
        tag=1,
        default_factory=list,
        description="The changes, newest first.",
    )
    next_key: str = Field(
        tag=2,
        default="",
        description="Where the next page starts; empty when this is the "
        "last.",
    )


PostHistoryMethods = Methods(
    add=Writer(
        request=AddEntryRequest,
        response=AddEntryResponse,
        factory=True,
        description="Start a post's history with the first thing that "
        "happened to it. Called by the app, through `Activity.record`.",
        mcp=None,
    ),
    append=Writer(
        request=AddEntryRequest,
        response=AddEntryResponse,
        description="Add what happened, merging one person's edit into "
        "their edit of the last 30 minutes. Called by the app, through "
        "`Activity.record`.",
        mcp=None,
    ),
    clear=Writer(
        request=None,
        response=None,
        description="Forget everything that happened to the post. Called "
        "by the app, through `Activity.forget`, when the post is deleted.",
        mcp=None,
    ),
    entries=Reader(
        request=None,
        response=EntriesResponse,
        description="Everything that happened to the post, newest first. "
        "Read through `Activity.history`.",
        mcp=None,
    ),
)

ActivityMethods = Methods(
    create=Transaction(
        mode=Exclusive(),
        request=None,
        response=None,
        factory=True,
        description="Start the activity log. Called by the app as the CMS "
        "is set up.",
        mcp=None,
    ),
    record=Transaction(
        mode=Exclusive(),
        request=RecordRequest,
        response=None,
        description="Record a change in its post's history and in the log "
        "of every change, in the same step as the change. The app only.",
        mcp=None,
    ),
    forget=Transaction(
        mode=Exclusive(),
        request=HistoryRequest,
        response=None,
        description="Forget a deleted post's own history, so a new post at "
        "its address starts with none. The log across the blog keeps its "
        "entries. The app only, through `Blog.delete_post`.",
        mcp=None,
    ),
    history=Reader(
        request=HistoryRequest,
        response=EntriesResponse,
        description="One post's history, newest first; empty for a post "
        "with none. Editors only.",
        mcp=None,
    ),
    recent=Reader(
        request=RecentRequest,
        response=RecentResponse,
        description="Every change across the blog, newest first, a page at "
        "a time. Editors only.",
        mcp=None,
    ),
)

api = API(
    Site=Type(
        state=SiteState,
        methods=SiteMethods,
        description="The one CMS, keyed `mokira`: the team who may edit. It "
        "is where the app looks up who may do what.",
    ),
    User=Type(
        state=UserState,
        methods=UserMethods,
        description="One person who signs in, created by Reboot at their "
        "first sign-in. Their role, if any, is found on the `Site` by the "
        "address their provider verified.",
    ),
    Blog=Type(
        state=BlogState,
        methods=BlogMethods,
        description="The one blog, keyed `mokira`: the desk every post goes "
        "through. It refuses an address that's taken and keeps the "
        "published posts' list, newest first, changing it in the same step "
        "as each publish.",
    ),
    Post=Type(
        state=PostState,
        methods=PostMethods,
        description="One blog post, keyed by its address, in Markdown, with "
        "a draft and a published version.",
    ),
    Website=Type(
        state=WebsiteState,
        methods=WebsiteMethods,
        description="Keeps one repository up to date with what's "
        "published. `staging`, the private copy the team reads first, "
        "within seconds of each publish; `site`, the live website, only "
        "when an editor sends it live.",
    ),
    PostHistory=Type(
        state=PostHistoryState,
        methods=PostHistoryMethods,
        description="One post's history, keyed `post-<address>` (or "
        "`site-team` for the team).",
    ),
    Activity=Type(
        state=ActivityState,
        methods=ActivityMethods,
        description="The CMS's history, keyed `mokira`: every change across "
        "the blog, who made it and when, newest first.",
    ),
)
