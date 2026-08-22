import os
from pydantic_settings import BaseSettings, SettingsConfigDict
from pydantic import Field

class Settings(BaseSettings):
    # Database Configuration
    DATABASE_URL: str = Field(default="postgresql://postgres:postgres@localhost:5432/trafficvision")
    SQLITE_FALLBACK_URL: str = Field(default="sqlite:///./trafficvision.db")
    
    # JWT Configuration
    JWT_SECRET_KEY: str = Field(default="4a78c1ef9bcfa1d8e6db8f90a91176b666a7b32efb678f4de13a1a9e88d0879c")
    JWT_ALGORITHM: str = Field(default="HS256")
    ACCESS_TOKEN_EXPIRE_MINUTES: int = Field(default=60)
    REFRESH_TOKEN_EXPIRE_DAYS: int = Field(default=7)
    PASSWORD_RESET_TOKEN_EXPIRE_MINUTES: int = Field(default=30)
    
    # Database Seed Credentials
    SEED_ADMIN_EMAIL: str = Field(default="admin@trafficvision.ai")
    SEED_ADMIN_PASSWORD: str = Field(default="admin123")
    SEED_OPERATOR_EMAIL: str = Field(default="operator@trafficvision.ai")
    SEED_OPERATOR_PASSWORD: str = Field(default="operator123")
    
    # Application Configuration
    PROJECT_NAME: str = "TrafficVision AI"
    TOMTOM_API_KEY: str = Field(default="GaQTwXJHKlVwmcJzbhBWx9cdxh0V8xbA")

    
    model_config = SettingsConfigDict(
        env_file=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), ".env"),
        env_file_encoding="utf-8",
        extra="ignore"
    )

settings = Settings()
