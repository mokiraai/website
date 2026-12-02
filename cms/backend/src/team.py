"""The team, from the app's `EDITORS` setting.

`EDITORS` lists who may sign in and edit, as `Name <address>`,
separated by commas, e.g. `Ada Lovelace <ada@example.com>, Ben
<ben@example.com>`. It lives in the git-ignored `.env`, so no one's
address is in the repository, which is public.
"""

import os
import re

from mokira.v1.cms import TeamMember

EDITOR = "editor"

# The Mokira team as a whole, as a post's owner: not a person, so never
# on the team list and never someone who signs in. Its key isn't an
# address, so no verified sign-in can ever match it.
TEAM_OWNER_EMAIL = "mokira-team"
TEAM_OWNER_NAME = "Mokira Team"

_ENTRY = re.compile(r"^\s*(?P<name>[^<]+?)\s*<(?P<email>[^>]+)>\s*$")


def parse_editors(setting: str) -> list[TeamMember]:
    """The team a setting lists; an entry that isn't `Name <address>`
    is skipped."""
    team: list[TeamMember] = []
    for entry in setting.split(","):
        match = _ENTRY.match(entry)
        if match is None:
            continue
        team.append(
            TeamMember(
                name=match.group("name"),
                email=match.group("email").strip().lower(),
                role=EDITOR,
            )
        )
    return team


def editors() -> list[TeamMember]:
    return parse_editors(os.environ.get("EDITORS", ""))
