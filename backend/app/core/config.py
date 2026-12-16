from pathlib import Path
from typing import List
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR.parent / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "CONSULTANT AI — Mirzaobod District"
    APP_ENV: str = "development"
    DEBUG: bool = True
    PUBLIC_BASE_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    JWT_SECRET_KEY: str = "CHANGE_ME_LOCAL_DEV_ONLY_USE_STRONG_RANDOM_SECRET_KEY"
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 480

    BOOTSTRAP_ADMIN_EMAIL: str = "admin@mirzaobod-invest.uz"
    BOOTSTRAP_ADMIN_PASSWORD: str = "ChangeMeAdmin!2026"
    BOOTSTRAP_EMPLOYEE_EMAIL: str = "employee@mirzaobod-invest.uz"
    BOOTSTRAP_EMPLOYEE_PASSWORD: str = "ChangeMeEmployee!2026"

    DATABASE_URL: str = f"sqlite:///{(BASE_DIR / 'consultant_ai_mirzaobod.db').as_posix()}"

    UPLOAD_DIR: str = str(BASE_DIR / "uploads")
    MAX_UPLOAD_SIZE_MB: int = 10

    AI_PROVIDER: str = "none"
    AI_MODEL: str = ""
    AI_API_KEY: str = ""
    AI_BASE_URL: str = ""
    AI_TIMEOUT_SECONDS: int = 30

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.BACKEND_CORS_ORIGINS.split(",") if o.strip()]

    @property
    def upload_path(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        p.mkdir(parents=True, exist_ok=True)
        return p


settings = Settings()
