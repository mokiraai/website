"""A stand-in for GitHub: the website's repository in memory, with the
same methods the app calls on GitHub, for the scenarios to look inside.
Borrowed from the Reboot editor's tests."""

from typing import Sequence

from repository import blob_sha

BRANCH = "main"

BLOG = "src/content/blog"


class FakeRepository:
    """The website's repository: the site's code, a sample post nobody
    published here, and the branch Vercel builds from."""

    def __init__(self) -> None:
        self.files: dict[str, str] = {
            "README.md": "# Mokira platform site\n",
            "src/pages/index.astro": "---\n---\n",
            f"{BLOG}/sample-post.md": "---\ntitle: \"Sample\"\n---\n",
        }
        self.commits = 0
        # How many of the next commits fail as if GitHub were down.
        self.failures = 0

    async def head(self, branch: str) -> str | None:
        return f"{branch}#{self.commits}" if branch == BRANCH else None

    async def blob_shas(self, ref: str, folder: str) -> dict[str, str]:
        return {
            path: blob_sha(content)
            for path, content in self.files.items()
            if path.startswith(folder + "/")
        }

    async def commit(
        self,
        branch: str,
        parent: str,
        files: dict[str, str],
        message: str,
        removed: Sequence[str] = (),
    ) -> str:
        if self.failures > 0:
            self.failures -= 1
            raise ConnectionError("GitHub is down")
        assert branch == BRANCH
        assert parent == f"{BRANCH}#{self.commits}", "not a fast-forward"
        self.files.update(files)
        for path in removed:
            self.files.pop(path)
        self.commits += 1
        return f"{BRANCH}#{self.commits}"
