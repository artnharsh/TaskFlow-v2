"""
TaskFlow v2 — FastAPI Application Entry Point

All routes are registered under /api/v1/.
Socket.IO is mounted at /socket.io via `socket_app`.
"""

from collections.abc import AsyncGenerator
from contextlib import asynccontextmanager

import socketio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.config.settings import settings
from src.core.database import connect_db, disconnect_db
from src.core.exceptions import register_exception_handlers
from src.modules.ai.router import router as ai_router
from src.modules.analytics.router import router as activity_router
from src.modules.auth.router import router as auth_router
from src.modules.boards.members import router as members_router
from src.modules.boards.router import router as boards_router
from src.modules.columns.router import router as columns_router
from src.modules.comments.router import router as comments_router
from src.modules.labels.router import router as labels_router
from src.modules.notifications.router import router as notifications_router
from src.modules.search.router import router as search_router
from src.modules.tasks.router import router as tasks_router
from src.modules.users.router import router as users_router
from src.sockets.server import sio


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncGenerator[None]:
    """Startup and shutdown events."""
    await connect_db()
    print("🚀 TaskFlow API starting up…")
    print("   📦 Database connected")
    print(f"   🌐 CORS origins: {settings.cors_origin_list}")
    yield
    await disconnect_db()
    print("👋 TaskFlow API shutting down…")


app = FastAPI(
    title="TaskFlow v2 API",
    description="AI-powered Kanban board for team-based project management",
    version="0.1.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# ── CORS ──
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Exception handlers ──
register_exception_handlers(app)

# ── API Routers ──
API_V1 = "/api/v1"

app.include_router(auth_router, prefix=API_V1)
app.include_router(users_router, prefix=API_V1)
app.include_router(boards_router, prefix=API_V1)
app.include_router(tasks_router, prefix=API_V1)
app.include_router(columns_router, prefix=API_V1)
app.include_router(labels_router, prefix=API_V1)
app.include_router(members_router, prefix=API_V1)
app.include_router(activity_router, prefix=API_V1)
app.include_router(comments_router, prefix=API_V1)
app.include_router(search_router, prefix=API_V1)
app.include_router(ai_router, prefix=API_V1)
app.include_router(notifications_router, prefix=API_V1)


# ── Health Check ──
@app.get("/api/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok", "service": "taskflow-api", "version": "0.1.0"}


# ── Socket.IO ASGI mount ──
socket_app = socketio.ASGIApp(sio, other_asgi_app=app)
