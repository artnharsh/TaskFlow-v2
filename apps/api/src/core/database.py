"""
TaskFlow v2 — Prisma Database Client
Async singleton with FastAPI lifecycle integration.
"""

from prisma import Prisma

db = Prisma()


async def connect_db() -> None:
    """Connect to PostgreSQL via Prisma."""
    if not db.is_connected():
        await db.connect()


async def disconnect_db() -> None:
    """Disconnect from PostgreSQL."""
    if db.is_connected():
        await db.disconnect()
