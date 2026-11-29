"""
Integration tests for Health, AI endpoints (mocked Gemini client & error paths), and Socket.IO auth.
"""

from types import SimpleNamespace
from unittest.mock import AsyncMock, MagicMock

import httpx

from src.config.settings import settings
from src.main import socket_app
from src.modules.ai import router as ai_router
from src.modules.ai.router import AIGenerateResponse, AISummaryResponse, AITaskSuggestion
from src.sockets.server import board_join, sio


async def test_health_endpoint(client: httpx.AsyncClient) -> None:
    res = await client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"

    # Also verify ASGI wrapper (socket_app) forwards FastAPI HTTP routes cleanly
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=socket_app), base_url="http://testserver"
    ) as wrapped:
        wrapped_res = await wrapped.get("/api/health")
        assert wrapped_res.status_code == 200
        assert wrapped_res.json()["status"] == "ok"


async def test_ai_endpoints_with_mocked_gemini_and_missing_key(
    client: httpx.AsyncClient, user_factory, monkeypatch
) -> None:
    owner = await user_factory(name="AI Tester")
    b_res = await client.post(
        "/api/v1/boards",
        headers=owner["headers"],
        json={"title": "AI Test Board"},
    )
    assert b_res.status_code == 201
    board_id = b_res.json()["board"]["id"]
    col_id = b_res.json()["columns"][0]["id"]
    user_factory.track_board(board_id)

    # 1. Missing GEMINI_API_KEY fails explicitly with 503 (never silent fake data)
    monkeypatch.setattr(settings, "gemini_api_key", "")
    no_key = await client.post(
        f"/api/v1/boards/{board_id}/ai/generate",
        headers=owner["headers"],
        json={"goal": "Build OAuth", "count": 2, "column_id": col_id},
    )
    assert no_key.status_code == 503
    assert no_key.json()["error"]["code"] == "SERVICE_UNAVAILABLE"

    # 2. Mocked Gemini structured output works end-to-end
    fake_gen_resp = SimpleNamespace(
        parsed=AIGenerateResponse(
            tasks=[
                AITaskSuggestion(
                    title="Configure OAuth client",
                    description="Register app credentials and redirect URI.",
                    priority="high",
                ),
                AITaskSuggestion(
                    title="Handle callback tokens",
                    description="Exchange auth code for tokens securely.",
                    priority="medium",
                ),
            ]
        ),
        text=None,
    )
    fake_summary_resp = SimpleNamespace(
        parsed=AISummaryResponse(
            headline="Good progress across board columns.",
            completed=["Setup repo"],
            in_progress=["OAuth integration"],
            risks=["Missing E2E tests"],
            recommendations=["Add Playwright smoke check"],
        ),
        text=None,
    )

    mock_generate = AsyncMock(side_effect=[fake_gen_resp, fake_summary_resp])
    fake_client = MagicMock()
    fake_client.aio.models.generate_content = mock_generate
    monkeypatch.setattr(settings, "gemini_api_key", "test-key")
    monkeypatch.setattr(ai_router, "_get_genai_client", lambda: fake_client)

    gen_res = await client.post(
        f"/api/v1/boards/{board_id}/ai/generate",
        headers=owner["headers"],
        json={"goal": "Build OAuth", "count": 2, "column_id": col_id},
    )
    assert gen_res.status_code == 200
    assert len(gen_res.json()["tasks"]) == 2
    assert gen_res.json()["tasks"][0]["title"] == "Configure OAuth client"

    sum_res = await client.get(f"/api/v1/boards/{board_id}/ai/summary", headers=owner["headers"])
    assert sum_res.status_code == 200
    assert sum_res.json()["headline"] == "Good progress across board columns."


async def test_socket_board_join_enforces_membership(
    client: httpx.AsyncClient, user_factory, monkeypatch
) -> None:
    owner = await user_factory(name="Socket Owner")
    outsider = await user_factory(name="Socket Outsider")

    b_res = await client.post(
        "/api/v1/boards",
        headers=owner["headers"],
        json={"title": "Realtime Board"},
    )
    board_id = b_res.json()["board"]["id"]
    user_factory.track_board(board_id)

    entered_rooms: list[tuple[str, str]] = []

    async def fake_enter_room(sid: str, room: str) -> None:
        entered_rooms.append((sid, room))

    monkeypatch.setattr(sio, "enter_room", fake_enter_room)

    # Outsider denied
    monkeypatch.setattr(sio, "get_session", AsyncMock(return_value={"user_id": outsider["user"]["id"]}))
    denied = await board_join("sid-1", board_id)
    assert denied["ok"] is False
    assert entered_rooms == []

    # Owner allowed (string payload)
    monkeypatch.setattr(sio, "get_session", AsyncMock(return_value={"user_id": owner["user"]["id"]}))
    allowed = await board_join("sid-2", board_id)
    assert allowed == {"ok": True, "board_id": board_id}
    assert entered_rooms == [("sid-2", f"board:{board_id}")]
