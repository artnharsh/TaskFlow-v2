"""
Socket.IO Server — Realtime board collaboration.

Events:
  Client -> Server:
    - board:join   board_id | { board_id }  -> join a board room
    - board:leave  board_id | { board_id }  -> leave a board room

  Server -> Client (broadcast to board room):
    - task:created     { ...task }
    - task:updated     { ...task }
    - task:moved       { id, column_id, position, board_id }
    - task:deleted     { id, board_id }
    - column:created   { ...column }
    - column:updated   { ...column }
    - column:deleted   { id, board_id }
    - column:reordered { board_id, columns }
    - member:joined    { board_id, user }
    - member:left      { board_id, user_id }
    - activity:new     { ...activity }
"""

from typing import Any

import socketio

from src.config.settings import settings
from src.core.dependencies import assert_board_access
from src.core.exceptions import AppException
from src.core.security import decode_token_safe

# Create async Socket.IO server
sio = socketio.AsyncServer(
    async_mode="asgi",
    cors_allowed_origins=settings.cors_origin_list,
    logger=False,
    engineio_logger=False,
)


def _extract_board_id(data: str | dict[str, Any] | None) -> str:
    if isinstance(data, str):
        return data.strip()
    if isinstance(data, dict):
        val = data.get("board_id") or data.get("boardId") or ""
        return str(val).strip()
    return ""


@sio.event  # type: ignore[untyped-decorator]
async def connect(
    sid: str, environ: dict[str, Any], auth: dict[str, Any] | None = None
) -> bool:
    """Authenticate the socket connection via JWT."""
    token = None

    # Try auth dict first (Socket.IO v4 style)
    if auth and isinstance(auth, dict):
        token = auth.get("token")

    # Fallback: query string
    if not token:
        query = str(environ.get("QUERY_STRING", ""))
        for param in query.split("&"):
            if param.startswith("token="):
                token = param.split("=", 1)[1]
                break

    if not token:
        return False

    payload = decode_token_safe(str(token))
    if not payload or payload.get("type") != "access" or not payload.get("sub"):
        return False

    await sio.save_session(sid, {"user_id": payload["sub"]})
    return True


@sio.event  # type: ignore[untyped-decorator]
async def disconnect(sid: str) -> None:
    return None


@sio.on("board:join")  # type: ignore[untyped-decorator]
async def board_join(sid: str, data: str | dict[str, Any] | None) -> dict[str, Any]:
    """Join a board room after verifying board membership."""
    board_id = _extract_board_id(data)
    if not board_id:
        return {"ok": False, "error": "board_id is required"}

    session = await sio.get_session(sid)
    user_id = str(session.get("user_id", "")) if isinstance(session, dict) else ""
    if not user_id:
        return {"ok": False, "error": "unauthorized"}

    try:
        await assert_board_access(board_id, user_id)
    except AppException as exc:
        return {"ok": False, "error": exc.message}

    await sio.enter_room(sid, f"board:{board_id}")
    return {"ok": True, "board_id": board_id}


@sio.on("board:leave")  # type: ignore[untyped-decorator]
async def board_leave(sid: str, data: str | dict[str, Any] | None) -> None:
    """Leave a board room."""
    board_id = _extract_board_id(data)
    if board_id:
        await sio.leave_room(sid, f"board:{board_id}")


# ── Broadcast helpers (called from service layer) ──


async def emit_to_board(board_id: str, event: str, data: dict[str, Any]) -> None:
    """Broadcast an event to all clients in a board room."""
    await sio.emit(event, data, room=f"board:{board_id}")
