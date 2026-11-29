"""
Auth module — Business logic.

Implements JWT access + refresh token rotation with token family reuse detection.
- On login/register: issue access + refresh tokens, store refresh in DB.
- On refresh: verify the old refresh token, revoke it, issue a new pair.
  If the old token was already revoked (reuse attack), revoke the ENTIRE family.
"""

import contextlib
from datetime import UTC, datetime
from hashlib import sha256

from prisma import errors as prisma_errors
from prisma.models import User as UserModel

from src.core.database import db
from src.core.exceptions import Conflict, Unauthorized
from src.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token_safe,
    hash_password,
    verify_password,
)
from src.modules.auth.schemas import AuthResponse, TokenResponse, UserResponse


def _hash_token(token: str) -> str:
    """SHA-256 hash of a token for safe DB storage."""
    return sha256(token.encode()).hexdigest()


def _user_response(user: UserModel) -> UserResponse:
    return UserResponse(
        id=user.id,
        name=user.name,
        email=user.email,
        avatar_url=user.avatar_url,
        is_email_verified=user.is_email_verified,
        created_at=user.created_at.isoformat(),
    )


async def _issue_tokens(user_id: str, family: str | None = None) -> TokenResponse:
    """Create an access + refresh token pair and persist the refresh token."""
    access = create_access_token(user_id)
    refresh, family_id, expires_at = create_refresh_token(user_id, family)

    await db.refreshtoken.create(
        data={
            "user_id": user_id,
            "token_hash": _hash_token(refresh),
            "family": family_id,
            "expires_at": expires_at,
        }
    )

    return TokenResponse(access_token=access, refresh_token=refresh)


async def register(name: str, email: str, password: str) -> AuthResponse:
    """Register a new user and return tokens."""
    existing = await db.user.find_unique(where={"email": email})
    if existing:
        raise Conflict("A user with this email already exists")

    user = await db.user.create(
        data={
            "name": name,
            "email": email,
            "password_hash": hash_password(password),
        }
    )

    tokens = await _issue_tokens(user.id)
    return AuthResponse(user=_user_response(user), tokens=tokens)


async def login(email: str, password: str) -> AuthResponse:
    """Authenticate and return tokens."""
    user = await db.user.find_unique(where={"email": email})
    if not user or not verify_password(password, user.password_hash):
        raise Unauthorized("Invalid email or password")

    tokens = await _issue_tokens(user.id)
    return AuthResponse(user=_user_response(user), tokens=tokens)


async def refresh(refresh_token: str) -> TokenResponse:
    """
    Rotate the refresh token.

    1. Decode the JWT to get the token family.
    2. Look up the token hash in the DB.
    3. If already revoked → reuse attack → revoke entire family.
    4. Otherwise, revoke this token and issue a new pair in the same family.
    """
    payload = decode_token_safe(refresh_token)
    if not payload or payload.get("type") != "refresh":
        raise Unauthorized("Invalid or expired refresh token")

    token_hash = _hash_token(refresh_token)
    family = payload.get("family", "")
    user_id = payload.get("sub", "")
    if not family or not user_id:
        raise Unauthorized("Invalid refresh token")

    stored = await db.refreshtoken.find_unique(where={"token_hash": token_hash})

    if not stored:
        raise Unauthorized("Refresh token not found")

    if stored.expires_at < datetime.now(UTC):
        raise Unauthorized("Refresh token expired")

    if stored.is_revoked:
        # Reuse detected! Revoke the entire family.
        await db.refreshtoken.update_many(
            where={"family": family},
            data={"is_revoked": True},
        )
        raise Unauthorized("Token reuse detected — all sessions revoked. Please login again.")

    # Revoke the current token
    await db.refreshtoken.update(
        where={"id": stored.id},
        data={"is_revoked": True},
    )

    # Issue a new pair in the same family
    return await _issue_tokens(user_id, family=family)


async def logout(refresh_token: str) -> None:
    """Revoke a specific refresh token."""
    token_hash = _hash_token(refresh_token)
    with contextlib.suppress(prisma_errors.RecordNotFoundError):
        await db.refreshtoken.update(
            where={"token_hash": token_hash},
            data={"is_revoked": True},
        )


async def logout_all(user_id: str) -> None:
    """Revoke all refresh tokens for a user (logout from all devices)."""
    await db.refreshtoken.update_many(
        where={"user_id": user_id},
        data={"is_revoked": True},
    )
