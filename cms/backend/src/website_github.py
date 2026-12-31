"""Where the live website and staging are built from, and the token the
CMS writes to GitHub with.

The live website, `site`, is `SITE_REPOSITORY` (`owner/name`), built from
`SITE_BRANCH` (`main` unless set); `SITE_URL` says where readers see it.
Staging, `staging`, is `STAGING_REPOSITORY`, `STAGING_BRANCH` and
`STAGING_URL`: a private repository of its own, since the website's is
public. Or it's `STAGING_FOLDER`, a checkout of the website on this
computer (`staging_folder.py`), which wins and needs no token.

Updates are the app's own, not an editor's, so they use the
app's token, `GITHUB_TOKEN`, from the git-ignored `.env`, or
`STAGING_GITHUB_TOKEN` for staging when that's set. Until the repository
and the token are set, an update says so and sends nothing.
"""

import os
from dataclasses import dataclass

from export import content_dir
from repository import GitHubRepository, Repository, RepositoryProblem
from staging_folder import FolderRepository

SITE = "site"
STAGING = "staging"


@dataclass(frozen=True)
class Target:
    """One site the CMS keeps up to date."""

    # What editors call it, to start a sentence with.
    name: str
    repository: str
    branch: str
    url: str
    # The checkout on this computer, for staging that is one.
    folder: str = ""

    @property
    def is_set_up(self) -> bool:
        return self.repository != "" or self.folder != ""


def target(website_id: str) -> Target:
    prefix = "STAGING" if website_id == STAGING else "SITE"
    return Target(
        name="Staging" if website_id == STAGING else "Website",
        repository=os.environ.get(f"{prefix}_REPOSITORY", ""),
        branch=os.environ.get(f"{prefix}_BRANCH", "") or "main",
        url=os.environ.get(f"{prefix}_URL", ""),
        folder=(
            os.environ.get("STAGING_FOLDER", "")
            if website_id == STAGING else ""
        ),
    )


async def open_repository(website_id: str) -> Repository:
    """The site's repository, as the app."""
    wanted = target(website_id)
    if wanted.folder != "":
        return FolderRepository(wanted.folder, content_dir())
    prefix = "STAGING" if website_id == STAGING else "SITE"
    if wanted.repository == "":
        raise RepositoryProblem(
            f"No repository is set up: set {prefix}_REPOSITORY to "
            "`owner/name`."
        )
    live = target(SITE)
    if (
        website_id == STAGING and
        wanted.repository.lower() == live.repository.lower()
    ):
        # The live website's repository is public, and staging has what
        # isn't live yet.
        raise RepositoryProblem(
            "Staging needs a repository of its own: STAGING_REPOSITORY is "
            "the live website's."
        )
    token = os.environ.get("GITHUB_TOKEN", "")
    if website_id == STAGING:
        token = os.environ.get("STAGING_GITHUB_TOKEN", "") or token
    if token == "":
        raise RepositoryProblem(
            "The CMS has no GitHub token: set GITHUB_TOKEN to a token that "
            f"can write to {wanted.repository}."
        )
    return GitHubRepository(wanted.repository, token)
