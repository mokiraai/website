"""Which repository the website is built from, and the token the CMS
writes to it with.

The repository is `SITE_REPOSITORY` (`owner/name`), built from
`SITE_BRANCH` (`main` unless set); `SITE_URL` says where readers see the
blog. Updates are the app's own, not an editor's, so they use the app's
token, `GITHUB_TOKEN`, from the git-ignored `.env`. Until the
repository and the token are set, an update says so and sends nothing.
"""

import os

from repository import GitHubRepository, Repository, RepositoryProblem


def repository_name() -> str:
    return os.environ.get("SITE_REPOSITORY", "")


def branch() -> str:
    return os.environ.get("SITE_BRANCH", "") or "main"


def site_url() -> str:
    return os.environ.get("SITE_URL", "")


async def open_repository() -> Repository:
    """The website's repository, as the app."""
    name = repository_name()
    if name == "":
        raise RepositoryProblem(
            "No website is set up: set SITE_REPOSITORY to `owner/name`."
        )
    token = os.environ.get("GITHUB_TOKEN", "")
    if token == "":
        raise RepositoryProblem(
            "The CMS has no GitHub token: set GITHUB_TOKEN to a token that "
            "can write to the website's repository."
        )
    return GitHubRepository(name, token)
