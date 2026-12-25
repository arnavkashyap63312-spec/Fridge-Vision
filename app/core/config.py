import os
from dotenv import load_dotenv

load_dotenv()

class Settings:
    PROJECT_NAME: str = "Fridge-Vision API"
    VERSION: str = "1.0.0"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./fridge.db")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    # Single source of truth for every Gemini feature; override with GEMINI_MODEL.
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "").strip() or "gemini-3.8-flash"
    PIXABAY_API_KEY: str = os.getenv("PIXABAY_API_KEY", "")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")

settings = Settings()