from reboot.aio.auth.authorizers import (
    allow_if,
    is_app_internal,
    state_id_is_user_id,
)
from reboot.aio.contexts import ReaderContext, TransactionContext
from mokira.v1.cms_rbt import User


class UserServicer(User.Servicer):

    def authorizer(self):
        return allow_if(any=[state_id_is_user_id, is_app_internal])

    async def set_claims(
        self,
        context: TransactionContext,
        request: User.SetClaimsRequest,
    ) -> None:
        # Each delivery is the whole truth: overwrite, never merge.
        self.state.email = str(request.claims.get("email", "")).lower()
        self.state.email_verified = bool(
            request.claims.get("email_verified", False)
        )
        self.state.name = str(request.claims.get("name", ""))

    async def get(
        self,
        context: ReaderContext,
    ) -> User.GetResponse:
        return User.GetResponse(
            email=self.state.email,
            email_verified=self.state.email_verified,
            name=self.state.name,
        )
