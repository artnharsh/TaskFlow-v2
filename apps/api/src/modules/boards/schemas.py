"""
Boards module — Pydantic schemas.
"""

from pydantic import BaseModel, Field

from src.modules.tasks.schemas import LabelSummary, TaskResponse


class BoardCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=200)
    description: str | None = None
    color: str | None = "#2f8159"


class BoardUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    color: str | None = None


class BoardListItem(BaseModel):
    id: str
    title: str
    description: str | None = None
    color: str | None = None
    owner_id: str
    is_owner: bool = False
    task_count: int = 0
    member_count: int = 0
    created_at: str
    updated_at: str


class MemberResponse(BaseModel):
    id: str
    name: str
    email: str
    avatar_url: str | None = None
    role: str = "editor"


class ColumnResponse(BaseModel):
    id: str
    title: str
    position: float
    board_id: str


class BoardDetailResponse(BaseModel):
    board: BoardListItem
    columns: list[ColumnResponse]
    tasks: list[TaskResponse]
    members: list[MemberResponse]
    labels: list[LabelSummary] = Field(default_factory=list)
    role: str = "editor"
