"""
Boards module — Business logic.
"""

from datetime import UTC, datetime

from prisma import types
from prisma.models import Board as BoardModel

from src.core.database import db
from src.core.dependencies import ADMIN_BOARD_ROLES, assert_board_access
from src.core.exceptions import Forbidden, NotFound
from src.modules.boards.schemas import (
    BoardDetailResponse,
    BoardListItem,
    ColumnResponse,
    MemberResponse,
)
from src.modules.tasks.schemas import LabelSummary
from src.modules.tasks.service import task_to_response

DEFAULT_COLUMNS = ["Todo", "In Progress", "Review", "Done"]


async def _board_list_item(b: BoardModel, user_id: str) -> BoardListItem:
    task_count = await db.task.count(where={"board_id": b.id, "deleted_at": None})
    member_count = await db.boardmember.count(where={"board_id": b.id})
    return BoardListItem(
        id=b.id,
        title=b.title,
        description=b.description,
        color=b.color,
        owner_id=b.owner_id,
        is_owner=b.owner_id == user_id,
        task_count=task_count,
        member_count=member_count,
        created_at=b.created_at.isoformat(),
        updated_at=b.updated_at.isoformat(),
    )


async def list_boards(user_id: str) -> list[BoardListItem]:
    """List all boards where the user is an owner or member."""
    owned = await db.board.find_many(
        where={"owner_id": user_id, "deleted_at": None},
        order={"updated_at": "desc"},
    )

    memberships = await db.boardmember.find_many(
        where={"user_id": user_id, "board": {"is": {"deleted_at": None, "owner_id": {"not": user_id}}}},
        include={"board": True},
    )

    items: list[BoardListItem] = []
    for b in owned:
        items.append(await _board_list_item(b, user_id))
    for m in memberships:
        if m.board:
            items.append(await _board_list_item(m.board, user_id))

    items.sort(key=lambda item: item.updated_at, reverse=True)
    return items


async def create_board(
    title: str,
    user_id: str,
    description: str | None = None,
    color: str | None = "#2f8159",
) -> BoardDetailResponse:
    """Create a board with default columns and add the creator as owner-member."""
    board = await db.board.create(
        data={
            "title": title,
            "description": description or "",
            "color": color or "#2f8159",
            "owner_id": user_id,
        }
    )

    columns = []
    for i, col_title in enumerate(DEFAULT_COLUMNS):
        col = await db.column.create(
            data={
                "board_id": board.id,
                "title": col_title,
                "position": float(i),
            }
        )
        columns.append(
            ColumnResponse(id=col.id, title=col.title, position=col.position, board_id=col.board_id)
        )

    owner_role = await db.role.find_first(where={"name": "owner"})
    if not owner_role:
        owner_role = await db.role.create(data={"name": "owner", "description": "Board owner"})

    await db.boardmember.create(
        data={"board_id": board.id, "user_id": user_id, "role_id": owner_role.id}
    )

    user = await db.user.find_unique(where={"id": user_id})
    member = (
        MemberResponse(
            id=user.id, name=user.name, email=user.email, avatar_url=user.avatar_url, role="owner"
        )
        if user
        else MemberResponse(id=user_id, name="Unknown", email="", role="owner")
    )

    return BoardDetailResponse(
        board=BoardListItem(
            id=board.id,
            title=board.title,
            description=board.description,
            color=board.color,
            owner_id=board.owner_id,
            is_owner=True,
            task_count=0,
            member_count=1,
            created_at=board.created_at.isoformat(),
            updated_at=board.updated_at.isoformat(),
        ),
        columns=columns,
        tasks=[],
        members=[member],
        labels=[],
        role="owner",
    )


async def get_board_detail(board_id: str, user_id: str) -> BoardDetailResponse:
    """Get full board detail with columns, tasks, members, and labels."""
    role_name = await assert_board_access(board_id, user_id)

    tasks_query: types.FindManyTaskArgsFromBoard = {
        "where": {"deleted_at": None},
        "include": {"assignee": True, "task_labels": {"include": {"label": True}}},
        "order_by": {"position": "asc"},
    }
    include: types.BoardInclude = {
        "columns": {"where": {"deleted_at": None}, "order_by": {"position": "asc"}},
        "tasks": tasks_query,
        "members": {"include": {"user": True, "role": True}},
        "labels": {"order_by": {"created_at": "asc"}},
    }
    board = await db.board.find_unique(where={"id": board_id}, include=include)

    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    columns = [
        ColumnResponse(id=c.id, title=c.title, position=c.position, board_id=c.board_id)
        for c in (board.columns or [])
    ]

    tasks = [task_to_response(t) for t in (board.tasks or [])]

    members = [
        MemberResponse(
            id=m.user.id,
            name=m.user.name,
            email=m.user.email,
            avatar_url=m.user.avatar_url,
            role=m.role.name if m.role else "editor",
        )
        for m in (board.members or [])
        if m.user
    ]

    labels = [
        LabelSummary(id=lbl.id, name=lbl.name, color=lbl.color)
        for lbl in (board.labels or [])
    ]

    return BoardDetailResponse(
        board=BoardListItem(
            id=board.id,
            title=board.title,
            description=board.description,
            color=board.color,
            owner_id=board.owner_id,
            is_owner=board.owner_id == user_id,
            task_count=len(tasks),
            member_count=len(members),
            created_at=board.created_at.isoformat(),
            updated_at=board.updated_at.isoformat(),
        ),
        columns=columns,
        tasks=tasks,
        members=members,
        labels=labels,
        role=role_name,
    )


async def update_board(
    board_id: str,
    user_id: str,
    title: str | None = None,
    description: str | None = None,
    color: str | None = None,
) -> BoardListItem:
    """Update board fields. Owner or admin can update."""
    await assert_board_access(board_id, user_id, ADMIN_BOARD_ROLES)

    data: types.BoardUpdateInput = {}
    if title is not None:
        data["title"] = title
    if description is not None:
        data["description"] = description
    if color is not None:
        data["color"] = color

    board = (
        await db.board.update(where={"id": board_id}, data=data)
        if data
        else await db.board.find_unique(where={"id": board_id})
    )
    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    return await _board_list_item(board, user_id)


async def delete_board(board_id: str, user_id: str) -> None:
    """Soft-delete a board. Only the owner can delete."""
    board = await db.board.find_unique(where={"id": board_id})
    if not board or board.deleted_at is not None:
        raise NotFound("Board")
    if board.owner_id != user_id:
        raise Forbidden("Only the board owner can delete this board")

    await db.board.update(where={"id": board_id}, data={"deleted_at": datetime.now(UTC)})
