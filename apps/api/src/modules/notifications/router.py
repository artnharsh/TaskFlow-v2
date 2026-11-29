"""
Notifications module — List, mark-read, and mark-all-read.
"""

from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends, Query
from prisma import types
from pydantic import BaseModel

from src.core.database import db
from src.core.dependencies import get_current_user
from src.core.exceptions import NotFound


class NotificationResponse(BaseModel):
    id: str
    type: str
    title: str
    message: str | None = None
    metadata: dict[str, Any] | None = None
    is_read: bool = False
    created_at: str


async def list_notifications(
    user_id: str, unread_only: bool = False, limit: int = 50
) -> list[NotificationResponse]:
    where: types.NotificationWhereInput = {"user_id": user_id}
    if unread_only:
        where["is_read"] = False

    notifications = await db.notification.find_many(
        where=where,
        order={"created_at": "desc"},
        take=limit,
    )
    return [
        NotificationResponse(
            id=n.id,
            type=n.type.value if hasattr(n.type, "value") else str(n.type),
            title=n.title,
            message=n.message,
            metadata=n.metadata if isinstance(n.metadata, dict) else None,
            is_read=n.is_read,
            created_at=n.created_at.isoformat(),
        )
        for n in notifications
    ]


async def mark_read(notification_id: str, user_id: str) -> None:
    notification = await db.notification.find_unique(where={"id": notification_id})
    if not notification or notification.user_id != user_id:
        raise NotFound("Notification")

    await db.notification.update(
        where={"id": notification_id},
        data={"is_read": True, "read_at": datetime.now(UTC)},
    )


async def mark_all_read(user_id: str) -> None:
    await db.notification.update_many(
        where={"user_id": user_id, "is_read": False},
        data={"is_read": True, "read_at": datetime.now(UTC)},
    )


router = APIRouter(prefix="/notifications", tags=["Notifications"])


@router.get("", response_model=list[NotificationResponse])
async def list_notifications_route(
    unread_only: bool = Query(False),
    limit: int = Query(50, le=200),
    user: dict[str, Any] = Depends(get_current_user),
) -> list[NotificationResponse]:
    return await list_notifications(user_id=user["id"], unread_only=unread_only, limit=limit)


@router.post("/{notification_id}/read", status_code=204)
async def mark_read_route(
    notification_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> None:
    await mark_read(notification_id=notification_id, user_id=user["id"])


@router.post("/read-all", status_code=204)
async def mark_all_read_route(user: dict[str, Any] = Depends(get_current_user)) -> None:
    await mark_all_read(user_id=user["id"])
