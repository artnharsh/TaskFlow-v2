"""
Shared pytest fixtures for TaskFlow v2 API integration tests.
Runs against the configured PostgreSQL database and cleans up test users/boards.
"""

from collections.abc import AsyncGenerator
from uuid import uuid4

import httpx
import pytest_asyncio

from src.core.database import connect_db, db, disconnect_db
from src.main import app


@pytest_asyncio.fixture(scope="session", autouse=True)
async def database_lifecycle() -> AsyncGenerator[None]:
    await connect_db()
    yield
    await disconnect_db()


@pytest_asyncio.fixture
async def client() -> AsyncGenerator[httpx.AsyncClient]:
    transport = httpx.ASGITransport(app=app)
    async with httpx.AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac


@pytest_asyncio.fixture
async def user_factory(client: httpx.AsyncClient):
    """Create isolated test users and clean up all created users/boards after the test."""
    created_user_ids: list[str] = []
    created_board_ids: list[str] = []

    async def _create_user(name: str = "Test User", password: str = "Password@123") -> dict:
        email = f"pytest-{uuid4().hex[:12]}@example.com"
        res = await client.post(
            "/api/v1/auth/register",
            json={"name": name, "email": email, "password": password},
        )
        assert res.status_code == 201, res.text
        data = res.json()
        created_user_ids.append(data["user"]["id"])
        return {
            "user": data["user"],
            "tokens": data["tokens"],
            "email": email,
            "password": password,
            "headers": {"Authorization": f"Bearer {data['tokens']['access_token']}"},
        }

    _create_user.track_board = lambda board_id: created_board_ids.append(board_id)  # type: ignore[attr-defined]
    yield _create_user

    # Clean up test boards and test users without disturbing seeded demo data
    for board_id in created_board_ids:
        await db.board.delete_many(where={"id": board_id})
    for uid in created_user_ids:
        await db.board.delete_many(where={"owner_id": uid})
        await db.user.delete_many(where={"id": uid})
