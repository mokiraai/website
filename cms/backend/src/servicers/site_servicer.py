from access import caller_email, is_team_editor, member_for
from history import record
from mokira.v1.cms import TeamMember
from mokira.v1.cms_rbt import Site
from reboot.aio.auth.authorizers import (
    allow_if,
    has_verified_token,
    is_app_internal,
)
from reboot.aio.contexts import ReaderContext, TransactionContext, WriterContext


def _lowered(team: list[TeamMember]) -> list[TeamMember]:
    return [
        TeamMember(
            email=member.email.strip().lower(),
            name=member.name,
            role=member.role,
        ) for member in team
    ]


class SiteServicer(Site.Servicer):

    def authorizer(self):
        app_only = allow_if(all=[is_app_internal])
        signed_in = allow_if(any=[is_app_internal, has_verified_token])
        return Site.Authorizer(
            create=app_only,
            set_team=app_only,
            # Addresses stay with the team, and the app, which matches a
            # byline on the website to a team member when it takes posts in.
            team=allow_if(any=[is_team_editor, is_app_internal]),
            my_role=signed_in,
            role_for=signed_in,
        )

    async def create(
        self,
        context: WriterContext,
        request: Site.CreateRequest,
    ) -> None:
        if not context.constructor:
            return
        self.state.team = _lowered(list(request.team))

    async def set_team(
        self,
        context: TransactionContext,
        request: Site.SetTeamRequest,
    ) -> None:
        team = _lowered(list(request.team))
        changed = self.state.team != team
        self.state.team = team
        if changed:
            await record(
                context,
                subject="site-team",
                action="changed the team",
                title="Team",
            )

    async def team(
        self,
        context: ReaderContext,
    ) -> Site.TeamResponse:
        return Site.TeamResponse(team=self.state.team)

    async def my_role(
        self,
        context: ReaderContext,
    ) -> Site.MyRoleResponse:
        # The team is right here in state, so look the caller up directly.
        member = member_for(self.state.team, await caller_email(context))
        if member is None:
            return Site.MyRoleResponse()
        return Site.MyRoleResponse(role=member.role, name=member.name)

    async def role_for(
        self,
        context: ReaderContext,
        request: Site.RoleForRequest,
    ) -> Site.RoleForResponse:
        member = member_for(self.state.team, request.email.strip().lower())
        if member is None:
            return Site.RoleForResponse()
        return Site.RoleForResponse(role=member.role, name=member.name)
