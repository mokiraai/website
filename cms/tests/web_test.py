"""The CMS's scenarios, backend and browser alike, run against the
application with its real authorizers, serving the web app from its own
origin the way a deployment does."""

from typing import Iterator

import pytest
from main import CLAIMS, LIBRARIES, SERVICERS
from reboot.aio.applications import Application
from reboot.aio.auth.oauth import OAuth
from reboot.aio.auth.oauth_providers import (
    Development,
    OAuthProviderByEnvironment,
)
from reboot.bdd import scenarios
from reboot.bdd.frontend import Frontend
from reboot.bdd.vite import vite


@pytest.fixture
def frontend() -> Iterator[Frontend]:
    with vite(directory='frontend') as frontend:
        yield frontend


@pytest.fixture
def application() -> Application:
    development = Development(claims=CLAIMS)
    return Application(
        servicers=SERVICERS,
        libraries=LIBRARIES,
        # The harness is neither `rbt dev run` nor `rbt serve`, so name
        # the Development picker for both.
        oauth=OAuth(
            provider=OAuthProviderByEnvironment(
                dev=development,
                prod=development,
            ),
            # The web app is served at the backend's own origin, so no
            # other origin may act on its session cookie.
            allowed_origins=[],
        ),
    )


scenarios(
    'posts.feature',
    'unpublishing.feature',
    'publish_dates.feature',
    'history.feature',
    'deleting.feature',
    'team_owner.feature',
    'previewing.feature',
)
