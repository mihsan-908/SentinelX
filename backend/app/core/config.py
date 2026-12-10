import json
import secrets
from typing import List, Union
from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    ENVIRONMENT: str = "development"
    DEBUG: bool = True
    PORT: int = 8000
    HOST: str = "127.0.0.1"

    SECRET_KEY: str = Field(default_factory=lambda: secrets.token_urlsafe(32))
    ADMIN_API_KEY: str = Field(default_factory=lambda: secrets.token_urlsafe(32))
    DEFAULT_POLICY_MODE: str = "STRICT"
    CORS_ORIGINS: Union[List[str], str] = ["*"]

    DATABASE_URL: str = "sqlite:///./sentinelx.db"

    GEMINI_API_KEY: str = ""
    GEMINI_MODEL: str = "gemini-3.5-flash"
    ENABLE_AI_INTENT_ANALYSIS: bool = True

    RISK_THRESHOLD_LOW: int = 25
    RISK_THRESHOLD_MEDIUM: int = 50
    RISK_THRESHOLD_HIGH: int = 75

    @field_validator("DATABASE_URL", mode="before")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if not v or not str(v).strip():
            return "sqlite:///./sentinelx.db"
        v = str(v).strip()
        if v.startswith("postgres://"):
            return "postgresql://" + v[len("postgres://"):]
        if "://" not in v:
            return f"sqlite:///{v}"
        return v

    @field_validator("CORS_ORIGINS", mode="before")
    @classmethod
    def assemble_cors_origins(cls, v: Union[str, List[str]]) -> List[str]:
        if isinstance(v, str):
            if v.startswith("[") and v.endswith("]"):
                try:
                    return json.loads(v)
                except Exception:
                    pass
            return [i.strip() for i in v.split(",") if i.strip()]
        return v

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )


settings = Settings()
