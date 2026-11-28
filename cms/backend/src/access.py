"""Who may do what: the team's roles, and how a caller is recognised as
an editor.

A caller is known by the address their sign-in provider verified, never
by their sign-in id: roles are kept by address on the `Site`. An
unverified address is a claim anybody can make, so it finds nothing.
"""

from typing import Any

import rbt.v1alpha1.errors_pb2 as errors
from mokira.v1.cms import SiteState, TeamMember
from mokira.v1.cms_rbt import Site, User
from reboot.aio.auth.authorizers import Authorizer
from reboot.aio.contexts import ReaderContext, TransactionContext, WriterContext
from team import EDITOR

# Any method's context, from which the caller is known.
CallerContext = ReaderContext | WriterContext | TransactionContext

SITE_ID = "mokira"

# The authorship labels, as stored, and as readers see them.
AUTHORSHIP_LABELS = {
    "human": "Human written",
    "human_and_ai": "Human and AI written",
    "ai": "AI written",
}


def member_for(team: list[TeamMember], email: str) -> TeamMember | None:
    """The team member with this lower-cased address, if any."""
    if email == "":
        return None
    for member in team:
        if member.email == email:
            return member
    return None


async def caller_email(context: CallerContext) -> str:
    """The caller's verified address, lower-cased, or "" for none."""
    if context.auth is None or context.auth.user_id is None:
        return ""
    user = await User.ref(context.auth.user_id).get(context)
    if not user.email_verified:
        return ""
    return user.email.strip().lower()


async def caller_name(context: CallerContext) -> str:
    """The caller's name: as the team knows them, else as their provider
    gave it, or "Mokira" for the app itself."""
    if context.auth is None or context.auth.user_id is None:
        return "Mokira"
    user = await User.ref(context.auth.user_id).get(context)
    if user.email_verified and user.email:
        member = await Site.ref(SITE_ID).role_for(context, email=user.email)
        if member.name:
            return member.name
    return user.name or user.email or "Mokira"


async def caller_role(context: CallerContext) -> str:
    """The caller's role on the team, or "" for none."""
    email = await caller_email(context)
    if email == "":
        return ""
    response = await Site.ref(SITE_ID).role_for(context, email=email)
    return response.role


async def is_editor(
    *,
    context: ReaderContext,
    **kwargs: Any,
) -> Authorizer.Decision:
    """Ok for the app itself and for an editor on the team."""
    if context.app_internal:
        return errors.Ok()
    if context.auth is None or context.auth.user_id is None:
        return errors.Unauthenticated()
    if await caller_role(context) == EDITOR:
        return errors.Ok()
    return errors.PermissionDenied()


async def is_team_editor(
    *,
    context: ReaderContext,
    state: SiteState | None = None,
    **kwargs: Any,
) -> Authorizer.Decision:
    """`is_editor` for the `Site` itself, which has the team in its own
    state and so needn't call itself to find the caller's role."""
    if context.app_internal:
        return errors.Ok()
    if context.auth is None or context.auth.user_id is None:
        return errors.Unauthenticated()
    team = state.team if state is not None else []
    member = member_for(team, await caller_email(context))
    if member is not None and member.role == EDITOR:
        return errors.Ok()
    return errors.PermissionDenied()
