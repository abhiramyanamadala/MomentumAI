import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field, field_validator

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    DATABASE_URL: str = Field(default="postgresql://postgres:postgres@localhost:5432/momentumai")
    JWT_SECRET: str = Field(min_length=32)

    @field_validator("JWT_SECRET")
    @classmethod
    def validate_signing_key(cls, value: str) -> str:
        if len(value.strip()) < 32 or value.strip() == "supersecretjwtkeymomentumai1234567890":
            raise ValueError("Configure a private JWT signing key")
        return value

    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    LLM_PROVIDER: str = "openai"
    LLM_API_KEY: str = ""
    LLM_MODEL: str = "gpt-3.5-turbo"
    LLM_BASE_URL: str = ""
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = ""
    PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:5173"

settings = Settings()
