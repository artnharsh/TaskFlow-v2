"""
Columns module — Schemas, service, and API routes.
"""

from datetime import UTC, datetime
from typing import Any

from fastapi import APIRouter, Depends
from prisma import types
from pydantic import BaseModel, Field

from src.core.database import db
from src.core.dependencies import (
    EDITOR_BOARD_ROLES,
    assert_board_access,
    get_current_user,
    require_board_editor,
)
from src.core.exceptions import BadRequest, NotFound
from src.modules.boards.schemas import ColumnResponse
from src.sockets.server import emit_to_board


class ColumnCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)


class ColumnUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=200)


class ColumnReorder(BaseModel):
    """List of column IDs in the desired order."""

    column_ids: list[str]


async def create_column(board_id: str, title: str) -> ColumnResponse:
    last = await db.column.find_first(
        where={"board_id": board_id, "deleted_at": None},
        order={"position": "desc"},
    )
    position = (last.position + 1.0) if last else 0.0

    col = await db.column.create(
        data={"board_id": board_id, "title": title, "position": position}
    )
    resp = ColumnResponse(id=col.id, title=col.title, position=col.position, board_id=col.board_id)
    await emit_to_board(board_id, "column:created", resp.model_dump())
    return resp


async def update_column(column_id: str, user_id: str, title: str | None = None) -> ColumnResponse:
    col = await db.column.find_unique(where={"id": column_id})
    if not col or col.deleted_at is not None:
        raise NotFound("Column")

    await assert_board_access(col.board_id, user_id, EDITOR_BOARD_ROLES)

    data: types.ColumnUpdateInput = {}
    if title is not None:
        data["title"] = title
    if data:
        updated = await db.column.update(where={"id": column_id}, data=data)
        if updated is None:
            raise NotFound("Column")
        col = updated

    resp = ColumnResponse(id=col.id, title=col.title, position=col.position, board_id=col.board_id)
    await emit_to_board(col.board_id, "column:updated", resp.model_dump())
    return resp


async def delete_column(column_id: str, user_id: str) -> None:
    col = await db.column.find_unique(where={"id": column_id})
    if not col or col.deleted_at is not None:
        raise NotFound("Column")

    await assert_board_access(col.board_id, user_id, EDITOR_BOARD_ROLES)
    await db.column.update(where={"id": column_id}, data={"deleted_at": datetime.now(UTC)})
    await emit_to_board(col.board_id, "column:deleted", {"id": column_id, "board_id": col.board_id})


async def reorder_columns(board_id: str, column_ids: list[str]) -> list[ColumnResponse]:
    existing = await db.column.find_many(where={"board_id": board_id, "deleted_at": None})
    valid_ids = {c.id for c in existing}
    if any(cid not in valid_ids for cid in column_ids):
        raise BadRequest("All column_ids must belong to this board")

    results = []
    for i, col_id in enumerate(column_ids):
        col = await db.column.update(where={"id": col_id}, data={"position": float(i)})
        if col is None:
            raise NotFound("Column")
        results.append(
            ColumnResponse(id=col.id, title=col.title, position=col.position, board_id=col.board_id)
        )

    await emit_to_board(
        board_id,
        "column:reordered",
        {
            "board_id": board_id,
            "columns": [{"id": c.id, "position": c.position} for c in results],
        },
    )
    return results


# ── Router ──

router = APIRouter(tags=["Columns"])


@router.post("/boards/{board_id}/columns", response_model=ColumnResponse, status_code=201)
async def create_column_route(
    board_id: str, body: ColumnCreate, user: dict[str, Any] = Depends(get_current_user)
) -> ColumnResponse:
    await require_board_editor(board_id, user)
    return await create_column(board_id=board_id, title=body.title)


@router.patch("/columns/{column_id}", response_model=ColumnResponse)
async def update_column_route(
    column_id: str, body: ColumnUpdate, user: dict[str, Any] = Depends(get_current_user)
) -> ColumnResponse:
    return await update_column(column_id=column_id, user_id=user["id"], title=body.title)


@router.delete("/columns/{column_id}", status_code=204)
async def delete_column_route(
    column_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> None:
    await delete_column(column_id=column_id, user_id=user["id"])


@router.post("/boards/{board_id}/columns/reorder", response_model=list[ColumnResponse])
async def reorder_columns_route(
    board_id: str, body: ColumnReorder, user: dict[str, Any] = Depends(get_current_user)
) -> list[ColumnResponse]:
    await require_board_editor(board_id, user)
    return await reorder_columns(board_id=board_id, column_ids=body.column_ids)
