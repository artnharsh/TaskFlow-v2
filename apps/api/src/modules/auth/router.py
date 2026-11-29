"""
Auth module — API routes.
"""

from typing import Any

from fastapi import APIRouter, Depends

from src.core.dependencies import get_current_user
from src.modules.auth import service
from src.modules.auth.schemas import (
    AuthResponse,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    TokenResponse,
    UserResponse,
)

router = APIRouter(prefix="/auth", tags=["Auth"])


@router.post("/register", response_model=AuthResponse, status_code=201)
async def register(body: RegisterRequest) -> AuthResponse:
    """Register a new user account."""
    return await service.register(name=body.name, email=body.email, password=body.password)


@router.post("/login", response_model=AuthResponse)
async def login(body: LoginRequest) -> AuthResponse:
    """Authenticate with email and password."""
    return await service.login(email=body.email, password=body.password)


@router.post("/refresh", response_model=TokenResponse)
async def refresh(body: RefreshRequest) -> TokenResponse:
    """Rotate the refresh token and get a new access token."""
    return await service.refresh(refresh_token=body.refresh_token)


@router.get("/me", response_model=UserResponse)
async def me(user: dict[str, Any] = Depends(get_current_user)) -> UserResponse:
    """Get the current authenticated user's profile."""
    return UserResponse(**user)


@router.post("/logout", status_code=204)
async def logout(body: RefreshRequest) -> None:
    """Revoke a refresh token (logout from this device)."""
    await service.logout(refresh_token=body.refresh_token)


@router.post("/logout-all", status_code=204)
async def logout_all(user: dict[str, Any] = Depends(get_current_user)) -> None:
    """Revoke all refresh tokens (logout from all devices)."""
    await service.logout_all(user_id=user["id"])
