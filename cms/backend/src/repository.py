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
        path."""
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


# Why an update left a post file as it was.
CHANGED = "changed"
MISSING = "missing"
UNKNOWN = "unknown"
STAGING = "staging"


@dataclass
class LeftAlone:
    """A post file an update didn't touch: its version there (`sha`, ""
    when it's gone) and why."""

    path: str
    sha: str
    reason: str


@dataclass
class SyncOutcome:
    """What an update did: the commit it made, if anything differed,
    the files it wrote and took out, the ones it left alone, and every
    file as the CMS last left it, for the next update to compare with."""

    commit: str | None
    written: dict[str, str]
    sent: list[str] = field(default_factory=list)
    removed: list[str] = field(default_factory=list)
    left_alone: list[LeftAlone] = field(default_factory=list)


def managed(path: str, folder: str) -> bool:
    """A post file the CMS owns: Markdown directly in the blog folder."""
    if not path.startswith(folder + "/"):
        return False
    name = path.removeprefix(folder + "/")
    return "/" not in name and name.endswith(".md")


async def sync_files(
    repository: Repository,
    *,
    files: dict[str, str],
    written: dict[str, str],
    held: Sequence[str] = (),
    folder: str,
    branch: str,
    message: str,
) -> SyncOutcome:
    """Bring `folder` on `branch` up to what's published, in one commit
    straight onto the branch.

    `written` is each post file's hash as the CMS last left it. A file is
    changed or taken out only while it still has that hash: anything
    else is someone's own work, and stays, as does a `held` file."""
    head = await repository.head(branch)
    if head is None:
        raise RepositoryProblem(f"The repository has no branch {branch}.")
    # At `head`, not the branch, so a push made meanwhile can't slip in
    # between looking and writing: the commit would no longer fit on the
    # branch, and the update starts over.
    shas = await repository.blob_shas(head, folder)
    changed: dict[str, str] = {}
    removed: list[str] = []
    left_alone: list[LeftAlone] = []
    after = dict(written)
    for path in sorted(set(files) | set(written) | set(shas)):
        if not managed(path, folder):
            continue
        there = shas.get(path)
        ours = written.get(path)
        content = files.get(path)
        wanted = None if content is None else blob_sha(content)
        if there == wanted:
            # As it should be already; from here on it's the CMS's.
            if wanted is None:
                after.pop(path, None)
            else:
                after[path] = wanted
        elif content is None and ours is None:
            left_alone.append(LeftAlone(path, there or "", UNKNOWN))
        elif there != ours:
            left_alone.append(
                LeftAlone(path, there or "", CHANGED if there else MISSING)
            )
        elif path in held:
            left_alone.append(LeftAlone(path, there or "", STAGING))
        elif content is None:
            removed.append(path)
            after.pop(path)
        else:
            assert wanted is not None
            changed[path] = content
            after[path] = wanted
    if not changed and not removed:
        return SyncOutcome(commit=None, written=after, left_alone=left_alone)
    commit = await repository.commit(
        branch,
        head,
        changed,
        message,
        removed=removed,
    )
    return SyncOutcome(
        commit=commit,
        written=after,
        sent=sorted(changed),
        removed=removed,
        left_alone=left_alone,
    )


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
            if entry["type"] != "file" or not managed(entry["path"], folder):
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
