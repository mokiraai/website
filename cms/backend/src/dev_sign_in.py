"""The CMS's local sign-in: Reboot's development account picker,
offering the team from the `EDITORS` setting instead of its five
made-up people, so an editor signs in locally as themself.

For local development only, like `Development()`: production signs in
with a real provider (`main.py`).
"""

import hashlib
from dataclasses import dataclass
from urllib.parse import urlencode, urlparse

from jinja2 import Template
from reboot.aio.auth.oauth_providers import (
    _DEVELOPMENT_AVATAR_COLORS,
    Development,
    ExchangeResult,
    UserId,
)
from reboot.aio.http import origin_from_request
from starlette.requests import Request
from starlette.responses import HTMLResponse


@dataclass(frozen=True)
class Person:
    """A real person the account picker offers, by their own address."""

    name: str
    email: str


def _code(person: Person) -> str:
    """The code the picker sends back for a person: their address."""
    return person.email


def _user_id(person: Person) -> UserId:
    """A stable user id for a real person, from their address, so they
    come back as the same user every time they sign in locally."""
    digest = hashlib.sha256(f"mokira-cms:dev:{person.email}".encode())
    return UserId(f"dev-{digest.hexdigest()[:16]}")


class TeamDevelopment(Development):
    """`Development()`'s account picker, offering only `people`."""

    def __init__(self, *, people: list[Person], **kwargs) -> None:
        super().__init__(**kwargs)
        self._people = {_code(person): person for person in people}

    async def _dev_login(self, request: Request) -> HTMLResponse:
        # As `Development()` does: the callback must be this server's
        # own, same-origin, so the page can't be turned into an open
        # redirect or a script injection.
        callback_uri = request.query_params.get("redirect_uri", "")
        state = request.query_params.get("state", "")
        parsed = urlparse(callback_uri)
        if (
            parsed.scheme not in ("http", "https")
            or f"{parsed.scheme}://{parsed.netloc}"
            != origin_from_request(request)
        ):
            return HTMLResponse(
                "Invalid `redirect_uri`: must be same-origin.",
                status_code=400,
            )
        accounts = []
        for index, (code, person) in enumerate(self._people.items()):
            accounts.append(
                {
                    "name": person.name,
                    "email": person.email,
                    "initial": person.name[0],
                    "href": callback_uri
                    + "?"
                    + urlencode({"code": code, "state": state}),
                    "color": _DEVELOPMENT_AVATAR_COLORS[
                        index % len(_DEVELOPMENT_AVATAR_COLORS)
                    ],
                }
            )
        template = self._login_page_template
        assert isinstance(template, Template)
        return HTMLResponse(template.render(accounts=accounts))

    async def exchange_code(
        self,
        code: str,
        redirect_uri: str,
    ) -> ExchangeResult:
        person = self._people.get(code)
        if person is None:
            # Only this picker makes codes, and only for `people`; the
            # OAuth server turns this into a graceful `access_denied`.
            raise ValueError(f"Unknown sign-in: {code!r}")
        return ExchangeResult(
            user_id=_user_id(person),
            tokens=None,
            claims=self._presented_claims(
                {
                    "email": person.email,
                    "email_verified": True,
                    "name": person.name,
                }
            ),
        )

