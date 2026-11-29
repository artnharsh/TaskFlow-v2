"""
Tasks module — API routes.
"""

from typing import Any

from fastapi import APIRouter, Depends, Query

from src.core.dependencies import get_current_user, require_board_editor, require_board_member
from src.modules.tasks import service
from src.modules.tasks.schemas import TaskCreate, TaskMove, TaskResponse, TaskUpdate

router = APIRouter(tags=["Tasks"])


@router.get("/boards/{board_id}/tasks", response_model=list[TaskResponse])
async def list_tasks(
    board_id: str,
    column_id: str | None = Query(None),
    priority: str | None = Query(None),
    assignee_id: str | None = Query(None),
    user: dict[str, Any] = Depends(get_current_user),
) -> list[TaskResponse]:
    """List tasks for a board with optional filters."""
    await require_board_member(board_id, user)
    return await service.list_tasks(
        board_id=board_id, column_id=column_id, priority=priority, assignee_id=assignee_id
    )


@router.post("/boards/{board_id}/tasks", response_model=TaskResponse, status_code=201)
async def create_task(
    board_id: str,
    body: TaskCreate,
    user: dict[str, Any] = Depends(get_current_user),
) -> TaskResponse:
    """Create a new task in the specified column."""
    await require_board_editor(board_id, user)
    return await service.create_task(
        board_id=board_id,
        column_id=body.column_id,
        title=body.title,
        created_by=user["id"],
        description=body.description,
        priority=body.priority,
        assignee_id=body.assignee_id,
        due_date=body.due_date,
        label_ids=body.label_ids,
        source=body.source,
    )


@router.patch("/tasks/{task_id}", response_model=TaskResponse)
async def update_task(
    task_id: str,
    body: TaskUpdate,
    user: dict[str, Any] = Depends(get_current_user),
) -> TaskResponse:
    """Update a task's fields."""
    return await service.update_task(
        task_id=task_id,
        user_id=user["id"],
        updates=body.model_dump(exclude_unset=True),
    )


@router.post("/tasks/{task_id}/move", response_model=TaskResponse)
async def move_task(
    task_id: str,
    body: TaskMove,
    user: dict[str, Any] = Depends(get_current_user),
) -> TaskResponse:
    """Move a task to a different column/position (drag-drop)."""
    return await service.move_task(
        task_id=task_id,
        column_id=body.column_id,
        position=body.position,
        user_id=user["id"],
    )


@router.delete("/tasks/{task_id}", status_code=204)
async def delete_task(
    task_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> None:
    """Soft-delete a task."""
    await service.delete_task(task_id=task_id, user_id=user["id"])
