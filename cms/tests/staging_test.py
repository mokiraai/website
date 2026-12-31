"""Staging and sending live, against stand-ins for both repositories.

Staging starts as a copy of the website, as a new staging site does.
"""

from typing import Iterator
from unittest import mock

import pytest
from fake_github import FakeRepository
from reboot.bdd import given, parsers, scenarios, then

# The application and the browser, as the other scenarios have them.
from web_test import application, frontend  # noqa: F401

# The steps that look inside the website's repository.
from website_steps import *  # noqa: F401,F403


@pytest.fixture
def website() -> FakeRepository:
    return FakeRepository()


@pytest.fixture
def staging() -> FakeRepository:
    return FakeRepository()


@pytest.fixture(autouse=True)
def repositories(
    website: FakeRepository,
    staging: FakeRepository,
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[None]:
    monkeypatch.setenv("SITE_REPOSITORY", "mokiraai/website")
    monkeypatch.setenv("SITE_BRANCH", "main")
    monkeypatch.setenv("SITE_URL", "https://www.example.org")
    monkeypatch.setenv("STAGING_REPOSITORY", "mokiraai/website-staging")
    monkeypatch.delenv("STAGING_FOLDER", raising=False)
    monkeypatch.setenv("STAGING_BRANCH", "main")
    monkeypatch.setenv("STAGING_URL", "https://staging.example.org")
    monkeypatch.setenv("WEBSITE_CHECK_SECONDS", "1")

    async def open_repository(website_id: str) -> FakeRepository:
        return {"site": website, "staging": staging}[website_id]

    with mock.patch(
        "servicers.website_servicer.open_repository",
        open_repository,
    ):
        yield


@then(parsers.parse('staging has "{path}" with "{text}"'))
def _staging_has(staging: FakeRepository, path: str, text: str) -> None:
    content = staging.files.get(path)
    assert content is not None, f"{path} isn't on staging"
    assert text.replace('\\"', '"') in content, content[:400]


@given('staging refuses the CMS\'s changes')
def _staging_refuses(staging: FakeRepository) -> None:
    staging.refused = True


@given(parsers.parse('someone edits "{path}" on staging outside the CMS'))
def _edits_staging(staging: FakeRepository, path: str) -> None:
    staging.files[path] += "\nedited by hand\n"


scenarios('staging.feature')
