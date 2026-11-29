"""
TaskFlow v2 — Custom Exceptions + FastAPI Error Handlers
Consistent JSON error responses across the API.
"""

from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse

# ── Exception Classes ──


class AppException(Exception):  # noqa: N818
    """Base application exception."""

    def __init__(self, message: str, status_code: int = 400, code: str = "BAD_REQUEST"):
        self.message = message
        self.status_code = status_code
        self.code = code
        super().__init__(message)


class NotFound(AppException):
    def __init__(self, resource: str = "Resource", detail: str | None = None):
        super().__init__(
            message=detail or f"{resource} not found",
            status_code=404,
            code="NOT_FOUND",
        )


class Forbidden(AppException):
    def __init__(self, detail: str = "You don't have permission to perform this action"):
        super().__init__(message=detail, status_code=403, code="FORBIDDEN")


class Conflict(AppException):
    def __init__(self, detail: str = "Resource already exists"):
        super().__init__(message=detail, status_code=409, code="CONFLICT")


class BadRequest(AppException):
    def __init__(self, detail: str = "Invalid request"):
        super().__init__(message=detail, status_code=400, code="BAD_REQUEST")


class Unauthorized(AppException):
    def __init__(self, detail: str = "Invalid or expired credentials"):
        super().__init__(message=detail, status_code=401, code="UNAUTHORIZED")


# ── Error Handlers ──


def register_exception_handlers(app: FastAPI) -> None:
    """Register global exception handlers on the FastAPI app."""

    @app.exception_handler(AppException)
    async def app_exception_handler(_request: Request, exc: AppException) -> JSONResponse:
        return JSONResponse(
            status_code=exc.status_code,
            content={"error": {"code": exc.code, "message": exc.message}},
        )

    @app.exception_handler(404)
    async def not_found_handler(_request: Request, _exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=404,
            content={"error": {"code": "NOT_FOUND", "message": "Endpoint not found"}},
        )

    @app.exception_handler(500)
    async def internal_error_handler(_request: Request, _exc: Exception) -> JSONResponse:
        return JSONResponse(
            status_code=500,
            content={"error": {"code": "INTERNAL_ERROR", "message": "An unexpected error occurred"}},
        )
