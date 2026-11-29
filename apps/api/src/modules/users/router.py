"""
Users module — Current user profile updates and password management.
"""

from typing import Any

from fastapi import APIRouter, Depends
from prisma import Json, types
from pydantic import BaseModel, Field

from src.core.database import db
from src.core.dependencies import get_current_user
from src.core.exceptions import NotFound, Unauthorized
from src.core.security import hash_password, verify_password
from src.modules.auth.schemas import UserResponse


class UserProfileUpdate(BaseModel):
    name: str | None = Field(None, min_length=2, max_length=100)
    avatar_url: str | None = Field(None, max_length=1000)
    preferences: dict[str, Any] | None = None


class PasswordChangeRequest(BaseModel):
    current_password: str = Field(..., min_length=1)
    new_password: str = Field(..., min_length=8, max_length=72)


async def update_profile(user_id: str, updates: dict[str, Any]) -> UserResponse:
    user = await db.user.find_unique(where={"id": user_id})
    if not user:
        raise NotFound("User")

    data: types.UserUpdateInput = {}
    if "name" in updates and updates["name"] is not None:
        data["name"] = str(updates["name"])
    if "avatar_url" in updates:
        data["avatar_url"] = updates["avatar_url"] or None
    if "preferences" in updates and updates["preferences"] is not None:
        data["preferences"] = Json(updates["preferences"])

    if data:
        updated = await db.user.update(where={"id": user_id}, data=data)
        if updated is None:
            raise NotFound("User")
        user = updated

    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        avatar_url=user.avatar_url,
        is_email_verified=user.is_email_verified,
        created_at=user.created_at.isoformat(),
    )


async def change_password(user_id: str, current_password: str, new_password: str) -> None:
    user = await db.user.find_unique(where={"id": user_id})
    if not user:
        raise NotFound("User")

    if not verify_password(current_password, user.password_hash):
        raise Unauthorized("Current password is incorrect")

    await db.user.update(
        where={"id": user_id},
        data={"password_hash": hash_password(new_password)},
    )
    await db.refreshtoken.update_many(
        where={"user_id": user_id, "is_revoked": False},
        data={"is_revoked": True},
    )


router = APIRouter(prefix="/users", tags=["Users"])


@router.patch("/me", response_model=UserResponse)
async def update_me(
    body: UserProfileUpdate,
    user: dict[str, Any] = Depends(get_current_user),
) -> UserResponse:
    """Update the authenticated user's profile."""
    return await update_profile(user_id=user["id"], updates=body.model_dump(exclude_unset=True))


@router.post("/me/password", status_code=204)
async def update_password(
    body: PasswordChangeRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> None:
    """Change the authenticated user's password and revoke active refresh tokens."""
    await change_password(
        user_id=user["id"],
        current_password=body.current_password,
        new_password=body.new_password,
    )
