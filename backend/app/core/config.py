from pathlib import Path
from typing import List
from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


BASE_DIR = Path(__file__).resolve().parent.parent.parent
DEFAULT_DEV_JWT_SECRET = "CHANGE_ME_LOCAL_DEV_ONLY_USE_STRONG_RANDOM_SECRET_KEY"
DEFAULT_DEV_BOOTSTRAP_PASSWORDS = {
    "ChangeMeAdmin!2026",
    "ChangeMeEmployee!2026",
}


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=str(BASE_DIR.parent / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "CONSULTANT AI — Mirzaobod District"
    APP_ENV: str = "development"
    DEBUG: bool = True
    RENDER_EXTERNAL_URL: str = ""
    PUBLIC_BASE_URL: str = "http://localhost:5173"
    BACKEND_CORS_ORIGINS: str = "http://localhost:5173,http://127.0.0.1:5173"

    JWT_SECRET_KEY: str = DEFAULT_DEV_JWT_SECRET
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

    @model_validator(mode="after")
    def _apply_production_url_defaults(self) -> "Settings":
        if self.is_production and self.RENDER_EXTERNAL_URL.strip():
            external = self.RENDER_EXTERNAL_URL.strip().rstrip("/")
            if "localhost" in self.PUBLIC_BASE_URL or "127.0.0.1" in self.PUBLIC_BASE_URL:
                self.PUBLIC_BASE_URL = external
            if self.BACKEND_CORS_ORIGINS == "http://localhost:5173,http://127.0.0.1:5173":
                self.BACKEND_CORS_ORIGINS = external
        return self

    @property
    def is_production(self) -> bool:
        return self.APP_ENV.strip().lower() == "production"

    @property
    def cors_origins_list(self) -> List[str]:
        origins = [o.strip().rstrip("/") for o in self.BACKEND_CORS_ORIGINS.split(",") if o.strip()]
        if self.is_production:
            non_local = [o for o in origins if "localhost" not in o and "127.0.0.1" not in o]
            if non_local:
                return non_local
        return origins

    @property
    def upload_path(self) -> Path:
        p = Path(self.UPLOAD_DIR)
        p.mkdir(parents=True, exist_ok=True)
        return p

    def validate_production_security(self) -> None:
        if not self.is_production:
            return

        errors: List[str] = []
        jwt_secret = self.JWT_SECRET_KEY.strip()
        if (
            not jwt_secret
            or jwt_secret == DEFAULT_DEV_JWT_SECRET
            or "CHANGE_ME" in jwt_secret.upper()
            or len(jwt_secret) < 32
        ):
            errors.append(
                "JWT_SECRET_KEY must be set to a strong random secret (>= 32 characters) in production."
            )

        for env_name, pwd in (
            ("BOOTSTRAP_ADMIN_PASSWORD", self.BOOTSTRAP_ADMIN_PASSWORD),
            ("BOOTSTRAP_EMPLOYEE_PASSWORD", self.BOOTSTRAP_EMPLOYEE_PASSWORD),
        ):
            cleaned = pwd.strip()
            if not cleaned or cleaned in DEFAULT_DEV_BOOTSTRAP_PASSWORDS or len(cleaned) < 12:
                errors.append(
                    f"{env_name} must not use the default development password and must be >= 12 characters in production."
                )

        pub_url = self.PUBLIC_BASE_URL.strip().lower()
        if not pub_url.startswith("https://") or "localhost" in pub_url or "127.0.0.1" in pub_url:
            errors.append("PUBLIC_BASE_URL must point to the production HTTPS origin (not localhost).")

        if not self.cors_origins_list or any(
            "localhost" in o or "127.0.0.1" in o or o == "*" for o in self.cors_origins_list
        ):
            errors.append(
                "BACKEND_CORS_ORIGINS must specify explicit production origins without localhost or wildcard '*'."
            )

        if errors:
            raise RuntimeError("Production security validation failed: " + " | ".join(errors))


settings = Settings()
