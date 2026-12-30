from pydantic_settings import BaseSettings, SettingsConfigDict
from pathlib import Path

class Settings(BaseSettings):
    app_env: str = "development"
    secret_key: str = "unsafe-development-secret-change-me"
    access_token_expire_minutes: int = 60
    database_url: str = "sqlite:///./medical.db"
    cors_origins: str = "http://localhost:5173"
    upload_dir: str = "./storage/uploads"
    max_upload_mb: int = 15
    ocr_enabled: bool = False
    tesseract_cmd: str = "tesseract"
    llm_base_url: str = ""
    llm_api_key: str = ""
    llm_model: str = ""
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

settings = Settings()
Path(settings.upload_dir).mkdir(parents=True, exist_ok=True)
