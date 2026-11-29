import asyncio
import logging
import os

from dev_sign_in import Person, TeamDevelopment
from reboot.aio.applications import Application
from reboot.aio.auth.oauth import OAuth
from reboot.aio.auth.oauth_providers import (
    Development,
    Google,
    OAuthProviderByEnvironment,
)
from reboot.aio.external import InitializeContext
from reboot.std.collections.ordered_map.v1.ordered_map import (
    ordered_map_library,
)
from servicers.blog_servicer import BlogServicer
from servicers.history_servicer import ActivityServicer, PostHistoryServicer
from servicers.post_servicer import PostServicer
from servicers.site_servicer import SiteServicer
from servicers.user_servicer import UserServicer
from servicers.website_servicer import WebsiteServicer
from setup_cms import set_up_cms
from team import editors

logging.basicConfig(level=logging.INFO)

SERVICERS = [
    SiteServicer,
    UserServicer,
    BlogServicer,
    PostServicer,
    WebsiteServicer,
    ActivityServicer,
    PostHistoryServicer,
]

# The blog's lists and the activity log are `OrderedMap`s.
LIBRARIES = [ordered_map_library()]

CLAIMS = ["email", "email_verified", "name"]


async def initialize(context: InitializeContext):
    await set_up_cms(context, editors())


def development():
    """Locally, the sign-in picker offers the team from `EDITORS`; with
    no one listed yet, Reboot's own made-up people, who can sign in but
    aren't editors."""
    people = [Person(name=member.name, email=member.email) for member in editors()]
    if not people:
        return Development(claims=CLAIMS)
    return TeamDevelopment(claims=CLAIMS, people=people)


async def main():
    await Application(
        servicers=SERVICERS,
        libraries=LIBRARIES,
        initialize=initialize,
        oauth=OAuth(
            provider=OAuthProviderByEnvironment(
                dev=development(),
                # Online, the team signs in with Google; the CMS lets in
                # only the verified addresses `EDITORS` lists. `.get()`, so
                # local runs need no Google credentials.
                prod=Google(
                    client_id=os.environ.get("GOOGLE_OAUTH_CLIENT_ID"),
                    client_secret=os.environ.get("GOOGLE_OAUTH_CLIENT_SECRET"),
                    claims=CLAIMS,
                ),
            ),
            # The backend serves the web app itself, so the app's only
            # browser origin is its own, which is always trusted.
            allowed_origins=[],
        ),
    ).run()


if __name__ == '__main__':
    asyncio.run(main())
