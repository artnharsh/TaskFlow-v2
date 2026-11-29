"""
TaskFlow v2 — Application Settings (Pydantic Settings)
Loads from environment variables / .env file.
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=(".env", "../../.env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # ── Database ──
    database_url: str = "postgresql://taskflow:taskflow_dev@localhost:5432/taskflow"

    # ── JWT Auth ──
    jwt_secret: str = "dev-secret-change-in-production-min-32-chars!!"
    jwt_access_expiry_minutes: int = 15
    jwt_refresh_expiry_days: int = 30
    jwt_algorithm: str = "HS256"

    # ── Redis ──
    redis_url: str = "redis://localhost:6379/0"

    # ── CORS ──
    cors_origins: str = "http://localhost:5173,http://localhost:3000"

    # ── AI ──
    gemini_api_key: str = ""
    gemini_model: str = "gemini-3-flash-preview"

    # ── Server ──
    api_port: int = 8000
    api_host: str = "0.0.0.0"

    @property
    def cors_origin_list(self) -> list[str]:
        return [o.strip() for o in self.cors_origins.split(",") if o.strip()]


settings = Settings()
