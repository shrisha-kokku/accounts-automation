import os
from dataclasses import dataclass
from hmac import compare_digest
from typing import Annotated

from fastapi import Depends, HTTPException
from fastapi.security import HTTPBasic, HTTPBasicCredentials


@dataclass(frozen=True)
class DemoIdentity:
    username: str
    workspace: str
    can_review: bool


DEMO_ACCOUNTS = {
    "preparer": ("studio", False, "FINANCE_DEMO_PREPARER_KEY"),
    "reviewer": ("studio", True, "FINANCE_DEMO_REVIEWER_KEY"),
    "other-preparer": ("services", False, "FINANCE_DEMO_OTHER_KEY"),
}
basic = HTTPBasic()


def identify(credentials: Annotated[HTTPBasicCredentials, Depends(basic)]) -> DemoIdentity:
    if os.getenv("FINANCE_DEMO_MODE") != "1":
        raise HTTPException(503, "Demo accounts are disabled")
    account = DEMO_ACCOUNTS.get(credentials.username)
    if account:
        workspace, can_review, key = account
        configured = os.getenv(key)
        if configured and compare_digest(configured.encode(), credentials.password.encode()):
            return DemoIdentity(credentials.username, workspace, can_review)
    raise HTTPException(401, "Invalid demo credentials")
