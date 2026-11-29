"""
TaskFlow v2 — Prisma Database Client
Async singleton with FastAPI lifecycle integration.
"""

import os

from prisma import Prisma

from src.config.settings import settings

os.environ.setdefault("DATABASE_URL", settings.database_url)

db = Prisma(use_dotenv=False, datasource={"url": settings.database_url})


async def connect_db() -> None:
    """Connect to PostgreSQL via Prisma."""
    os.environ.setdefault("DATABASE_URL", settings.database_url)
    if not db.is_connected():
        await db.connect()


async def disconnect_db() -> None:
    """Disconnect from PostgreSQL."""
    if db.is_connected():
        await db.disconnect()
