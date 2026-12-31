"""The posts the website already has, read back from their files.

A new CMS takes these in before it writes anything, so the website keeps
them. A file is Markdown with front matter in the shape `export.py`
writes and `../src/content.config.ts` declares: one `key: value` a line,
the values JSON (or plain YAML text, for a file someone wrote by hand).
"""

import json
from datetime import datetime

from mokira.v1.cms import PostText, TakeInPostRequest, TakenInPost
from publishing import POST_KINDS, is_slug


class UnreadablePost(Exception):
    """A post file the CMS can't take in, in words for editors."""


def _value(raw: str) -> object:
    raw = raw.strip()
    if raw == "":
        return ""
    try:
        return json.loads(raw)
    except ValueError:
        # Plain YAML text, maybe in single quotes.
        if len(raw) >= 2 and raw[0] == raw[-1] == "'":
            return raw[1:-1].replace("''", "'")
        return raw


def _front_matter(path: str, content: str) -> tuple[dict[str, object], str]:
    lines = content.replace("\r\n", "\n").split("\n")
    if not lines or lines[0].strip() != "---":
        raise UnreadablePost(f"{path} has no front matter.")
    for end in range(1, len(lines)):
        if lines[end].strip() == "---":
            break
    else:
        raise UnreadablePost(f"{path}'s front matter never ends.")
    fields: dict[str, object] = {}
    for line in lines[1:end]:
        if line.strip() == "" or line.lstrip().startswith("#"):
            continue
        key, colon, raw = line.partition(":")
        if colon == "" or key != key.strip() or key == "":
            raise UnreadablePost(
                f"{path} has a front matter line the CMS can't read: "
                f"{line.strip()}"
            )
        fields[key] = _value(raw)
    body = "\n".join(lines[end + 1:]).strip("\n")
    return fields, body


def _text(fields: dict[str, object], key: str) -> str:
    value = fields.get(key, "")
    return value if isinstance(value, str) else str(value)


def _moment(path: str, value: str) -> str:
    try:
        datetime.fromisoformat(value)
    except ValueError:
        raise UnreadablePost(f"{path} has a date the CMS can't read: {value}")
    return value


def read_post(path: str, content: str) -> TakenInPost:
    """One post file, as a post to take in. Raises `UnreadablePost` for
    a file without a title or a date the CMS can place."""
    slug = path.rsplit("/", 1)[-1].removesuffix(".md")
    if not is_slug(slug):
        raise UnreadablePost(f"{path}'s name isn't a post address.")
    fields, body = _front_matter(path, content)
    title = _text(fields, "title")
    if title == "":
        raise UnreadablePost(f"{path} has no title.")
    first = _text(fields, "published_at")
    if first == "":
        raise UnreadablePost(f"{path} has no published_at date.")
    first = _moment(path, first)
    updated = _text(fields, "updated_at") or first
    updated = _moment(path, updated)
    kind = _text(fields, "kind")
    edited = fields.get("human_edited", False)
    return TakenInPost(
        slug=slug,
        post=TakeInPostRequest(
            kind=kind if kind in POST_KINDS else "perspective",
            text=PostText(
                title=title,
                summary=_text(fields, "summary"),
                body=body,
                authorship=_text(fields, "authorship"),
                human_edited=edited is True,
                # `owner` is what files from before posts had an author
                # of their own call it.
                byline=_text(fields, "author") or _text(fields, "owner"),
            ),
            human_edited_by=_text(fields, "human_edited_by"),
            first_published_at=first,
            published_at=updated,
        ),
    )


def shown_files(files: dict[str, str]) -> dict[str, str]:
    """The post files the website shows. One marked `draft` or `sample`
    isn't a published post, and taking it in would publish it."""
    shown = {}
    for path, content in files.items():
        fields, _ = _front_matter(path, content)
        if fields.get("draft") is not True and fields.get("sample") is not True:
            shown[path] = content
    return shown


def read_posts(files: dict[str, str]) -> list[TakenInPost]:
    """Every post file, read; the first one the CMS can't read stops it."""
    return [read_post(path, files[path]) for path in sorted(files)]
