"""Shared Gemini client: retries, model fallback, time limits, and safe logging."""

import os
import queue
import re
import socket
import threading
import time
from typing import Any, Optional, Tuple

import httpx
from google import genai
from google.genai import types

from app.core.config import settings
from app.core.i18n import t
from app.core.logger import get_logger

logger = get_logger(__name__)

_KEY_QUERY_RE = re.compile(r"([?&]key=)[^&\s'\"}]+", re.IGNORECASE)
_KEY_HEADER_RE = re.compile(
    r"(x-goog-api-key['\"]?\s*[:=]\s*['\"]?)[^\s,'\"}]+", re.IGNORECASE
)
_KEY_TOKEN_RE = re.compile(r"\b(?:AQ\.[A-Za-z0-9._-]+|AIza[A-Za-z0-9._-]+)\b")

_ERROR_MESSAGES = {
    "quota": "The AI limit has been reached. Please try again later.",
    "timeout": "The AI took too long to respond. Please try again.",
    "temporary": "The AI is temporarily unavailable. Please try again in a moment.",
    "auth": "The AI service key was rejected. Check the server configuration.",
    "bad_request": "The AI couldn't process that request. Please try again.",
    "model_unavailable": (
        "The configured AI models are unavailable. Check the server configuration."
    ),
    "unknown": "The AI couldn't complete that request. Please try again.",
}

_ERROR_STATUS = {
    "quota": 429,
    "timeout": 504,
    "temporary": 503,
    "auth": 502,
    "bad_request": 502,
    "model_unavailable": 502,
    "unknown": 502,
}


def _error_response(reason: str) -> Tuple[int, str]:
    key = reason if reason in _ERROR_MESSAGES else "unknown"
    return _ERROR_STATUS[key], t(_ERROR_MESSAGES[key])


# Kept for callers/tests that inspect the English catalog directly.
_ERROR_RESPONSES = {
    reason: (_ERROR_STATUS[reason], _ERROR_MESSAGES[reason])
    for reason in _ERROR_MESSAGES
}


class GeminiCallError(Exception):
    """A redacted Gemini failure with a user-safe message already chosen."""

    def __init__(
        self,
        *,
        http_status: int,
        detail: str,
        reason: str,
        status_code: Optional[int],
        message: str,
    ) -> None:
        super().__init__(message or detail)
        self.http_status = http_status
        self.detail = detail
        self.reason = reason
        self.status_code = status_code
        self.message = message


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
    if isinstance(exc, GeminiCallError):
        return exc.status_code, exc.message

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
    """Log the actual status code and redacted message for an unexpected AI error."""
    status_code, message = gemini_error_details(exc)
    logger.error(
        "Gemini %s failed | status=%s | message=%s",
        operation,
        status_code if status_code is not None else "unknown",
        message,
    )
    return status_code, message


_client_lock = threading.Lock()
_client_cache: Optional[Tuple[Tuple[str, int], genai.Client]] = None


def reset_gemini_client() -> None:
    """Drop the cached SDK client (used by tests/config reloads)."""
    global _client_cache
    with _client_lock:
        _client_cache = None


def create_gemini_client() -> genai.Client:
    """Return the shared lazily-built SDK client.

    Every AI feature reuses the same client so its underlying HTTP connection
    pool and TLS sessions are reused across calls instead of reconnecting on
    each request. Non-AI pages still work without a key because nothing is
    constructed until an AI call needs it.
    """
    global _client_cache
    api_key = (settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY") or "").strip()
    if not api_key:
        message = "GEMINI_API_KEY environment variable is missing in .env"
        logger.error("Gemini client configuration failed | status=missing_key | message=%s", message)
        raise GeminiCallError(
            http_status=502,
            detail=t("The AI service key is not configured. Check the server configuration."),
            reason="auth",
            status_code=None,
            message=message,
        )
    timeout_ms = max(1, int(settings.GEMINI_REQUEST_TIMEOUT_SECONDS * 1000))
    cache_key = (api_key, timeout_ms)
    with _client_lock:
        if _client_cache is not None and _client_cache[0] == cache_key:
            return _client_cache[1]
        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(timeout=timeout_ms),
        )
        _client_cache = (cache_key, client)
        return client


def _is_timeout_error(exc: BaseException) -> bool:
    if isinstance(exc, (TimeoutError, socket.timeout, httpx.TimeoutException)):
        return True
    name = type(exc).__name__.lower()
    return "timeout" in name or "timedout" in name


def _classify_gemini_error(exc: BaseException) -> str:
    if _is_timeout_error(exc):
        return "timeout"

    status_code, message = gemini_error_details(exc)
    lower = message.lower()

    if status_code == 429 or any(
        token in lower
        for token in ("resource_exhausted", "quota", "rate limit", "rate_limit")
    ):
        return "quota"
    if status_code in (401, 403) or any(
        token in lower
        for token in (
            "api_key_invalid",
            "api key not valid",
            "invalid api key",
            "unauthenticated",
            "permission_denied",
        )
    ):
        return "auth"
    if status_code == 404 or (
        "model" in lower
        and any(
            token in lower
            for token in ("not found", "no longer available", "not available")
        )
    ):
        return "model_unavailable"
    if status_code == 400 or any(
        token in lower
        for token in ("invalid_argument", "bad request", "invalid json")
    ):
        return "bad_request"
    if (
        status_code in (408, 409, 425, 500, 502, 503, 504)
        or (status_code is not None and status_code >= 500)
        or isinstance(exc, (httpx.TransportError, ConnectionError))
    ):
        return "temporary"
    if any(
        token in lower
        for token in (
            "unavailable",
            "high demand",
            "overloaded",
            "deadline",
            "temporarily",
            "try again later",
            "connection reset",
            "connection error",
        )
    ):
        return "temporary"
    if status_code is not None and 400 <= status_code < 500:
        return "bad_request"
    return "unknown"


def _config_for_call(
    config: Optional[types.GenerateContentConfig], timeout_seconds: float
) -> types.GenerateContentConfig:
    timeout_ms = max(1, int(timeout_seconds * 1000))
    http_options = types.HttpOptions(
        timeout=timeout_ms,
        retry_options=types.HttpRetryOptions(attempts=1),
    )
    if config is None:
        return types.GenerateContentConfig(http_options=http_options)
    return config.model_copy(update={"http_options": http_options})


def _invoke_with_timeout(call: Any, timeout_seconds: float) -> Any:
    """Run one SDK call in a daemon thread so a hung request cannot block forever."""
    outcome: "queue.Queue[Tuple[bool, Any]]" = queue.Queue(maxsize=1)

    def runner() -> None:
        try:
            outcome.put((True, call()))
        except BaseException as exc:  # Keep the original exception type for mapping.
            outcome.put((False, exc))

    thread = threading.Thread(target=runner, daemon=True, name="gemini-request")
    thread.start()
    try:
        ok, payload = outcome.get(timeout=max(0.001, timeout_seconds))
    except queue.Empty:
        raise TimeoutError(
            f"Gemini request timed out after {timeout_seconds:.1f}s"
        ) from None
    if ok:
        return payload
    raise payload


def _build_call_error(reason: str, exc: BaseException) -> GeminiCallError:
    http_status, detail = _error_response(reason)
    status_code, message = gemini_error_details(exc)
    return GeminiCallError(
        http_status=http_status,
        detail=detail,
        reason=reason,
        status_code=status_code,
        message=message,
    )


def _status_label(status_code: Optional[int], reason: str) -> str:
    if status_code is not None:
        return str(status_code)
    return "timeout" if reason == "timeout" else "unknown"


def _log_attempt_failure(
    operation: str,
    model: str,
    attempt: int,
    reason: str,
    exc: BaseException,
) -> None:
    status_code, message = gemini_error_details(exc)
    logger.warning(
        "Gemini %s attempt failed | model=%s | attempt=%d | reason=%s | "
        "status=%s | message=%s",
        operation,
        model,
        attempt,
        reason,
        _status_label(status_code, reason),
        message,
    )


def _log_final_failure(
    operation: str,
    models_tried: list,
    reason: str,
    exc: BaseException,
) -> None:
    status_code, message = gemini_error_details(exc)
    logger.error(
        "Gemini %s failed | models=%s | reason=%s | status=%s | message=%s",
        operation,
        ",".join(models_tried),
        reason,
        _status_label(status_code, reason),
        message,
    )


def generate_gemini_content(
    client: genai.Client,
    *,
    operation: str,
    contents: Any,
    config: Optional[types.GenerateContentConfig],
) -> Any:
    """Shared entry point for every AI feature with bounded retries and fallback.

    Retry/fallback policy (a model that is out of quota is never retried):

    - 503/504/timeouts: retry the SAME model up to GEMINI_MAX_RETRIES times with
      short exponential backoff, then fall back to the next model.
    - 429/quota: move straight to the next model without retrying it. Once any
      quota error has been seen, every remaining model is tried exactly once so
      a working model is still found, without hammering a quota-limited backend.
    - Bad key (401/403) or bad request (400): stop immediately, log the real
      reason, never switch models.
    - Models are tried in GEMINI_MODELS order (the shipped default is lightest
      first). Hard request and total deadlines keep the app from hanging forever.
    """
    models = list(settings.GEMINI_MODELS) or ["gemini-3.5-flash-lite", "gemini-3.8-flash"]
    request_timeout = max(0.1, float(settings.GEMINI_REQUEST_TIMEOUT_SECONDS))
    total_timeout = max(0.1, float(settings.GEMINI_TOTAL_TIMEOUT_SECONDS))
    max_retries = min(3, max(0, int(settings.GEMINI_MAX_RETRIES)))
    retry_wait = max(0.0, float(settings.GEMINI_RETRY_WAIT_SECONDS))
    deadline = time.monotonic() + total_timeout

    models_tried = []
    last_exc: BaseException = TimeoutError("Gemini request could not start")
    last_reason = "timeout"
    saw_quota = False

    for model_index, model in enumerate(models):
        models_tried.append(model)
        attempt = 0

        while True:
            attempt += 1
            remaining = deadline - time.monotonic()
            try:
                if remaining <= 0:
                    raise TimeoutError(
                        f"Gemini total time limit of {total_timeout:g}s exceeded"
                    )
                attempt_timeout = min(request_timeout, remaining)
                call_config = _config_for_call(config, attempt_timeout)
                response = _invoke_with_timeout(
                    lambda m=model, c=call_config: client.models.generate_content(
                        model=m,
                        contents=contents,
                        config=c,
                    ),
                    attempt_timeout,
                )
                if model_index > 0 or attempt > 1:
                    logger.info(
                        "Gemini %s succeeded | model=%s | attempt=%d",
                        operation,
                        model,
                        attempt,
                    )
                return response
            except Exception as exc:
                last_exc = exc
                reason = _classify_gemini_error(exc)
                last_reason = reason
                if reason == "quota":
                    saw_quota = True
                _log_attempt_failure(operation, model, attempt, reason, exc)

                if reason in ("auth", "bad_request", "unknown"):
                    _log_final_failure(operation, models_tried, reason, exc)
                    # The raw exception chain may contain credentials from SDK messages.
                    raise _build_call_error(reason, exc) from None

                # A 429 never retries the same model. Once quota has been seen,
                # remaining models get a single attempt (no retries) so we still
                # try every model without hammering a quota-limited backend.
                can_retry = (
                    reason in ("temporary", "timeout")
                    and attempt <= max_retries
                    and not saw_quota
                    and (deadline - time.monotonic()) > 0.01
                )
                if can_retry:
                    remaining_after = deadline - time.monotonic()
                    wait = min(
                        retry_wait * (2 ** (attempt - 1)),
                        max(0.0, remaining_after - 0.01),
                    )
                    if wait > 0:
                        logger.info(
                            "Gemini %s retrying | model=%s | attempt=%d | wait=%.2fs",
                            operation,
                            model,
                            attempt + 1,
                            wait,
                        )
                        time.sleep(wait)
                    continue
                break

        if model_index < len(models) - 1:
            logger.info(
                "Gemini %s switching model | from=%s | to=%s",
                operation,
                model,
                models[model_index + 1],
            )

    user_reason = "quota" if saw_quota else last_reason
    _log_final_failure(operation, models_tried, user_reason, last_exc)
    raise _build_call_error(user_reason, last_exc) from None


def gemini_error_response(exc: BaseException) -> Tuple[int, str]:
    """Map a Gemini exception to a clear HTTP status and friendly message."""
    if isinstance(exc, GeminiCallError):
        return exc.http_status, exc.detail

    if isinstance(exc, (TimeoutError, socket.timeout, httpx.TimeoutException)):
        return _error_response("timeout")

    status_code, message = gemini_error_details(exc)
    reason = _classify_gemini_error(exc)
    if reason == "temporary":
        if status_code == 504:
            return _error_response("timeout")
        return _error_response("temporary")
    if reason == "model_unavailable":
        return _error_response("model_unavailable")
    if reason == "quota":
        return _error_response("quota")
    if reason == "auth":
        return _error_response("auth")
    if reason == "bad_request":
        return _error_response("bad_request")
    return _error_response("unknown")
