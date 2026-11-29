"""
Search module — Workspace-scoped search across accessible boards, tasks, and comments.
"""

from typing import Any

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel

from src.core.database import db
from src.core.dependencies import assert_board_access, get_current_user


class SearchBoardHit(BaseModel):
    id: str
    title: str
    description: str | None = None
    color: str | None = None


class SearchTaskHit(BaseModel):
    id: str
    board_id: str
    board_title: str
    column_id: str
    title: str
    description: str | None = None
    priority: str
    due_date: str | None = None


class SearchCommentHit(BaseModel):
    id: str
    task_id: str
    board_id: str
    task_title: str
    body: str
    author_name: str | None = None
    created_at: str


class SearchResponse(BaseModel):
    query: str
    boards: list[SearchBoardHit]
    tasks: list[SearchTaskHit]
    comments: list[SearchCommentHit]


async def _accessible_board_ids(user_id: str, board_id: str | None = None) -> list[str]:
    if board_id:
        await assert_board_access(board_id, user_id)
        return [board_id]

    owned = await db.board.find_many(where={"owner_id": user_id, "deleted_at": None})
    memberships = await db.boardmember.find_many(
        where={"user_id": user_id, "board": {"is": {"deleted_at": None}}},
    )
    ids = {b.id for b in owned}
    ids.update(m.board_id for m in memberships)
    return list(ids)


async def search_workspace(
    user_id: str,
    query: str,
    board_id: str | None = None,
    limit: int = 20,
) -> SearchResponse:
    board_ids = await _accessible_board_ids(user_id, board_id)
    if not board_ids:
        return SearchResponse(query=query, boards=[], tasks=[], comments=[])

    boards = await db.board.find_many(
        where={
            "id": {"in": board_ids},
            "deleted_at": None,
            "OR": [
                {"title": {"contains": query, "mode": "insensitive"}},
                {"description": {"contains": query, "mode": "insensitive"}},
            ],
        },
        take=limit,
    )

    tasks = await db.task.find_many(
        where={
            "board_id": {"in": board_ids},
            "deleted_at": None,
            "OR": [
                {"title": {"contains": query, "mode": "insensitive"}},
                {"description": {"contains": query, "mode": "insensitive"}},
            ],
        },
        include={"board": True},
        order={"updated_at": "desc"},
        take=limit,
    )

    comments = await db.comment.find_many(
        where={
            "body": {"contains": query, "mode": "insensitive"},
            "task": {"is": {"board_id": {"in": board_ids}, "deleted_at": None}},
        },
        include={"author": True, "task": True},
        order={"created_at": "desc"},
        take=limit,
    )

    return SearchResponse(
        query=query,
        boards=[
            SearchBoardHit(
                id=b.id,
                title=b.title,
                description=b.description,
                color=b.color,
            )
            for b in boards
        ],
        tasks=[
            SearchTaskHit(
                id=t.id,
                board_id=t.board_id,
                board_title=t.board.title if t.board else "",
                column_id=t.column_id,
                title=t.title,
                description=t.description,
                priority=t.priority.value if hasattr(t.priority, "value") else str(t.priority),
                due_date=t.due_date.isoformat() if t.due_date else None,
            )
            for t in tasks
        ],
        comments=[
            SearchCommentHit(
                id=c.id,
                task_id=c.task_id,
                board_id=c.task.board_id if c.task else "",
                task_title=c.task.title if c.task else "",
                body=c.body,
                author_name=c.author.name if c.author else None,
                created_at=c.created_at.isoformat(),
            )
            for c in comments
        ],
    )


router = APIRouter(prefix="/search", tags=["Search"])


@router.get("", response_model=SearchResponse)
async def search(
    q: str = Query(..., min_length=1, max_length=100),
    board_id: str | None = Query(None),
    limit: int = Query(20, ge=1, le=50),
    user: dict[str, Any] = Depends(get_current_user),
) -> SearchResponse:
    """Search across boards, tasks, and comments the user can access."""
    return await search_workspace(
        user_id=user["id"], query=q.strip(), board_id=board_id, limit=limit
    )
