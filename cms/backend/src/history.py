"""Recording a change in the CMS's history, from the transaction that
makes it, so the change and its entry are kept together.

The subjects name what changed: `post-<address>`.
"""

from access import caller_name
from mokira.v1.cms import HistoryEntry, PostText
from mokira.v1.cms_rbt import Activity
from publishing import now_iso
from reboot.aio.contexts import TransactionContext

ACTIVITY_ID = "mokira"

# What an editor knows each field of a post's draft as.
POST_FIELDS = [
    ("title", "title"),
    ("summary", "summary"),
    ("body", "body"),
    ("authorship", "authorship"),
    ("human_edited", "Human edited"),
    ("byline", "author"),
]

KIND_NAMES = {
    "how_to": "How-to",
    "perspective": "Perspective",
}

FIRST_TIME = "for the first time"


def post_subject(slug: str) -> str:
    return f"post-{slug}"


def changed_fields(before: PostText | None, after: PostText) -> str:
    """The fields of a post's draft an edit changed, e.g. `title, body`."""
    old = before or PostText()
    return ", ".join(
        name for field, name in POST_FIELDS
        if getattr(old, field) != getattr(after, field)
    )


def published_changes(before: PostText | None, after: PostText) -> str:
    """What publishing a post changed for readers: `title, body
    changed`, or `for the first time`."""
    if before is None:
        return FIRST_TIME
    fields = changed_fields(before, after)
    return f"{fields} changed" if fields else ""


async def record(
    context: TransactionContext,
    *,
    subject: str,
    action: str,
    title: str = "",
    detail: str = "",
    who: str | None = None,
) -> None:
    """Record what happened to `subject`, by the caller unless `who`
    says otherwise. The history keeps what changed, not the text."""
    await Activity.ref(ACTIVITY_ID).record(
        context,
        entry=HistoryEntry(
            at=now_iso(),
            who=who if who is not None else await caller_name(context),
            action=action,
            detail=detail,
            subject=subject,
            title=title,
        ),
    )
