"""Publishing updates the website, against a stand-in for GitHub.

The repository here is `FakeRepository`: the site's code, and a post the
website had before the CMS did, which the CMS takes in first.
"""

from typing import Iterator
from unittest import mock

import pytest
from fake_github import FakeRepository
from reboot.bdd import given, parsers, scenarios, then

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
    monkeypatch.setenv("SITE_REPOSITORY", "mokiraai/website")
    monkeypatch.setenv("SITE_BRANCH", "main")
    monkeypatch.setenv("SITE_URL", "https://www.example.org")
    monkeypatch.setenv("WEBSITE_CHECK_SECONDS", "1")

    async def open_repository() -> FakeRepository:
        return repository

    with mock.patch(
        "servicers.website_servicer.open_repository",
        open_repository,
    ):
        yield repository


def _unquoted(text: str) -> str:
    return text.replace('\\"', '"')


@given(parsers.parse('GitHub fails the next {count:d} times it is asked to commit'))
def _github_fails(website: FakeRepository, count: int) -> None:
    website.failures = count


@then(parsers.parse('the website has "{path}" with "{text}"'))
def _has_file_with(website: FakeRepository, path: str, text: str) -> None:
    content = website.files.get(path)
    assert content is not None, f"{path} isn't on the website"
    assert _unquoted(text) in content, content[:400]


@then(parsers.parse('the website has no "{path}"'))
def _has_no_file(website: FakeRepository, path: str) -> None:
    assert path not in website.files


@then(parsers.parse('the website still has "{path}"'))
def _still_has(website: FakeRepository, path: str) -> None:
    assert path in website.files


@then(parsers.parse('the website has had {count:d} commits from the CMS'))
def _commits(website: FakeRepository, count: int) -> None:
    assert website.commits == count


scenarios('publishing_to_the_site.feature')
