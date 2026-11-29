"""
Tasks module — Business logic.
"""

from datetime import UTC, datetime
from typing import Any

from prisma import Json, enums, types
from prisma.models import Task as TaskModel

from src.core.database import db
from src.core.dependencies import EDITOR_BOARD_ROLES, assert_board_access
from src.core.exceptions import BadRequest, NotFound
from src.modules.tasks.schemas import LabelSummary, TaskResponse
from src.sockets.server import emit_to_board

TASK_INCLUDE: types.TaskInclude = {
    "assignee": True,
    "task_labels": {"include": {"label": True}},
}


def task_to_response(t: TaskModel) -> TaskResponse:
    """Serialize a Prisma Task record (with optional assignee & labels) into TaskResponse."""
    assignee = t.assignee
    task_labels = t.task_labels or []
    labels = [
        LabelSummary(id=tl.label.id, name=tl.label.name, color=tl.label.color)
        for tl in task_labels
        if tl.label is not None
    ]
    return TaskResponse(
        id=t.id,
        board_id=t.board_id,
        column_id=t.column_id,
        title=t.title,
        description=t.description,
        priority=t.priority.value if hasattr(t.priority, "value") else str(t.priority),
        due_date=t.due_date.isoformat() if t.due_date else None,
        assignee_id=t.assignee_id,
        assignee_name=assignee.name if assignee else None,
        assignee_email=assignee.email if assignee else None,
        assignee_avatar=assignee.avatar_url if assignee else None,
        labels=labels,
        position=t.position,
        source=t.source.value if hasattr(t.source, "value") else str(t.source),
        created_by=t.created_by,
        created_at=t.created_at.isoformat(),
        updated_at=t.updated_at.isoformat(),
    )


def _parse_due_date(value: str) -> datetime:
    try:
        return datetime.fromisoformat(value)
    except ValueError as exc:
        raise BadRequest("Invalid ISO due_date format") from exc


async def _validate_column_for_board(column_id: str, board_id: str) -> None:
    col = await db.column.find_unique(where={"id": column_id})
    if not col or col.deleted_at is not None or col.board_id != board_id:
        raise NotFound("Column")


async def _validate_assignee_for_board(assignee_id: str, board_id: str) -> None:
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")
    if board.owner_id == assignee_id:
        return
    membership = await db.boardmember.find_unique(
        where={"board_id_user_id": {"board_id": board_id, "user_id": assignee_id}}
    )
    if not membership:
        raise BadRequest("Assignee must be a member of this board")


async def list_tasks(
    board_id: str,
    column_id: str | None = None,
    priority: str | None = None,
    assignee_id: str | None = None,
) -> list[TaskResponse]:
    """List tasks for a board with optional filters."""
    where: types.TaskWhereInput = {"board_id": board_id, "deleted_at": None}
    if column_id:
        where["column_id"] = column_id
    if priority:
        where["priority"] = enums.TaskPriority(priority)
    if assignee_id:
        where["assignee_id"] = assignee_id

    tasks = await db.task.find_many(
        where=where,
        include=TASK_INCLUDE,
        order={"position": "asc"},
    )
    return [task_to_response(t) for t in tasks]


async def create_task(
    board_id: str,
    column_id: str,
    title: str,
    created_by: str,
    description: str | None = None,
    priority: str = "medium",
    assignee_id: str | None = None,
    due_date: str | None = None,
    label_ids: list[str] | None = None,
    source: str = "manual",
) -> TaskResponse:
    """Create a task at the bottom of the specified column."""
    await _validate_column_for_board(column_id, board_id)
    if assignee_id:
        await _validate_assignee_for_board(assignee_id, board_id)

    last_task = await db.task.find_first(
        where={"column_id": column_id, "deleted_at": None},
        order={"position": "desc"},
    )
    position = (last_task.position + 1.0) if last_task else 0.0

    data: types.TaskCreateInput = {
        "board_id": board_id,
        "column_id": column_id,
        "title": title,
        "description": description or "",
        "priority": enums.TaskPriority(priority),
        "position": position,
        "source": enums.TaskSource(source),
        "created_by": created_by,
    }
    if assignee_id:
        data["assignee_id"] = assignee_id
    if due_date:
        data["due_date"] = _parse_due_date(due_date)

    task = await db.task.create(data=data)

    if label_ids:
        board_labels = await db.label.find_many(
            where={"board_id": board_id, "id": {"in": label_ids}}
        )
        for lbl in board_labels:
            await db.tasklabel.create(data={"task_id": task.id, "label_id": lbl.id})

    full_task = await db.task.find_unique(where={"id": task.id}, include=TASK_INCLUDE)

    await db.activity.create(
        data={
            "board_id": board_id,
            "user_id": created_by,
            "action": "task.created",
            "message": f'Created task "{title}"',
            "metadata": Json({"task_id": task.id}),
        }
    )

    resp = task_to_response(full_task or task)
    await emit_to_board(board_id, "task:created", resp.model_dump())
    return resp


async def update_task(task_id: str, user_id: str, updates: dict[str, Any]) -> TaskResponse:
    """Update task fields (supports explicit null to clear assignee or due_date)."""
    existing = await db.task.find_unique(where={"id": task_id}, include=TASK_INCLUDE)
    if not existing or existing.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(existing.board_id, user_id, EDITOR_BOARD_ROLES)

    data: types.TaskUpdateInput = {}
    changed_fields: list[str] = []

    if "title" in updates and updates["title"] is not None:
        data["title"] = str(updates["title"])
        changed_fields.append("title")
    if "description" in updates:
        data["description"] = updates["description"] or ""
        changed_fields.append("description")
    if "priority" in updates and updates["priority"] is not None:
        data["priority"] = enums.TaskPriority(str(updates["priority"]))
        changed_fields.append("priority")
    if "column_id" in updates and updates["column_id"] is not None:
        new_col_id = str(updates["column_id"])
        await _validate_column_for_board(new_col_id, existing.board_id)
        data["column"] = {"connect": {"id": new_col_id}}
        changed_fields.append("column_id")
    if "assignee_id" in updates:
        assignee_id = updates["assignee_id"] or None
        if assignee_id:
            await _validate_assignee_for_board(str(assignee_id), existing.board_id)
            data["assignee"] = {"connect": {"id": str(assignee_id)}}
        elif existing.assignee_id is not None:
            data["assignee"] = {"disconnect": True}
        changed_fields.append("assignee_id")
    if "due_date" in updates:
        due_date = updates["due_date"]
        data["due_date"] = _parse_due_date(str(due_date)) if due_date else None
        changed_fields.append("due_date")

    task: TaskModel = existing
    if data:
        updated = await db.task.update(where={"id": task_id}, data=data, include=TASK_INCLUDE)
        if updated is None:
            raise NotFound("Task")
        task = updated
        await db.activity.create(
            data={
                "board_id": task.board_id,
                "user_id": user_id,
                "action": "task.updated",
                "message": f'Updated task "{task.title}" ({", ".join(changed_fields)})',
                "metadata": Json({"task_id": task.id, "changed_fields": changed_fields}),
            }
        )

    resp = task_to_response(task)
    await emit_to_board(task.board_id, "task:updated", resp.model_dump())
    return resp


async def move_task(task_id: str, column_id: str, position: float, user_id: str) -> TaskResponse:
    """Move a task to a different column and/or position (drag-drop)."""
    existing = await db.task.find_unique(where={"id": task_id})
    if not existing or existing.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(existing.board_id, user_id, EDITOR_BOARD_ROLES)
    await _validate_column_for_board(column_id, existing.board_id)

    old_column_id = existing.column_id

    moved = await db.task.update(
        where={"id": task_id},
        data={"column": {"connect": {"id": column_id}}, "position": position},
        include=TASK_INCLUDE,
    )
    if moved is None:
        raise NotFound("Task")

    if old_column_id != column_id:
        await db.tasktransition.create(
            data={
                "task_id": task_id,
                "board_id": moved.board_id,
                "from_column_id": old_column_id,
                "to_column_id": column_id,
                "moved_by": user_id,
            }
        )
        await db.activity.create(
            data={
                "board_id": moved.board_id,
                "user_id": user_id,
                "action": "task.moved",
                "message": f'Moved task "{moved.title}" to a different column',
                "metadata": Json(
                    {
                        "task_id": moved.id,
                        "from_column": old_column_id,
                        "to_column": column_id,
                    }
                ),
            }
        )

    await emit_to_board(
        moved.board_id,
        "task:moved",
        {
            "id": moved.id,
            "board_id": moved.board_id,
            "column_id": column_id,
            "position": position,
        },
    )
    return task_to_response(moved)


async def delete_task(task_id: str, user_id: str) -> None:
    """Soft-delete a task."""
    task = await db.task.find_unique(where={"id": task_id})
    if not task or task.deleted_at is not None:
        raise NotFound("Task")

    await assert_board_access(task.board_id, user_id, EDITOR_BOARD_ROLES)

    await db.task.update(
        where={"id": task_id},
        data={"deleted_at": datetime.now(UTC)},
    )

    await db.activity.create(
        data={
            "board_id": task.board_id,
            "user_id": user_id,
            "action": "task.deleted",
            "message": f'Deleted task "{task.title}"',
            "metadata": Json({"task_id": task.id}),
        }
    )

    await emit_to_board(
        task.board_id,
        "task:deleted",
        {"id": task.id, "board_id": task.board_id},
    )
