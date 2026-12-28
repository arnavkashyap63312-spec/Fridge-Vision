"""Request language context and message catalog helpers.

User-facing server messages use their English sentence as the translation key.
English is the default and fallback, so existing API responses stay stable.
Locales are stored as JSON maps in ``app/core/locales``.
"""

from __future__ import annotations

import contextvars
import json
import re
from functools import lru_cache
from pathlib import Path
from typing import Any, Dict, Optional

SUPPORTED_LANGUAGES = ("en", "es", "fr", "hi", "zh")

# Human-readable names used in prompts to Gemini.
LANGUAGE_NAMES = {
    "en": "English",
    "es": "Spanish",
    "fr": "French",
    "hi": "Hindi",
    "zh": "Simplified Chinese",
}

# Common endonyms for the language picker.
LANGUAGE_NATIVE_NAMES = {
    "en": "English",
    "es": "Español",
    "fr": "Français",
    "hi": "हिन्दी",
    "zh": "中文",
}

_ALIASES = {
    "english": "en",
    "spanish": "es",
    "español": "es",
    "espanol": "es",
    "french": "fr",
    "français": "fr",
    "francais": "fr",
    "hindi": "hi",
    "हिन्दी": "hi",
    "chinese": "zh",
    "simplified chinese": "zh",
    "mandarin": "zh",
    "中文": "zh",
    "zh-cn": "zh",
    "zh-hans": "zh",
    "zh-tw": "zh",
    "zh-hant": "zh",
}

_LOCALES_DIR = Path(__file__).resolve().parent / "locales"

_current_language: contextvars.ContextVar[str] = contextvars.ContextVar(
    "fridge_vision_language", default="en"
)


def normalize_language(value: Optional[str]) -> Optional[str]:
    """Map a language code/name/header (e.g. ``es-MX``) to a supported code."""
    if value is None:
        return None
    raw = str(value).strip().lower()
    if not raw:
        return None
    # Accept headers like "es-MX,es;q=0.9,en;q=0.8".
    first = raw.split(",")[0].split(";")[0].strip()
    if not first:
        return None
    if first in _ALIASES:
        return _ALIASES[first]
    base = first.replace("_", "-").split("-")[0]
    if base in SUPPORTED_LANGUAGES:
        return base
    if base in _ALIASES:
        return _ALIASES[base]
    return None


def set_language(value: Optional[str]) -> contextvars.Token:
    """Set the active request language and return a reset token."""
    normalized = normalize_language(value) or "en"
    return _current_language.set(normalized)


def reset_language(token: contextvars.Token) -> None:
    _current_language.reset(token)


def get_language() -> str:
    return _current_language.get()


def get_language_name(value: Optional[str] = None) -> str:
    code = normalize_language(value) or (get_language() if value is None else "en")
    if value is not None and normalize_language(value) is None:
        # Unknown explicit values from older clients fall back to English.
        code = "en"
    return LANGUAGE_NAMES.get(code or "en", "English")


def apply_payload_language(value: Optional[str]) -> str:
    """Let an explicit payload language override the request header language."""
    normalized = normalize_language(value)
    if normalized:
        _current_language.set(normalized)
        return normalized
    return get_language()


@lru_cache(maxsize=None)
def _load_catalog(language: str) -> Dict[str, str]:
    if language == "en":
        return {}
    path = _LOCALES_DIR / f"{language}.json"
    if not path.is_file():
        return {}
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return {}
    return {str(k): str(v) for k, v in data.items()} if isinstance(data, dict) else {}


_PLACEHOLDER_RE = re.compile(r"\{([a-zA-Z_][a-zA-Z0-9_]*)\}")


def format_message(template: str, **kwargs: Any) -> str:
    """Format a catalog template without crashing on unknown/missing keys."""
    if not kwargs:
        return template
    try:
        return template.format(**kwargs)
    except (KeyError, IndexError, ValueError):
        # Fall back to safe replacement for simple {name} placeholders.
        out = template
        for key, value in kwargs.items():
            out = out.replace("{" + key + "}", str(value))
        return out


def t(text: str, *, language: Optional[str] = None, **kwargs: Any) -> str:
    """Translate an English message template for the active language."""
    lang = normalize_language(language) if language is not None else get_language()
    if not lang:
        lang = "en"
    template = text
    if lang != "en":
        catalog = _load_catalog(lang)
        template = catalog.get(text, text)
    return format_message(template, **kwargs)


def placeholders(text: str) -> set[str]:
    return set(_PLACEHOLDER_RE.findall(text or ""))


def clear_catalog_cache() -> None:
    _load_catalog.cache_clear()
