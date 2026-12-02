# Steps the built-in ones can't say: setting the CMS up with its team,
# and signing in with a verified address the way a real sign-in does.
from mokira.v1.cms import TeamMember
from reboot.bdd import given, parsers
from reboot.bdd.fixtures import World
from setup_cms import set_up_cms
from team import EDITOR

TEAM = [
    TeamMember(email="alice@example.com", name="Alice", role=EDITOR),
    TeamMember(email="ben@example.com", name="Ben", role=EDITOR),
]


@given('the CMS is set up for Alice and Ben')
async def _the_cms_is_set_up(world: World) -> None:
    assert world.rbt is not None
    await set_up_cms(
        world.rbt.create_external_context(name="set up", app_internal=True),
        TEAM,
    )


@given(parsers.parse('"{user}" signs in as "{email}"'))
async def _signs_in(world: World, user: str, email: str) -> None:
    assert world.rbt is not None
    world.declare_user(
        user,
        await world.rbt.make_valid_oauth_access_token(
            user_id=user,
            claims={
                "email": email,
                "email_verified": True,
                "name": user.capitalize(),
            },
        ),
    )


# The app's own gestures, and text inside a region, for the browser
# scenarios (the frontend skill's visual-interactive reference).
from typing import Any, cast  # noqa: E402

from playwright.sync_api import Locator, expect  # noqa: E402
from reboot.bdd import then, when  # noqa: E402
from reboot.bdd.web import WebApp  # noqa: E402

ROLE = r'"(?P<name>[^"]+)" (?P<role>[a-z]+)'


def _element(web_app: WebApp, user: str, role: str, name: str) -> Locator:
    # `get_by_role` types its role as a closed list of ARIA names; the
    # steps take any role as text, so the role is cast for mypy.
    return web_app.page(user=user).get_by_role(cast(Any, role), name=name, exact=True)


@when(parsers.re(r'"(?P<user>[^"]+)" drags the ' + ROLE +
                 r' onto the "(?P<target>[^"]+)" (?P<target_role>[a-z]+) in the web app'))
def _drags(web_app: WebApp, user: str, name: str, role: str,
           target: str, target_role: str) -> None:
    _element(web_app, user, role, name).drag_to(
        _element(web_app, user, target_role, target))


# Text inside a region, list item or menu: roles the built-in `sees`
# step does not take, so the two never both match.
@then(parsers.re(r'"(?P<user>[^"]+)" eventually sees "(?P<text>[^"]+)" in the '
                 r'"(?P<name>[^"]+)" (?P<role>region|listitem|list|group|menu|dialog|gridcell) '
                 r'in the web app within (?P<seconds>\d+) seconds'))
def _sees_in_region(web_app: WebApp, user: str, text: str, name: str,
                    role: str, seconds: str) -> None:
    expect(_element(web_app, user, role, name)).to_contain_text(
        text, timeout=int(seconds) * 1000)


# The same, for text that leaves a region: a post deleted elsewhere.
@then(parsers.re(r'"(?P<user>[^"]+)" eventually no longer sees "(?P<text>[^"]+)" in the '
                 r'"(?P<name>[^"]+)" (?P<role>region|listitem|list|group|menu|dialog|gridcell) '
                 r'in the web app within (?P<seconds>\d+) seconds'))
def _no_longer_sees_in_region(web_app: WebApp, user: str, text: str, name: str,
                              role: str, seconds: str) -> None:
    expect(_element(web_app, user, role, name)).not_to_contain_text(
        text, timeout=int(seconds) * 1000)
