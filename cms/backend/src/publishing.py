"""What publishing needs: the moment, the keys the indexes sort by, and
how a page of a list is asked for.

An `OrderedMap` sorts its keys as text, so a published post is keyed by
when it was first published, in UTC so every key has the same shape,
then its address, so two posts published in the same second still have
keys of their own.
"""

import re
from datetime import datetime, timezone

SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")

DEFAULT_LIMIT = 100

POST_KINDS = ["how_to", "perspective"]


def now_iso() -> str:
    """The current moment, ISO 8601 to the millisecond, in the server's
    own time zone, so two posts published in the same second still sort
    in the order they were published."""
    return datetime.now().astimezone().isoformat(timespec="milliseconds")


def is_slug(slug: str) -> bool:
    """Lower-case letters, digits and single hyphens, nothing else."""
    return SLUG.match(slug) is not None


def post_key(first_published_at: str, slug: str) -> str:
    """The published index's key for a post."""
    moment = datetime.fromisoformat(first_published_at)
    utc = moment.astimezone(timezone.utc).isoformat(timespec="milliseconds")
    return f"{utc}|{slug}"


def page_limit(limit: int) -> int:
    """How many entries a page holds: what was asked, or the default."""
    return limit if limit > 0 else DEFAULT_LIMIT
