"""
Activity feed — List recent activity for a board.
"""

from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from src.core.database import db
from src.core.dependencies import get_current_user, require_board_member


class ActivityResponse(BaseModel):
    id: str
    board_id: str
    user_id: str
    user_name: str | None = None
    user_avatar: str | None = None
    action: str
    message: str | None = None
    metadata: dict[str, Any] | None = None
    created_at: str


async def list_activity(board_id: str, limit: int = 50) -> list[ActivityResponse]:
    activities = await db.activity.find_many(
        where={"board_id": board_id},
        order={"created_at": "desc"},
        take=limit,
        include={"user": True},
    )
    return [
        ActivityResponse(
            id=a.id,
            board_id=a.board_id,
            user_id=a.user_id,
            user_name=a.user.name if a.user else None,
            user_avatar=a.user.avatar_url if a.user else None,
            action=a.action,
            message=a.message,
            metadata=a.metadata if isinstance(a.metadata, dict) else None,
            created_at=a.created_at.isoformat(),
        )
        for a in activities
    ]


router = APIRouter(tags=["Activity"])


@router.get("/boards/{board_id}/activity", response_model=list[ActivityResponse])
async def get_activity(
    board_id: str,
    limit: int = Query(50, le=200),
    user: dict[str, Any] = Depends(get_current_user),
) -> list[ActivityResponse]:
    """Get recent activity for a board."""
    await require_board_member(board_id, user)
    return await list_activity(board_id=board_id, limit=limit)
