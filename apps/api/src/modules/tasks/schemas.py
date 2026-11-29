"""
Tasks module — Pydantic schemas.
"""

from typing import Literal

from pydantic import BaseModel, Field

TaskPriorityLiteral = Literal["low", "medium", "high", "urgent"]
TaskSourceLiteral = Literal["manual", "ai_generated", "ai_breakdown", "recurring"]


class LabelSummary(BaseModel):
    id: str
    name: str
    color: str


class TaskCreate(BaseModel):
    title: str = Field(..., min_length=1, max_length=500)
    description: str | None = None
    priority: TaskPriorityLiteral = "medium"
    column_id: str
    assignee_id: str | None = None
    due_date: str | None = None
    label_ids: list[str] | None = None
    source: TaskSourceLiteral = "manual"


class TaskUpdate(BaseModel):
    title: str | None = Field(None, min_length=1, max_length=500)
    description: str | None = None
    priority: TaskPriorityLiteral | None = None
    column_id: str | None = None
    assignee_id: str | None = None
    due_date: str | None = None


class TaskMove(BaseModel):
    column_id: str
    position: float = Field(..., ge=0)


class TaskResponse(BaseModel):
    id: str
    board_id: str
    column_id: str
    title: str
    description: str | None = None
    priority: str = "medium"
    due_date: str | None = None
    assignee_id: str | None = None
    assignee_name: str | None = None
    assignee_email: str | None = None
    assignee_avatar: str | None = None
    labels: list[LabelSummary] = Field(default_factory=list)
    position: float
    source: str = "manual"
    created_by: str
    created_at: str
    updated_at: str
