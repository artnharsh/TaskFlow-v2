"""
TaskFlow v2 — Security Utilities
JWT creation/verification + password hashing.

Auth strategy: Access + Refresh token rotation with token family reuse detection.
- Access token: short-lived (15min), stateless, carried in Authorization header
- Refresh token: long-lived (30d), stored in DB, rotated on each use
- Token family: detects token reuse attacks — if a refresh token is used twice,
  the entire family is revoked (indicates a stolen token).
"""

from datetime import datetime, timedelta, timezone
from uuid import uuid4

from jose import JWTError, jwt
from passlib.context import CryptContext

from src.config.settings import settings

# ── Password hashing ──

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")


def hash_password(password: str) -> str:
    """Hash a plaintext password with bcrypt."""
    return pwd_context.hash(password)


def verify_password(plain: str, hashed: str) -> bool:
    """Verify a plaintext password against a bcrypt hash."""
    return pwd_context.verify(plain, hashed)


# ── JWT Tokens ──


def create_access_token(user_id: str, extra: dict | None = None) -> str:
    """Create a short-lived JWT access token."""
    now = datetime.now(timezone.utc)
    payload = {
        "sub": user_id,
        "type": "access",
        "iat": now,
        "exp": now + timedelta(minutes=settings.jwt_access_expiry_minutes),
        "jti": uuid4().hex,
    }
    if extra:
        payload.update(extra)
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def create_refresh_token(user_id: str, family: str | None = None) -> tuple[str, str, datetime]:
    """
    Create a long-lived refresh token.

    Returns:
        (encoded_token, family_id, expires_at)

    The family ID groups refresh tokens together — if a token from the same
    family is used twice, all tokens in that family should be revoked.
    """
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(days=settings.jwt_refresh_expiry_days)
    family = family or uuid4().hex

    payload = {
        "sub": user_id,
        "type": "refresh",
        "family": family,
        "iat": now,
        "exp": expires_at,
        "jti": uuid4().hex,
    }
    token = jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)
    return token, family, expires_at


def decode_token(token: str) -> dict:
    """
    Decode and validate a JWT token.

    Raises:
        JWTError: If the token is invalid, expired, or malformed.
    """
    return jwt.decode(token, settings.jwt_secret, algorithms=[settings.jwt_algorithm])


def decode_token_safe(token: str) -> dict | None:
    """Decode a JWT token, returning None on failure instead of raising."""
    try:
        return decode_token(token)
    except JWTError:
        return None
