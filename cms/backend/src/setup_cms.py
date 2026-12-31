"""What the CMS needs before anyone uses it: the activity log, the team,
the blog and the website's updater. Run on every start (`main.py`) and
by the scenarios; each call leaves what exists as it is."""

import hashlib
import json

from access import SITE_ID
from history import ACTIVITY_ID
from mokira.v1.cms import TeamMember
from mokira.v1.cms_rbt import Activity, Blog, Site, Website
from reboot.aio.external import ExternalContext
from servicers.blog_servicer import BLOG_ID
from servicers.website_servicer import STAGING_ID, WEBSITE_ID


def fingerprint(value: object) -> str:
    text = json.dumps(value, sort_keys=True).encode()
    return hashlib.sha256(text).hexdigest()[:12]


async def set_up_cms(context: ExternalContext, team: list[TeamMember]) -> None:
    # The history first: every change from here on is recorded in it.
    await Activity.create(context, ACTIVITY_ID)
    site, _ = await Site.create(context, SITE_ID, team=team)
    # `create` leaves a CMS that exists as it is, so a change to the
    # team since reaches it here, once per change.
    await site.idempotently(
        f"Set team {fingerprint([member.model_dump() for member in team])}"
    ).set_team(context, team=team)
    blog, _ = await Blog.create(context, BLOG_ID)
    # Posts from before they had an author of their own get the one they
    # were published under, once.
    await blog.idempotently("Fill in bylines").fill_in_bylines(context)
    await Website.start(context, WEBSITE_ID)
    await Website.start(context, STAGING_ID)
