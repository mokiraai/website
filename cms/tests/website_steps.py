"""Steps that look inside the website's repository, and change it the
way someone working outside the CMS would. A module that uses them has a
`website` fixture, a `FakeRepository`."""

from fake_github import SAMPLE_POST, FakeRepository
from reboot.bdd import given, parsers, then


def _unquoted(text: str) -> str:
    return text.replace('\\"', '"')


@given(parsers.parse('GitHub fails the next {count:d} times it is asked to commit'))
def _github_fails(website: FakeRepository, count: int) -> None:
    website.failures = count


@then(parsers.parse('the website has "{path}" with "{text}"'))
def _has_file_with(website: FakeRepository, path: str, text: str) -> None:
    content = website.files.get(path)
    assert content is not None, f"{path} isn't on the website"
    assert _unquoted(text) in content, content[:400]


@then(parsers.parse('the website has no "{path}"'))
def _has_no_file(website: FakeRepository, path: str) -> None:
    assert path not in website.files


@then(parsers.parse('the website still has "{path}"'))
def _still_has(website: FakeRepository, path: str) -> None:
    assert path in website.files


@then(parsers.parse('the website has had {count:d} commits from the CMS'))
def _commits(website: FakeRepository, count: int) -> None:
    assert website.commits == count


@given(parsers.parse('someone adds "{path}" to the website outside the CMS'))
def _adds(website: FakeRepository, path: str) -> None:
    website.files[path] = SAMPLE_POST.replace("A sample post", "Added by hand")


@given(parsers.parse('someone edits "{path}" on the website outside the CMS'))
def _edits(website: FakeRepository, path: str) -> None:
    website.files[path] += "\nedited by hand\n"
