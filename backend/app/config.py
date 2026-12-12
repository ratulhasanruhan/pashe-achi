import os
from pathlib import Path
from pydantic_settings import BaseSettings


BASE_DIR = Path(__file__).resolve().parent.parent
DATA_DIR = Path("/tmp/pasheachi_data") if os.environ.get("VERCEL") else (BASE_DIR / "data")
DATA_DIR.mkdir(parents=True, exist_ok=True)
PRIVATE_STORAGE_DIR = DATA_DIR / "private_evidence"
PRIVATE_STORAGE_DIR.mkdir(parents=True, exist_ok=True)
KEYS_DIR = DATA_DIR / "keys"
KEYS_DIR.mkdir(parents=True, exist_ok=True)


class Settings(BaseSettings):
    app_env: str = "development"
    public_base_url: str = "http://localhost:3000"
    api_base_url: str = "http://localhost:8000"
    database_url: str = f"sqlite:///{DATA_DIR / 'pasheachi.db'}"
    jwt_secret: str = "pasheachi-dev-jwt-secret-change-in-production"
    jwt_algorithm: str = "HS256"
    jwt_exp_minutes: int = 720
    signed_url_secret: str = "pasheachi-dev-signed-url-secret-change-in-production"
    storage_backend: str = "local"  # local | s3
    private_storage_bucket: str = "pasheachi-evidence-private"
    aws_s3_bucket: str = ""
    aws_region: str = "ap-south-1"
    aws_s3_endpoint_url: str = ""
    aws_enable_textract: bool = False
    bedrock_model_id: str = "apac.amazon.nova-lite-v1:0"
    cors_origins: str = ""
    ai_provider: str = "local-rubric"  # local-rubric | bedrock | openai | anthropic
    ai_api_key: str = ""
    ai_model: str = "pasheachi-rubric-analyzer-v1"
    ai_prompt_version: str = "skill-review-v1"
    issuer_did_or_id: str = "https://pasheachi.org/issuers/pasheachi-main"
    issuer_name: str = "PasheAchi"
    issuer_key_id: str = "pasheachi-key-2026-01"
    issuer_private_key_pem: str = ""
    credential_verify_base_url: str = "http://localhost:3000/verify"
    confirmation_code_ttl_seconds: int = 600
    confirmation_max_attempts: int = 5
    upload_max_bytes: int = 10485760  # 10 MB

    class Config:
        env_file = ".env"
        extra = "ignore"


settings = Settings()
