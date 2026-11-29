"""
AI module — Google Gemini integration for task generation and sprint summaries.
"""

import json
from datetime import UTC, datetime
from typing import Any, Literal

from fastapi import APIRouter, Depends
from google import genai
from google.genai import types
from prisma import Json, enums
from pydantic import BaseModel, Field

from src.config.settings import settings
from src.core.database import db
from src.core.dependencies import get_current_user, require_board_editor, require_board_member
from src.core.exceptions import AppException, NotFound

VALID_PRIORITIES = {"low", "medium", "high", "urgent"}


class AIGenerateRequest(BaseModel):
    goal: str = Field(..., min_length=1, max_length=2000)
    count: int = Field(6, ge=1, le=20)
    column_id: str | None = None


class AITaskSuggestion(BaseModel):
    title: str
    description: str
    priority: Literal["low", "medium", "high", "urgent"] = "medium"


class AIGenerateResponse(BaseModel):
    tasks: list[AITaskSuggestion]


class AISummaryResponse(BaseModel):
    headline: str
    completed: list[str]
    in_progress: list[str]
    risks: list[str]
    recommendations: list[str]


def _get_genai_client() -> genai.Client:
    api_key = settings.gemini_api_key.strip()
    if not api_key:
        raise AppException(
            "GEMINI_API_KEY is not configured on the server",
            status_code=503,
            code="SERVICE_UNAVAILABLE",
        )
    return genai.Client(api_key=api_key)


async def generate_tasks(board_id: str, goal: str, count: int) -> AIGenerateResponse:
    """Generate actionable Kanban tasks for a goal using Gemini."""
    board = await db.board.find_unique(
        where={"id": board_id},
        include={"tasks": {"where": {"deleted_at": None}, "take": 30}},
    )
    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    existing_titles = [t.title for t in (board.tasks or [])]
    prompt = (
        f"You are an engineering project planner for a Kanban board.\n"
        f"Board title: {board.title}\n"
        f"Board description: {board.description or 'N/A'}\n"
        f"Existing tasks (avoid duplicates): {json.dumps(existing_titles)}\n\n"
        f"User goal: {goal}\n\n"
        f"Generate exactly {count} concrete, actionable Kanban tasks to achieve this goal. "
        f"Each task must have a concise title, a 1-2 sentence description, and a priority "
        f"chosen strictly from: low, medium, high, urgent."
    )

    client = _get_genai_client()
    try:
        response = await client.aio.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AIGenerateResponse,
                temperature=0.4,
            ),
        )
    except Exception as exc:
        raise AppException(
            f"Gemini task generation failed: {exc}",
            status_code=503,
            code="SERVICE_UNAVAILABLE",
        ) from exc

    parsed = response.parsed
    if isinstance(parsed, AIGenerateResponse):
        tasks = parsed.tasks[:count]
    else:
        try:
            raw = json.loads(response.text or "{}")
            parsed_model = AIGenerateResponse.model_validate(raw)
            tasks = parsed_model.tasks[:count]
        except Exception as exc:
            raise AppException(
                "Gemini returned an invalid task generation payload",
                status_code=502,
                code="SERVICE_UNAVAILABLE",
            ) from exc

    normalized: list[AITaskSuggestion] = []
    for item in tasks:
        prio_raw = item.priority.lower() if item.priority else "medium"
        prio: Literal["low", "medium", "high", "urgent"] = (
            prio_raw  # type: ignore[assignment]
            if prio_raw in VALID_PRIORITIES
            else "medium"
        )
        normalized.append(
            AITaskSuggestion(
                title=item.title.strip(),
                description=item.description.strip(),
                priority=prio,
            )
        )

    return AIGenerateResponse(tasks=normalized)


async def get_sprint_summary(board_id: str) -> AISummaryResponse:
    """Analyze the current board state with Gemini and return a sprint summary."""
    board = await db.board.find_unique(
        where={"id": board_id},
        include={
            "columns": {"where": {"deleted_at": None}, "order_by": {"position": "asc"}},
            "tasks": {
                "where": {"deleted_at": None},
                "include": {"assignee": True},
                "order_by": {"position": "asc"},
            },
        },
    )
    if not board or board.deleted_at is not None:
        raise NotFound("Board")

    col_names = {c.id: c.title for c in (board.columns or [])}
    now = datetime.now(UTC)
    snapshot = []
    for t in board.tasks or []:
        overdue = bool(t.due_date and t.due_date < now)
        snapshot.append(
            {
                "title": t.title,
                "column": col_names.get(t.column_id, "Unknown"),
                "priority": t.priority.value if hasattr(t.priority, "value") else str(t.priority),
                "assignee": t.assignee.name if t.assignee else None,
                "overdue": overdue,
                "due_date": t.due_date.isoformat() if t.due_date else None,
            }
        )

    prompt = (
        f"You are an engineering delivery assistant summarizing a Kanban board.\n"
        f"Board: {board.title} ({board.description or 'No description'})\n"
        f"Columns: {json.dumps([c.title for c in (board.columns or [])])}\n"
        f"Tasks snapshot ({len(snapshot)} total): {json.dumps(snapshot)}\n\n"
        f"Provide a crisp sprint summary grounded ONLY in the tasks above: "
        f"a 1-sentence headline, completed items, in_progress items, risks/blockers "
        f"(e.g. overdue or unassigned urgent/high tasks), and actionable recommendations."
    )

    client = _get_genai_client()
    try:
        response = await client.aio.models.generate_content(
            model=settings.gemini_model,
            contents=prompt,
            config=types.GenerateContentConfig(
                response_mime_type="application/json",
                response_schema=AISummaryResponse,
                temperature=0.3,
            ),
        )
    except Exception as exc:
        raise AppException(
            f"Gemini sprint summary failed: {exc}",
            status_code=503,
            code="SERVICE_UNAVAILABLE",
        ) from exc

    parsed = response.parsed
    if isinstance(parsed, AISummaryResponse):
        result = parsed
    else:
        try:
            raw = json.loads(response.text or "{}")
            result = AISummaryResponse.model_validate(raw)
        except Exception as exc:
            raise AppException(
                "Gemini returned an invalid summary payload",
                status_code=502,
                code="SERVICE_UNAVAILABLE",
            ) from exc

    await db.aiinsight.create(
        data={
            "board_id": board_id,
            "insight_type": enums.InsightType.summary,
            "title": result.headline[:200],
            "description": "; ".join(result.risks[:3]) if result.risks else None,
            "metadata": Json(result.model_dump()),
        }
    )

    return result


router = APIRouter(tags=["AI"])


@router.post("/boards/{board_id}/ai/generate", response_model=AIGenerateResponse)
async def ai_generate(
    board_id: str,
    body: AIGenerateRequest,
    user: dict[str, Any] = Depends(get_current_user),
) -> AIGenerateResponse:
    """Generate AI task suggestions for a project goal."""
    await require_board_editor(board_id, user)
    return await generate_tasks(board_id=board_id, goal=body.goal, count=body.count)


@router.get("/boards/{board_id}/ai/summary", response_model=AISummaryResponse)
async def ai_summary(
    board_id: str,
    user: dict[str, Any] = Depends(get_current_user),
) -> AISummaryResponse:
    """Get an AI-generated sprint summary for the board."""
    await require_board_member(board_id, user)
    return await get_sprint_summary(board_id=board_id)
