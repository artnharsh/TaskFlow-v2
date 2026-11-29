"""
TaskFlow v2 — Security Utilities
JWT creation/verification + password hashing.

Auth strategy: Access + Refresh token rotation with token family reuse detection.
- Access token: short-lived (15min), stateless, carried in Authorization header
- Refresh token: long-lived (30d), stored in DB, rotated on each use
- Token family: detects token reuse attacks — if a refresh token is used twice,
  the entire family is revoked (indicates a stolen token).
"""

from datetime import UTC, datetime, timedelta
from typing import Any, cast
from uuid import uuid4

import bcrypt
from jose import JWTError, jwt

from src.config.settings import settings
from src.core.exceptions import BadRequest

MAX_BCRYPT_BYTES = 72


def hash_password(password: str) -> str:
    """Hash a plaintext password with bcrypt."""
    pw_bytes = password.encode("utf-8")
    if len(pw_bytes) > MAX_BCRYPT_BYTES:
        raise BadRequest("Password must be 72 bytes or fewer")
    return bcrypt.hashpw(pw_bytes, bcrypt.gensalt()).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a plaintext password against a bcrypt hash."""
    plain_bytes = plain.encode("utf-8")
    if len(plain_bytes) > MAX_BCRYPT_BYTES:
        return False
    try:
        return bcrypt.checkpw(plain_bytes, hashed.encode("utf-8"))
    except ValueError:
        return False


def create_access_token(user_id: str, extra: dict[str, Any] | None = None) -> str:
    """Create a short-lived JWT access token."""
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": user_id,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_access_expiry_minutes),
        "jti": uuid4().hex,
    }
    if extra:
        payload.update(extra)
    return cast(str, jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm))


def create_refresh_token(user_id: str, family: str | None = None) -> tuple[str, str, datetime]:
    """
    Create a long-lived refresh token.

    Returns:
        (encoded_token, family_id, expires_at)
    """
    now = datetime.now(UTC)
    expires_at = now + timedelta(days=settings.jwt_refresh_expiry_days)
    family = family or uuid4().hex

    payload: dict[str, Any] = {
        "sub": user_id,
        "type": "refresh",
        "family": family,
        "iat": now,
        "exp": expires_at,
        "jti": uuid4().hex,
    }
    token = cast(str, jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm))
    return token, family, expires_at


def decode_token(token: str) -> dict[str, Any]:
    """
    Decode and validate a JWT token.

    Raises:
        JWTError: If the token is invalid, expired, or malformed.
    """
    return cast(
        dict[str, Any],
        jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm]),
    )


def decode_token_safe(token: str) -> dict[str, Any] | None:
    """Decode a JWT token, returning None on failure instead of raising."""
    try:
        return decode_token(token)
    except JWTError:
        return None
