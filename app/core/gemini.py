"""Shared Gemini error handling, retry policy, and safe logging."""

import os
import re
from typing import Optional, Tuple

from tenacity import RetryCallState

from app.core.config import settings
from app.core.logger import get_logger

logger = get_logger(__name__)

_KEY_QUERY_RE = re.compile(r"([?&]key=)[^&\s'\"}]+", re.IGNORECASE)
_KEY_HEADER_RE = re.compile(
    r"(x-goog-api-key['\"]?\s*[:=]\s*['\"]?)[^\s,'\"}]+", re.IGNORECASE
)
_KEY_TOKEN_RE = re.compile(r"\b(?:AQ\.[A-Za-z0-9._-]+|AIza[A-Za-z0-9._-]+)\b")


def redact_secrets(value: object) -> str:
    """Remove configured credentials and common key shapes from text before logging."""
    text = str(value)
    secrets = [
        settings.GEMINI_API_KEY.strip(),
        (os.getenv("GEMINI_API_KEY") or "").strip(),
    ]
    for secret in sorted({s for s in secrets if s}, key=len, reverse=True):
        text = text.replace(secret, "[REDACTED]")
    text = _KEY_QUERY_RE.sub(r"\1[REDACTED]", text)
    text = _KEY_HEADER_RE.sub(r"\1[REDACTED]", text)
    return _KEY_TOKEN_RE.sub("[REDACTED]", text)


def gemini_error_details(exc: BaseException) -> Tuple[Optional[int], str]:
    """Return the HTTP status code and redacted message from a Gemini exception."""
    status_code: Optional[int] = None
    raw_code = getattr(exc, "status_code", None)
    if isinstance(raw_code, int) and not isinstance(raw_code, bool):
        status_code = raw_code
    if status_code is None:
        raw_code = getattr(exc, "code", None)
        if isinstance(raw_code, int) and not isinstance(raw_code, bool):
            status_code = raw_code
        elif isinstance(raw_code, str) and raw_code.isdigit():
            status_code = int(raw_code)

    raw_message = getattr(exc, "message", None) or str(exc)
    message = redact_secrets(raw_message)
    if status_code is None:
        match = re.match(r"\s*(\d{3})\b", message)
        if match:
            status_code = int(match.group(1))
    if not message or message == "None":
        message = f"{type(exc).__name__} (no message provided)"
    return status_code, message


def log_gemini_failure(operation: str, exc: BaseException) -> Tuple[Optional[int], str]:
    """Log the actual Gemini status code and message without exposing credentials."""
    status_code, message = gemini_error_details(exc)
    logger.error(
        "Gemini %s failed | status=%s | message=%s",
        operation,
        status_code if status_code is not None else "unknown",
        message,
    )
    return status_code, message


def log_gemini_retry(retry_state: RetryCallState) -> None:
    """Log a retry attempt with the redacted Gemini error details."""
    exc = retry_state.outcome.exception() if retry_state.outcome else None
    if exc is None:
        return
    status_code, message = gemini_error_details(exc)
    logger.warning(
        "Gemini request attempt %d failed | status=%s | message=%s; retrying",
        retry_state.attempt_number,
        status_code if status_code is not None else "unknown",
        message,
    )


def is_retryable_gemini_error(exc: BaseException) -> bool:
    """Retry transient failures, but not quota bans, auth failures, or bad models."""
    status_code, message = gemini_error_details(exc)
    lower = message.lower()

    if status_code in (400, 401, 403, 404):
        return False
    if status_code == 429:
        details = redact_secrets(getattr(exc, "details", ""))
        combined = f"{lower} {details.lower()}"
        if "per day" in combined or "daily" in combined:
            return False
        # Long retry delays (e.g. retryDelay: 34960s) indicate a quota window, not a blip.
        match = re.search(r"retrydelay[\"']?\s*[:=]\s*[\"']?(\d+(?:\.\d+)?)s", combined)
        if match and float(match.group(1)) > 60:
            return False
        return True
    if status_code is not None and 400 <= status_code < 500:
        return False
    return True


def gemini_error_response(exc: BaseException) -> Tuple[int, str]:
    """Map a Gemini exception to a clear HTTP status and user-facing message."""
    status_code, message = gemini_error_details(exc)
    lower = message.lower()

    if status_code == 429 or "resource_exhausted" in lower or "quota" in lower or "rate limit" in lower:
        return (
            429,
            "Gemini rate limit or quota reached. Please try again later, or check your "
            "Gemini API plan and quota.",
        )
    if status_code in (401, 403) or any(
        token in lower
        for token in ("api_key_invalid", "api key not valid", "unauthenticated", "permission_denied")
    ):
        return (
            502,
            "Gemini rejected the server's API key. Check GEMINI_API_KEY on the server.",
        )
    if status_code == 404 or (
        "model" in lower
        and any(token in lower for token in ("no longer available", "not found", "not available"))
    ):
        return (
            502,
            f"The configured Gemini model ({settings.GEMINI_MODEL}) is unavailable to this "
            "API key. Check GEMINI_MODEL on the server.",
        )
    if status_code in (500, 502, 503, 504) or "unavailable" in lower or "deadline" in lower:
        return (
            502,
            "Gemini is temporarily unavailable. Please try again in a moment.",
        )
    return (
        502,
        "Gemini couldn't complete the request right now. Please try again.",
    )
