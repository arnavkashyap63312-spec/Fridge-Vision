import os
from dotenv import load_dotenv

load_dotenv()


def _env_float(name: str, default: float, minimum: float = 0.1) -> float:
    try:
        value = float(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        return default
    return max(minimum, value)


def _env_int(name: str, default: int, minimum: int = 0) -> int:
    try:
        value = int(os.getenv(name, str(default)))
    except (TypeError, ValueError):
        return default
    return max(minimum, value)


def _parse_models(raw: str) -> tuple:
    models = []
    for part in raw.split(","):
        name = part.strip()
        if name and name not in models:
            models.append(name)
    # Shipped default is lightest-first so the fast/cheap model is tried first
    # and a heavier one only takes over if the light one is unavailable.
    return tuple(models) or ("gemini-3.5-flash-lite", "gemini-3.8-flash")


class Settings:
    PROJECT_NAME: str = "Fridge-Vision API"
    VERSION: str = "1.0.0"
    DATABASE_URL: str = os.getenv("DATABASE_URL", "sqlite:///./fridge.db")
    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "")
    # Ordered fallback list shared by every AI feature; configure with GEMINI_MODELS.
    GEMINI_MODELS: tuple = _parse_models(
        os.getenv("GEMINI_MODELS", "gemini-3.5-flash-lite,gemini-3.8-flash")
    )
    GEMINI_REQUEST_TIMEOUT_SECONDS: float = _env_float(
        "GEMINI_REQUEST_TIMEOUT_SECONDS", 30.0
    )
    GEMINI_TOTAL_TIMEOUT_SECONDS: float = _env_float(
        "GEMINI_TOTAL_TIMEOUT_SECONDS", 90.0
    )
    GEMINI_MAX_RETRIES: int = _env_int("GEMINI_MAX_RETRIES", 2)
    GEMINI_RETRY_WAIT_SECONDS: float = _env_float(
        "GEMINI_RETRY_WAIT_SECONDS", 0.5, minimum=0.0
    )
    PIXABAY_API_KEY: str = os.getenv("PIXABAY_API_KEY", "")
    LOG_LEVEL: str = os.getenv("LOG_LEVEL", "INFO")


settings = Settings()