"""
TaskFlow v2 — FastAPI Dependencies
Reusable dependencies for route injection.
"""

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer

from src.core.database import db
from src.core.exceptions import Forbidden, NotFound, Unauthorized
from src.core.security import decode_token

bearer_scheme = HTTPBearer(auto_error=False)


async def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
) -> dict:
    """
    Extract and validate the current user from the JWT access token.

    Returns a dict with user fields from the database.
    Raises Unauthorized if the token is missing, invalid, or the user doesn't exist.
    """
    if not credentials:
        raise Unauthorized("Missing authorization token")

    payload = decode_token(credentials.credentials)
    if not payload or payload.get("type") != "access":
        raise Unauthorized("Invalid access token")

    user_id: str = payload.get("sub", "")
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


async def require_board_member(board_id: str, user: dict = Depends(get_current_user)) -> dict:
    """
    Verify the current user is a member of the specified board.
    Returns the user dict if authorized.
    """
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    # Owner always has access
    if board.owner_id == user["id"]:
        return user

    # Check membership
    membership = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user["id"]}}
    )
    if not membership:
        raise Forbidden("You are not a member of this board")

    return user


async def require_board_admin(board_id: str, user: dict = Depends(get_current_user)) -> dict:
    """
    Verify the current user is the owner or admin of the specified board.
    Returns the user dict if authorized.
    """
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    # Owner always has admin access
    if board.owner_id == user["id"]:
        return user

    # Check membership with admin role
    membership = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": user["id"]}},
        include={"role": True},
    )
    if not membership:
        raise Forbidden("You are not a member of this board")

    if membership.role and membership.role.name in ("owner", "admin"):
        return user

    raise Forbidden("Admin access required")
