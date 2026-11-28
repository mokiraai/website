"""What's published here, as the files the website reads.

The website (the Astro site in this repository) reads its blog from
`src/content/blog/*.md`: Markdown with front matter in the shape
`src/content.config.ts` declares. This writes them, one per published
post, newest first by `order`. Only what's published is written; a
draft is never sent. The front matter's values are JSON, which YAML
reads as they are, so a title with a colon or a quote in it needs no
care.
"""

import asyncio
import json
import os

from mokira.v1.cms import ContentFile, PostText
from mokira.v1.cms_rbt import Blog, Post
from reboot.aio.contexts import TransactionContext

BLOG_ID = "mokira"

DEFAULT_CONTENT_DIR = "src/content/blog"


def content_dir() -> str:
    return os.environ.get("SITE_CONTENT_DIR", DEFAULT_CONTENT_DIR)


def post_markdown(fields: dict[str, object], body: str) -> str:
    front = "\n".join(
        f"{key}: {json.dumps(value, ensure_ascii=False)}"
        for key, value in fields.items()
    )
    return f"---\n{front}\n---\n\n{body.strip()}\n"


async def _published_slugs(context: TransactionContext) -> list[str]:
    """Every published post's address, newest first."""
    slugs: list[str] = []
    start = ""
    while True:
        page = await Blog.ref(BLOG_ID).published_posts(
            context,
            start_key=start,
            limit=100,
        )
        slugs.extend(card.slug for card in page.posts)
        if page.next_key == "":
            return slugs
        start = page.next_key


async def published_files(context: TransactionContext) -> list[ContentFile]:
    """One file per published post, in the website's format."""
    slugs = await _published_slugs(context)
    posts = await asyncio.gather(
        *[Post.ref(slug).published(context) for slug in slugs]
    )
    files = []
    for order, (slug, post) in enumerate(zip(slugs, posts), start=1):
        text = post.text or PostText()
        files.append(
            ContentFile(
                path=f"{content_dir()}/{slug}.md",
                content=post_markdown(
                    {
                        "title": text.title,
                        "summary": text.summary,
                        "order": order,
                        "kind": post.kind,
                        "owner": post.owner_name,
                        "authorship": text.authorship,
                        "human_edited": text.human_edited,
                        "human_edited_by": post.human_edited_by,
                        "published_at": post.first_published_at,
                        "updated_at": post.published_at,
                    },
                    text.body,
                ),
            )
        )
    return files
