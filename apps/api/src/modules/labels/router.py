"""
Labels module — Board label CRUD and task-label assignment.
"""

from typing import Any

from fastapi import APIRouter, Depends
from prisma import types
from prisma.models import Label as LabelModel
from pydantic import BaseModel, Field

from src.core.database import db
from src.core.dependencies import (
    EDITOR_BOARD_ROLES,
    assert_board_access,
    get_current_user,
    require_board_editor,
    require_board_member,
)
from src.core.exceptions import BadRequest, NotFound
from src.modules.tasks.schemas import LabelSummary

HEX_COLOR_PATTERN = r"^#[0-9a-fA-F]{6}$"


class LabelCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    color: str = Field(..., pattern=HEX_COLOR_PATTERN)


class LabelUpdate(BaseModel):
    name: str | None = Field(None, min_length=1, max_length=50)
    color: str | None = Field(None, pattern=HEX_COLOR_PATTERN)


class LabelResponse(LabelSummary):
    board_id: str
    created_at: str


def _label_response(lbl: LabelModel) -> LabelResponse:
    return LabelResponse(
        id=lbl.id,
        board_id=lbl.board_id,
        name=lbl.name,
        color=lbl.color,
        created_at=lbl.created_at.isoformat(),
    )


async def list_labels(board_id: str) -> list[LabelResponse]:
    labels = await db.label.find_many(
        where={"board_id": board_id},
        order={"created_at": "asc"},
    )
    return [_label_response(lbl) for lbl in labels]


async def create_label(board_id: str, name: str, color: str) -> LabelResponse:
    lbl = await db.label.create(data={"board_id": board_id, "name": name, "color": color})
    return _label_response(lbl)


async def update_label(label_id: str, user_id: str, updates: dict[str, Any]) -> LabelResponse:
    lbl = await db.label.find_unique(where={"id": label_id})
    if not lbl:
        raise NotFound("Label")

    await assert_board_access(lbl.board_id, user_id, EDITOR_BOARD_ROLES)

    data: types.LabelUpdateInput = {}
    if "name" in updates and updates["name"] is not None:
        data["name"] = str(updates["name"])
    if "color" in updates and updates["color"] is not None:
        data["color"] = str(updates["color"])

    if data:
        updated = await db.label.update(where={"id": label_id}, data=data)
        if updated is None:
            raise NotFound("Label")
        lbl = updated
    return _label_response(lbl)


async def delete_label(label_id: str, user_id: str) -> None:
    lbl = await db.label.find_unique(where={"id": label_id})
    if not lbl:
        raise NotFound("Label")

    await assert_board_access(lbl.board_id, user_id, EDITOR_BOARD_ROLES)
    await db.label.delete(where={"id": label_id})


async def attach_label(task_id: str, label_id: str, user_id: str) -> None:
    task = await db.task.find_unique(where={"id": task_id})
    if not task or task.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(task.board_id, user_id, EDITOR_BOARD_ROLES)

    lbl = await db.label.find_unique(where={"id": label_id})
    if not lbl:
        raise NotFound("Label")
    if lbl.board_id != task.board_id:
        raise BadRequest("Label and task must belong to the same board")

    existing = await db.tasklabel.find_unique(
        where={"task_id_label_id": {"task_id": task_id, "label_id": label_id}}
    )
    if not existing:
        await db.tasklabel.create(data={"task_id": task_id, "label_id": label_id})


async def detach_label(task_id: str, label_id: str, user_id: str) -> None:
    task = await db.task.find_unique(where={"id": task_id})
    if not task or task.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(task.board_id, user_id, EDITOR_BOARD_ROLES)

    existing = await db.tasklabel.find_unique(
        where={"task_id_label_id": {"task_id": task_id, "label_id": label_id}}
    )
    if existing:
        await db.tasklabel.delete(
            where={"task_id_label_id": {"task_id": task_id, "label_id": label_id}}
        )


router = APIRouter(tags=["Labels"])


@router.get("/boards/{board_id}/labels", response_model=list[LabelResponse])
async def list_labels_route(
    board_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> list[LabelResponse]:
    await require_board_member(board_id, user)
    return await list_labels(board_id=board_id)


@router.post("/boards/{board_id}/labels", response_model=LabelResponse, status_code=201)
async def create_label_route(
    board_id: str,
    body: LabelCreate,
    user: dict[str, Any] = Depends(get_current_user),
) -> LabelResponse:
    await require_board_editor(board_id, user)
    return await create_label(board_id=board_id, name=body.name, color=body.color)


@router.patch("/labels/{label_id}", response_model=LabelResponse)
async def update_label_route(
    label_id: str,
    body: LabelUpdate,
    user: dict[str, Any] = Depends(get_current_user),
) -> LabelResponse:
    return await update_label(
        label_id=label_id,
        user_id=user["id"],
        updates=body.model_dump(exclude_unset=True),
    )


@router.delete("/labels/{label_id}", status_code=204)
async def delete_label_route(
    label_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> None:
    await delete_label(label_id=label_id, user_id=user["id"])


@router.post("/tasks/{task_id}/labels/{label_id}", status_code=204)
async def attach_label_route(
    task_id: str,
    label_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> None:
    await attach_label(task_id=task_id, label_id=label_id, user_id=user["id"])


@router.delete("/tasks/{task_id}/labels/{label_id}", status_code=204)
async def detach_label_route(
    task_id: str,
    label_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> None:
    await detach_label(task_id=task_id, label_id=label_id, user_id=user["id"])
