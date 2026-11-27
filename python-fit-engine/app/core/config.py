import os
from pydantic import BaseModel


class Settings(BaseModel):
    app_name: str = "FITLY Python AI Fit Intelligence Engine"
    version: str = "1.0.0"
    internal_api_key: str | None = os.getenv("PYTHON_FIT_ENGINE_KEY")
    environment: str = os.getenv("FITLY_ENV", "development")
    model_dir: str = os.getenv("FITLY_MODEL_DIR", os.path.join(os.path.dirname(__file__), "..", "ml", "models"))


settings = Settings()
