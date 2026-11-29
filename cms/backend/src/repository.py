"""The website's repository, as an update needs it: the files under the
blog folder, and one commit straight onto the website's branch.

`Repository` is what an update asks of the repository. `GitHubRepository`
answers through GitHub's REST API with a token, without cloning. The
scenarios use a stand-in with the same methods.

An update is safe to run again: it compares each file with what the
branch already has and writes only the ones that differ.

Borrowed from the Reboot editor's `site_repository.py`.
"""

import hashlib
from dataclasses import dataclass, field
from typing import Protocol, Sequence

import httpx

API = "https://api.github.com"


class RepositoryProblem(Exception):
    """Something an editor can act on, in their words."""


class Repository(Protocol):

    async def head(self, branch: str) -> str | None:
        """The branch's latest commit, or None when there's no branch."""
        ...

    async def blob_shas(self, ref: str, folder: str) -> dict[str, str]:
        """Each file's Git blob hash at `ref`, by path, for the files
        anywhere under `folder`."""
        ...

    async def read_files(self, ref: str, folder: str) -> dict[str, str]:
        """The text of each post file directly in `folder` at `ref`, by
        path: the files an update would write or take out."""
        ...

    async def commit(
        self,
        branch: str,
        parent: str,
        files: dict[str, str],
        message: str,
        removed: Sequence[str] = (),
    ) -> str:
        """Commit these files, and the removal of `removed`, on top of
        `parent` and point `branch` at the commit. Never a force push."""
        ...


def blob_sha(content: str) -> str:
    """The hash Git gives a file with this text, so a file can be
    compared with the repository's without fetching it."""
    data = content.encode()
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


@dataclass
class SyncOutcome:
    """What an update did: the commit it made, if anything differed,
    and the files it wrote and took out."""

    commit: str | None
    sent: list[str] = field(default_factory=list)
    removed: list[str] = field(default_factory=list)


def _managed(path: str, folder: str) -> bool:
    """A post file the CMS owns: Markdown directly in the blog folder."""
    if not path.startswith(folder + "/"):
        return False
    name = path.removeprefix(folder + "/")
    return "/" not in name and name.endswith(".md")


async def sync_files(
    repository: Repository,
    *,
    files: dict[str, str],
    folder: str,
    branch: str,
    message: str,
) -> SyncOutcome:
    """Make `folder` on `branch` exactly what's published: write the
    files that differ and take out the post files that aren't published
    any more, in one commit straight onto the branch. Anything else is
    left alone."""
    head = await repository.head(branch)
    if head is None:
        raise RepositoryProblem(
            f"The website's repository has no branch {branch}."
        )
    shas = await repository.blob_shas(branch, folder)
    changed = {
        path: content
        for path, content in files.items()
        if shas.get(path) != blob_sha(content)
    }
    removed = sorted(
        path for path in shas if path not in files and _managed(path, folder)
    )
    if not changed and not removed:
        return SyncOutcome(commit=None)
    commit = await repository.commit(
        branch,
        head,
        changed,
        message,
        removed=removed,
    )
    return SyncOutcome(commit=commit, sent=sorted(changed), removed=removed)


class GitHubRepository:
    """The website's repository on GitHub, as the app."""

    def __init__(self, name: str, token: str) -> None:
        self.name = name
        self.client = httpx.AsyncClient(
            base_url=f"{API}/repos/{name}",
            headers={
                "Authorization": f"Bearer {token}",
                "Accept": "application/vnd.github+json",
                "X-GitHub-Api-Version": "2022-11-28",
                "User-Agent": "mokira-cms",
            },
            timeout=30.0,
        )

    async def _call(
        self,
        method: str,
        path: str,
        **kwargs: object,
    ) -> httpx.Response:
        response = await self.client.request(method, path, **kwargs)  # type: ignore[arg-type]
        if response.status_code in (401, 403):
            raise RepositoryProblem(
                "GitHub refused: the CMS's GitHub token needs write access "
                f"to {self.name}."
            )
        return response

    async def head(self, branch: str) -> str | None:
        response = await self._call("GET", f"/git/ref/heads/{branch}")
        if response.status_code == 404:
            return None
        response.raise_for_status()
        return str(response.json()["object"]["sha"])

    async def blob_shas(self, ref: str, folder: str) -> dict[str, str]:
        shas: dict[str, str] = {}
        pending = [folder]
        while pending:
            path = pending.pop()
            response = await self._call(
                "GET",
                f"/contents/{path}",
                params={"ref": ref},
            )
            if response.status_code == 404:
                continue
            response.raise_for_status()
            for entry in response.json():
                if entry["type"] == "dir":
                    pending.append(entry["path"])
                elif entry["type"] == "file":
                    shas[entry["path"]] = entry["sha"]
        return shas

    async def read_files(self, ref: str, folder: str) -> dict[str, str]:
        response = await self._call(
            "GET",
            f"/contents/{folder}",
            params={"ref": ref},
        )
        if response.status_code == 404:
            return {}
        response.raise_for_status()
        files: dict[str, str] = {}
        for entry in response.json():
            if entry["type"] != "file" or not _managed(entry["path"], folder):
                continue
            raw = await self._call(
                "GET",
                f"/contents/{entry['path']}",
                params={"ref": ref},
                headers={"Accept": "application/vnd.github.raw+json"},
            )
            raw.raise_for_status()
            files[entry["path"]] = raw.text
        return files

    async def commit(
        self,
        branch: str,
        parent: str,
        files: dict[str, str],
        message: str,
        removed: Sequence[str] = (),
    ) -> str:
        parent_commit = await self._call("GET", f"/git/commits/{parent}")
        parent_commit.raise_for_status()
        tree = await self._call(
            "POST",
            "/git/trees",
            json={
                "base_tree": parent_commit.json()["tree"]["sha"],
                "tree": [
                    {
                        "path": path,
                        "mode": "100644",
                        "type": "blob",
                        "content": content,
                    }
                    for path, content in files.items()
                ]
                # A null sha takes the file out of the tree.
                + [
                    {
                        "path": path,
                        "mode": "100644",
                        "type": "blob",
                        "sha": None,
                    }
                    for path in removed
                ],
            },
        )
        tree.raise_for_status()
        commit = await self._call(
            "POST",
            "/git/commits",
            json={
                "message": message,
                "tree": tree.json()["sha"],
                "parents": [parent],
            },
        )
        commit.raise_for_status()
        sha = str(commit.json()["sha"])
        moved = await self._call(
            "PATCH",
            f"/git/refs/heads/{branch}",
            json={"sha": sha, "force": False},
        )
        moved.raise_for_status()
        return sha
