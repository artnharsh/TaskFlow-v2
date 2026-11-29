"""
TaskFlow v2 — FastAPI Dependencies & RBAC Helpers
Reusable dependencies for route injection and service-layer authorization.
"""

from typing import Any

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from src.core.database import db
from src.core.exceptions import Forbidden, NotFound, Unauthorized
from src.core.security import decode_token_safe

bearer_scheme = HTTPBearer(auto_error=False)

ALL_BOARD_ROLES = frozenset({"owner", "admin", "editor", "viewer", "member"})
EDITOR_BOARD_ROLES = frozenset({"owner", "admin", "editor", "member"})
ADMIN_BOARD_ROLES = frozenset({"owner", "admin"})


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict[str, Any]:
    """
    Extract and validate the current user from the JWT access token.

    Returns a dict with user fields from the database.
    Raises Unauthorized if the token is missing, invalid, or the user doesn't exist.
    """
    if not credentials:
        raise Unauthorized("Missing authorization token")

    payload = decode_token_safe(credentials.credentials)
    if not payload or payload.get("type") != "access":
        raise Unauthorized("Invalid access token")

    user_id = str(payload.get("sub", ""))
    if not user_id:
        raise Unauthorized("Invalid access token")

    user = await db.user.find_unique(where={"id": user_id})
    if not user:
        raise Unauthorized("User not found")

    return {
        "id": user.id,
        "name": user.name,
        "email": user.email,
        "avatar_url": user.avatar_url,
        "is_email_verified": user.is_email_verified,
        "created_at": user.created_at.isoformat(),
    }


async def assert_board_access(
    board_id: str,
    user_id: str,
    allowed_roles: frozenset[str] | None = None,
) -> str:
    """
    Verify that a board exists (not soft-deleted) and the user has access.
    Optionally enforce that the user's role is in `allowed_roles`.

    Returns the effective role name ("owner", "admin", "editor", or "viewer").
    """
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    if board.owner_id == user_id:
        return "owner"

    membership = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user_id}},
        include={"role": True},
    )
    if not membership:
        raise Forbidden("You are not a member of this board")

    role_name = membership.role.name if membership.role else "editor"
    if allowed_roles is not None and role_name not in allowed_roles:
        raise Forbidden("Insufficient permissions for this board action")

    return role_name


async def require_board_member(
    board_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> dict[str, Any]:
    """Verify the current user is any member (or owner) of the specified board."""
    role_name = await assert_board_access(board_id, str(user["id"]), ALL_BOARD_ROLES)
    return {**user, "board_role": role_name}


async def require_board_editor(
    board_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> dict[str, Any]:
    """Verify the current user can edit items on the specified board (owner, admin, or editor)."""
    role_name = await assert_board_access(board_id, str(user["id"]), EDITOR_BOARD_ROLES)
    return {**user, "board_role": role_name}


async def require_board_admin(
    board_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> dict[str, Any]:
    """Verify the current user is the owner or admin of the specified board."""
    role_name = await assert_board_access(board_id, str(user["id"]), ADMIN_BOARD_ROLES)
    return {**user, "board_role": role_name}
