"""Staging as a folder on this computer: a checkout of the website, which its own dev server shows as files change.

It answers the same questions a repository on GitHub does
(`repository.py`), from the files themselves. An update writes the post
files and stops there: committing and pushing are up to whoever's
checkout it is.
"""

import asyncio
import hashlib
import os
from pathlib import Path
from typing import Sequence

from repository import RepositoryProblem, managed

# What an update's "commit" is called when there is no commit.
WRITTEN = "written"


def _sha(data: bytes) -> str:
    """The hash Git gives a file with these bytes."""
    return hashlib.sha1(b"blob %d\0" % len(data) + data).hexdigest()


class FolderRepository:
    """A checkout of the website on this computer."""

    def __init__(self, folder: str, content_dir: str) -> None:
        self.root = Path(folder).expanduser()
        if not (self.root / content_dir).is_dir():
            raise RepositoryProblem(
                f"There's no copy of the website at {folder}: it has no "
                f"{content_dir} folder."
            )

    def _posts(self, folder: str) -> list[Path]:
        return sorted((self.root / folder).glob("*.md"))

    async def head(self, branch: str) -> str | None:
        return WRITTEN

    async def blob_shas(self, ref: str, folder: str) -> dict[str, str]:

        def read() -> dict[str, str]:
            return {
                f"{folder}/{path.name}": _sha(path.read_bytes())
                for path in self._posts(folder)
            }

        return await asyncio.to_thread(read)

    async def read_files(self, ref: str, folder: str) -> dict[str, str]:

        def read() -> dict[str, str]:
            return {
                f"{folder}/{path.name}": path.read_text(encoding="utf-8")
                for path in self._posts(folder)
            }

        return await asyncio.to_thread(read)

    async def commit(
        self,
        branch: str,
        parent: str,
        files: dict[str, str],
        message: str,
        removed: Sequence[str] = (),
    ) -> str:

        def write() -> None:
            for path, content in files.items():
                assert managed(path, os.path.dirname(path)), path
                target = self.root / path
                # Written beside it, then moved over it, so the dev
                # server never reads half a post.
                partial = target.with_name(f".{target.name}.partial")
                partial.write_bytes(content.encode())
                partial.replace(target)
            for path in removed:
                (self.root / path).unlink(missing_ok=True)

        await asyncio.to_thread(write)
        return WRITTEN
