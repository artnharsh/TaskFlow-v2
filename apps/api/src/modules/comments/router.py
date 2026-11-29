"""
Comments module — CRUD for task comments with threaded replies.
"""

from typing import Any

from fastapi import APIRouter, Depends
from prisma import Json, types
from prisma.models import Comment as CommentModel
from pydantic import BaseModel, Field

from src.core.database import db
from src.core.dependencies import ADMIN_BOARD_ROLES, assert_board_access, get_current_user
from src.core.exceptions import AppException, BadRequest, Forbidden, NotFound


class CommentCreate(BaseModel):
    body: str = Field(..., min_length=1, max_length=10000)
    parent_id: str | None = None


class CommentUpdate(BaseModel):
    body: str = Field(..., min_length=1, max_length=10000)


class CommentResponse(BaseModel):
    id: str
    task_id: str
    author_id: str
    author_name: str | None = None
    parent_id: str | None = None
    body: str
    created_at: str
    updated_at: str


def _comment_response(c: CommentModel) -> CommentResponse:
    return CommentResponse(
        id=c.id,
        task_id=c.task_id,
        author_id=c.author_id,
        author_name=c.author.name if c.author else None,
        parent_id=c.parent_id,
        body=c.body,
        created_at=c.created_at.isoformat(),
        updated_at=c.updated_at.isoformat(),
    )


async def list_comments(task_id: str, user_id: str) -> list[CommentResponse]:
    task = await db.task.find_unique(where={"id": task_id})
    if not task or task.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(task.board_id, user_id)

    comments = await db.comment.find_many(
        where={"task_id": task_id},
        order={"created_at": "asc"},
        include={"author": True},
    )
    return [_comment_response(c) for c in comments]


async def create_comment(
    task_id: str,
    author_id: str,
    body: str,
    parent_id: str | None = None,
) -> CommentResponse:
    task = await db.task.find_unique(where={"id": task_id})
    if not task or task.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(task.board_id, author_id)

    if parent_id:
        parent = await db.comment.find_unique(where={"id": parent_id})
        if not parent or parent.task_id != task_id:
            raise BadRequest("Parent comment does not belong to this task")

    data: types.CommentCreateInput = {
        "task_id": task_id,
        "author_id": author_id,
        "body": body,
    }
    if parent_id:
        data["parent_id"] = parent_id

    comment = await db.comment.create(data=data, include={"author": True})

    await db.activity.create(
        data={
            "board_id": task.board_id,
            "user_id": author_id,
            "action": "comment.created",
            "message": f'Commented on "{task.title}"',
            "metadata": Json({"task_id": task_id, "comment_id": comment.id}),
        }
    )

    return _comment_response(comment)


async def update_comment(comment_id: str, user_id: str, body: str) -> CommentResponse:
    comment = await db.comment.find_unique(
        where={"id": comment_id},
        include={"author": True, "task": True},
    )
    if not comment or not comment.task or comment.task.deleted_at is not None:
        raise NotFound("Comment")

    await assert_board_access(comment.task.board_id, user_id)

    if comment.author_id != user_id:
        raise Forbidden("You can only edit your own comments")

    updated = await db.comment.update(
        where={"id": comment_id}, data={"body": body}, include={"author": True}
    )
    if updated is None:
        raise NotFound("Comment")
    return _comment_response(updated)


async def delete_comment(comment_id: str, user_id: str) -> None:
    comment = await db.comment.find_unique(where={"id": comment_id}, include={"task": True})
    if not comment or not comment.task or comment.task.deleted_at is not None:
        raise NotFound("Comment")

    await assert_board_access(comment.task.board_id, user_id)

    if comment.author_id != user_id:
        try:
            await assert_board_access(comment.task.board_id, user_id, ADMIN_BOARD_ROLES)
        except AppException as exc:
            raise Forbidden("You can only delete your own comments") from exc

    await db.comment.delete(where={"id": comment_id})


# ── Router ──

router = APIRouter(tags=["Comments"])


@router.get("/tasks/{task_id}/comments", response_model=list[CommentResponse])
async def list_comments_route(
    task_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> list[CommentResponse]:
    return await list_comments(task_id=task_id, user_id=user["id"])


@router.post("/tasks/{task_id}/comments", response_model=CommentResponse, status_code=201)
async def create_comment_route(
    task_id: str, body: CommentCreate, user: dict[str, Any] = Depends(get_current_user)
) -> CommentResponse:
    return await create_comment(
        task_id=task_id, author_id=user["id"], body=body.body, parent_id=body.parent_id
    )


@router.patch("/comments/{comment_id}", response_model=CommentResponse)
async def update_comment_route(
    comment_id: str, body: CommentUpdate, user: dict[str, Any] = Depends(get_current_user)
) -> CommentResponse:
    return await update_comment(comment_id=comment_id, user_id=user["id"], body=body.body)


@router.delete("/comments/{comment_id}", status_code=204)
async def delete_comment_route(
    comment_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> None:
    await delete_comment(comment_id=comment_id, user_id=user["id"])
