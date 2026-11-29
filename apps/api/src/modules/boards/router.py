"""
Boards module — API routes.
"""

from typing import Any

from fastapi import APIRouter, Depends

from src.core.dependencies import get_current_user
from src.modules.boards import service
from src.modules.boards.schemas import BoardCreate, BoardDetailResponse, BoardListItem, BoardUpdate

router = APIRouter(prefix="/boards", tags=["Boards"])


@router.get("", response_model=list[BoardListItem])
async def list_boards(user: dict[str, Any] = Depends(get_current_user)) -> list[BoardListItem]:
    """List all boards the current user has access to."""
    return await service.list_boards(user_id=user["id"])


@router.post("", response_model=BoardDetailResponse, status_code=201)
async def create_board(
    body: BoardCreate, user: dict[str, Any] = Depends(get_current_user)
) -> BoardDetailResponse:
    """Create a new board with default columns."""
    return await service.create_board(
        title=body.title,
        user_id=user["id"],
        description=body.description,
        color=body.color,
    )


@router.get("/{board_id}", response_model=BoardDetailResponse)
async def get_board(
    board_id: str, user: dict[str, Any] = Depends(get_current_user)
) -> BoardDetailResponse:
    """Get full board detail with columns, tasks, and members."""
    return await service.get_board_detail(board_id=board_id, user_id=user["id"])


@router.patch("/{board_id}", response_model=BoardListItem)
async def update_board(
    board_id: str, body: BoardUpdate, user: dict[str, Any] = Depends(get_current_user)
) -> BoardListItem:
    """Update board title, description, or color."""
    return await service.update_board(
        board_id=board_id,
        user_id=user["id"],
        title=body.title,
        description=body.description,
        color=body.color,
    )


@router.delete("/{board_id}", status_code=204)
async def delete_board(board_id: str, user: dict[str, Any] = Depends(get_current_user)) -> None:
    """Soft-delete a board (owner only)."""
    await service.delete_board(board_id=board_id, user_id=user["id"])
