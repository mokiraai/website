"""Publishing updates the website, against a stand-in for GitHub.

The repository here is `FakeRepository`: the site's code, and a post the
website had before the CMS did, which the CMS takes in first.
"""

from typing import Iterator
from unittest import mock

import pytest
from fake_github import SAMPLE_POST, FakeRepository
from reboot.bdd import scenarios

# The steps that look inside the website's repository.
from website_steps import *  # noqa: F401,F403

# The application and the browser, as the other scenarios have them.
from web_test import application, frontend  # noqa: F401


@pytest.fixture(autouse=True)
def website(
    request: pytest.FixtureRequest,
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[FakeRepository]:
    # A scenario tagged `@unreadable_post` starts with a post file the
    # CMS can't read.
    repository = FakeRepository(
        unreadable=request.node.get_closest_marker("unreadable_post") is not None,
        team_post=request.node.get_closest_marker("team_post") is not None,
    )
    if request.node.get_closest_marker("draft_post") is not None:
        repository.files["src/content/blog/not-ready.md"] = SAMPLE_POST.replace(
            "\n---\n\n", "\ndraft: true\n---\n\n", 1)
    monkeypatch.delenv("STAGING_REPOSITORY", raising=False)
    monkeypatch.delenv("STAGING_FOLDER", raising=False)
    monkeypatch.setenv("SITE_REPOSITORY", "mokiraai/website")
    monkeypatch.setenv("SITE_BRANCH", "main")
    monkeypatch.setenv("SITE_URL", "https://www.example.org")
    monkeypatch.setenv("WEBSITE_CHECK_SECONDS", "1")

    async def open_repository(website_id: str) -> FakeRepository:
        assert website_id == "site", "no staging site is set up here"
        return repository

    with mock.patch(
        "servicers.website_servicer.open_repository",
        open_repository,
    ):
        yield repository


scenarios('publishing_to_the_site.feature')
