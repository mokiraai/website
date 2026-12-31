"""Staging in a folder on this computer, with a real folder; the live
website is a stand-in for GitHub."""

from pathlib import Path
from typing import Iterator
from unittest import mock

import pytest
from fake_github import FakeRepository
from reboot.bdd import given, parsers, scenarios, then
from repository import Repository

# The application and the browser, as the other scenarios have them.
from web_test import application, frontend  # noqa: F401
from website_github import open_repository as open_for_real

# The steps that look inside the website's repository.
from website_steps import *  # noqa: F401,F403


@pytest.fixture
def website() -> FakeRepository:
    return FakeRepository()


@pytest.fixture
def folder(tmp_path: Path, website: FakeRepository) -> Path:
    root = tmp_path / "website-staging"
    for path, content in website.files.items():
        (root / path).parent.mkdir(parents=True, exist_ok=True)
        (root / path).write_text(content)
    return root


@pytest.fixture(autouse=True)
def sites(
    request: pytest.FixtureRequest,
    website: FakeRepository,
    folder: Path,
    monkeypatch: pytest.MonkeyPatch,
) -> Iterator[None]:
    no_website = request.node.get_closest_marker("no_live_website") is not None
    monkeypatch.setenv(
        "SITE_REPOSITORY",
        "" if no_website else "mokiraai/website",
    )
    monkeypatch.setenv("SITE_BRANCH", "main")
    monkeypatch.setenv("STAGING_FOLDER", str(folder))
    monkeypatch.setenv("STAGING_URL", "http://localhost:4330")
    monkeypatch.setenv("WEBSITE_CHECK_SECONDS", "1")

    async def open_repository(website_id: str) -> Repository:
        if website_id == "site":
            return website
        return await open_for_real(website_id)

    with mock.patch(
        "servicers.website_servicer.open_repository",
        open_repository,
    ):
        yield


@then(parsers.parse('the staging folder has "{path}" with "{text}"'))
def _has(folder: Path, path: str, text: str) -> None:
    assert text in (folder / path).read_text()


@then(parsers.parse('the staging folder has no "{path}"'))
def _has_no(folder: Path, path: str) -> None:
    assert not (folder / path).exists()


@then('the staging folder has only post files that are whole')
def _whole(folder: Path) -> None:
    names = {path.name for path in (folder / "src/content/blog").iterdir()}
    assert names == {"hello.md", "sample-post.md"}


@given(parsers.parse('someone edits "{path}" in the staging folder'))
def _edits(folder: Path, path: str) -> None:
    with (folder / path).open("a") as file:
        file.write("\nedited by hand\n")


@given('the live website is connected')
def _connected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("SITE_REPOSITORY", "mokiraai/website")


scenarios('staging_folder.feature')
