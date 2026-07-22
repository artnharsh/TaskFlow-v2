"""
TaskFlow v2 — FastAPI Application Entry Point
"""

from contextlib import asynccontextmanager
from collections.abc import AsyncGenerator

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None]:
    """Startup and shutdown events."""
    # --- Startup ---
    # TODO: Connect Prisma client
    # TODO: Connect Redis
    # TODO: Initialize Socket.IO
    print("🚀 TaskFlow API starting up...")
    yield
    # --- Shutdown ---
    # TODO: Disconnect Prisma client
    # TODO: Disconnect Redis
    print("👋 TaskFlow API shutting down...")


app = FastAPI(
    title="TaskFlow v2 API",
    description="AI-powered Kanban board for team-based project management",
    version="0.1.0",
    lifespan=lifespan,
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health_check() -> dict[str, str]:
    """Health check endpoint."""
    return {"status": "ok", "service": "taskflow-api", "version": "0.1.0"}
