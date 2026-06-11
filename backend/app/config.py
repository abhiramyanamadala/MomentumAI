import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore"
    )

    DATABASE_URL: str = Field(default="postgresql://postgres:postgres@localhost:5432/momentumai")
    JWT_SECRET: str = Field(default="supersecretjwtkeymomentumai1234567890")
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 1440
    OPENAI_API_KEY: str = ""
    PORT: int = 8000
    FRONTEND_URL: str = "http://localhost:5173"

settings = Settings()
