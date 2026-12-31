"""A stand-in for GitHub: the website's repository in memory, with the
same methods the app calls on GitHub, for the scenarios to look inside.
Borrowed from the Reboot editor's tests."""

from typing import Sequence

from export import post_markdown
from repository import RepositoryProblem, blob_sha

BRANCH = "main"

BLOG = "src/content/blog"

# A post the website had before the CMS did, in the website's format,
# bylined to Alice, who is on the team.
SAMPLE_POST = post_markdown(
    {
        "title": "A sample post",
        "summary": "One the website had first.",
        "order": 1,
        "kind": "perspective",
        "author": "Alice",
        "authorship": "human",
        "human_edited": False,
        "human_edited_by": "",
        "published_at": "2026-11-01T09:00:00-06:00",
        "updated_at": "2026-11-01T09:00:00-06:00",
    },
    "## Hello\n\nThe website had this first.",
)


# A post the website had, bylined to the Mokira team as a whole.
TEAM_POST = post_markdown(
    {
        "title": "A post from the team",
        "summary": "Written by all of us.",
        "order": 2,
        "kind": "perspective",
        "author": "Mokira Team",
        "authorship": "human",
        "human_edited": False,
        "human_edited_by": "",
        "published_at": "2026-11-02T09:00:00-06:00",
        "updated_at": "2026-11-02T09:00:00-06:00",
    },
    "From the whole team.",
)


class FakeRepository:
    """The website's repository: the site's code, a post the website had
    before the CMS did, and the branch Vercel builds from. With
    `unreadable`, also a post file the CMS can't read."""

    def __init__(self, unreadable: bool = False, team_post: bool = False) -> None:
        self.files: dict[str, str] = {
            "README.md": "# Mokira platform site\n",
            "src/pages/index.astro": "---\n---\n",
            f"{BLOG}/sample-post.md": SAMPLE_POST,
        }
        if unreadable:
            self.files[f"{BLOG}/broken.md"] = "No front matter here.\n"
        if team_post:
            self.files[f"{BLOG}/team-post.md"] = TEAM_POST
        self.commits = 0
        # Whether GitHub refuses the CMS's token here.
        self.refused = False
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

    async def read_files(self, ref: str, folder: str) -> dict[str, str]:
        return {
            path: content
            for path, content in self.files.items()
            if path.startswith(folder + "/") and
            "/" not in path.removeprefix(folder + "/") and
            path.endswith(".md")
        }

    async def commit(
        self,
        branch: str,
        parent: str,
        files: dict[str, str],
        message: str,
        removed: Sequence[str] = (),
    ) -> str:
        if self.refused:
            raise RepositoryProblem("GitHub refused.")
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
