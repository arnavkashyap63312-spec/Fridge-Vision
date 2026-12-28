"""USDA FoodKeeper data access, name matching, and shelf-life selection.

The bundled ``app/data/foodkeeper.json`` file is the only source of storage
times. Gemini may help choose an entry for an unclear name, but it never
supplies or changes a shelf-life number.
"""

from __future__ import annotations

import calendar
import json
import re
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from difflib import SequenceMatcher
from functools import lru_cache
from pathlib import Path
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

from pydantic import BaseModel, Field, field_validator

from app.core.gemini import (
    GeminiCallError,
    create_gemini_client,
    generate_gemini_content,
    log_gemini_failure,
)
from app.core.i18n import t
from app.core.logger import get_logger

logger = get_logger(__name__)

FOODKEEPER_PATH = Path(__file__).resolve().parent.parent / "data" / "foodkeeper.json"

STORAGE_LOCATIONS = ("fridge", "freezer", "pantry")
_STORAGE_LABELS = {
    "fridge": "Fridge",
    "freezer": "Freezer",
    "pantry": "Pantry",
}

# Only numeric FoodKeeper values can become an estimated date. Entries with
# these metrics are surfaced in the explanation but never converted to a date.
_NON_NUMERIC_METRICS = {
    "package use-by date",
    "when ripe",
    "indefinitely",
    "not recommended",
}

_STOPWORDS = {
    "a",
    "an",
    "the",
    "of",
    "and",
    "or",
    "with",
    "in",
    "on",
    "for",
    "from",
    "to",
}

_QUERY_DESCRIPTOR_WORDS = {
    "organic",
    "freshly",
    "baby",
    "whole",
    "natural",
    "plain",
    "original",
    "classic",
    "greek",
    "cavendish",
    "brushed",
    "washed",
    "prewashed",
    "bagged",
    "packaged",
    "product",
    "products",
    "item",
    "items",
    "food",
    "foods",
    "chef",
    "style",
    "large",
    "small",
    "medium",
    "mini",
    "jumbo",
    "ripe",
    "unripe",
    "ready",
    "eat",
    "eating",
    "boneless",
    "skinless",
}

# Qualifiers that describe a different food or a substitute. A query must
# include the qualifier before an entry carrying it can match locally.
_CONFLICT_QUALIFIERS = {
    "vegan",
    "vegetarian",
    "lactose",
    "gluten",
    "almond",
    "soy",
    "coconut",
    "oat",
    "rice",
    "cashew",
    "peanut",
    "sunflower",
    "plant",
    "imitation",
    "substitute",
    "flavor",
    "flavored",
    "flavoring",
    "extract",
    "powdered",
    "dried",
    "canned",
    "frozen",
    "cooked",
    "raw",
    "smoked",
    "fried",
    "baked",
    "roasted",
    "boiled",
    "grilled",
    "pickled",
    "salted",
    "unsalted",
    "sweetened",
    "unsweetened",
    "low",
    "fat",
    "sugar",
    "fresh",
    "stuffed",
    "rotisserie",
}

# "Raw" is the default state for many meat/fish entries, so it is accepted as
# an optional qualifier while still preventing matches to cooked variants.
_OPTIONAL_QUALIFIERS = {"raw"}

# Extra words in a query that describe a different food form. If one of these
# appears in the user's item name, the chosen FoodKeeper entry must include it
# too (so "Oyster Sauce" cannot match raw oysters).
_REQUIRED_MODIFIERS = {
    "oil",
    "sauce",
    "paste",
    "powder",
    "juice",
    "soup",
    "salad",
    "dip",
    "spread",
    "cake",
    "bread",
    "bar",
    "drink",
    "beverage",
    "extract",
    "seasoning",
    "mix",
    "seed",
    "chip",
    "jam",
    "jelly",
    "syrup",
    "dressing",
    "marinade",
    "flour",
    "meal",
    "butter",
    "ground",
    "shredded",
    "sliced",
    "grated",
    "dried",
    "canned",
    "frozen",
    "cooked",
    "smoked",
    "fried",
    "baked",
    "roasted",
    "boiled",
    "grilled",
    "pickled",
    "fresh",
}

_CATEGORY_AFFINITY: Dict[str, set] = {
    "dairy": {"Dairy Products & Eggs"},
    "produce": {"Produce", "Food Purchased Frozen"},
    "meat": {
        "Meat",
        "Poultry",
        "Seafood",
        "Deli & Prepared Foods",
        "Food Purchased Frozen",
    },
    "bakery": {"Baked Goods", "Grains, Beans & Pasta"},
    "pantry": {
        "Condiments, Sauces & Canned Goods",
        "Grains, Beans & Pasta",
        "Shelf Stable Foods",
        "Vegetarian Proteins",
        "Baked Goods",
        "Baby Food",
        "Food Purchased Frozen",
    },
    "beverage": {"Beverages", "Dairy Products & Eggs"},
    "other": set(),
}

MATCH_THRESHOLD = 8.0
_AI_CANDIDATE_LIMIT = 22

_DURATION_RE = re.compile(r"^[a-z]+")


def _normalize_text(value: object) -> str:
    text = str(value or "").lower().replace("&", " and ")
    text = re.sub(r"['’]", "", text)
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return " ".join(text.split())


def _stem(token: str) -> str:
    if len(token) <= 3:
        return token
    if token.endswith("ies"):
        return token[:-3] + "y"
    if token.endswith("oes"):
        return token[:-2]
    if token.endswith(("ches", "shes", "xes", "zes", "sses")):
        return token[:-2]
    if token.endswith("s") and not token.endswith(("ss", "us")):
        return token[:-1]
    return token


def _tokens(value: object, *, strip_query_descriptors: bool = False) -> frozenset:
    normalized = _normalize_text(value)
    raw_parts = normalized.split()
    if strip_query_descriptors:
        raw_parts = [
            part
            for part in raw_parts
            if part not in _QUERY_DESCRIPTOR_WORDS
            and _stem(part) not in _QUERY_DESCRIPTOR_WORDS
        ]
    # If a query consisted only of descriptor words, keep the original tokens
    # so the item can still be matched by its literal name.
    if not raw_parts and strip_query_descriptors:
        raw_parts = normalized.split()
    tokens = []
    for raw in raw_parts:
        if raw in _STOPWORDS:
            continue
        stemmed = _stem(raw)
        if stemmed and stemmed not in _STOPWORDS:
            tokens.append(stemmed)
    return frozenset(tokens)


def _duration_label(value: float, metric: str) -> str:
    number = f"{value:g}"
    singular = abs(value - 1) < 1e-9
    unit = metric.lower().rstrip("s")
    if not singular:
        if unit == "century":
            unit = "centurie"
        unit += "s"
    return f"{number} {unit}"


@dataclass(frozen=True)
class FoodKeeperEntry:
    id: int
    name: str
    subtitle: str
    keywords: str
    category: str
    subcategory: str
    data: dict
    normalized_name: str
    compact_name: str
    normalized_keywords: str
    keyword_phrases: frozenset
    keyword_token_sets: Tuple[frozenset, ...]
    name_tokens: frozenset
    subtitle_tokens: frozenset
    keyword_tokens: frozenset
    all_tokens: frozenset

    @property
    def display_name(self) -> str:
        name = " ".join(self.name.split())
        subtitle = " ".join(self.subtitle.split())
        if subtitle:
            return f"{name} — {subtitle}"
        return name

    def numeric_duration(self, location: str, is_opened: bool) -> dict:
        """Pick the FoodKeeper duration columns for a storage location/state.

        Preference order:
        - fridge: after-opening when opened, otherwise from-purchase.
        - pantry: after-opening when opened, otherwise from-purchase.
        - freezer: from-purchase, falling back to general freezer timing.
        Every fallback still comes directly from this FoodKeeper entry.
        """
        location = location if location in STORAGE_LOCATIONS else "fridge"
        if location == "fridge":
            if is_opened:
                prefixes = [
                    "Refrigerate_After_Opening",
                    "DOP_Refrigerate",
                    "Refrigerate",
                ]
            else:
                prefixes = ["DOP_Refrigerate", "Refrigerate"]
        elif location == "pantry":
            if is_opened:
                prefixes = ["Pantry_After_Opening", "DOP_Pantry", "Pantry"]
            else:
                prefixes = ["DOP_Pantry", "Pantry"]
        else:
            prefixes = ["DOP_Freeze", "Freeze"]

        for prefix in prefixes:
            min_value = self._as_number(self.data.get(f"{prefix}_Min"))
            max_value = self._as_number(self.data.get(f"{prefix}_Max"))
            metric = (self.data.get(f"{prefix}_Metric") or "").strip()
            if min_value is None and max_value is None and not metric:
                continue
            return {
                "prefix": prefix,
                "min": min_value,
                "max": max_value,
                "metric": metric,
            }
        return {"prefix": None, "min": None, "max": None, "metric": ""}

    @staticmethod
    def _as_number(value: object) -> Optional[float]:
        if value is None or isinstance(value, bool):
            return None
        if isinstance(value, (int, float)):
            number = float(value)
            return number if number > 0 else None
        text = str(value).strip()
        if not text:
            return None
        try:
            number = float(text)
        except ValueError:
            return None
        return number if number > 0 else None


def _row_to_dict(row: Sequence[dict]) -> dict:
    result = {}
    for cell in row:
        if isinstance(cell, dict):
            result.update(cell)
    return result


def _clean_optional(value: object) -> str:
    if value is None:
        return ""
    text = str(value).strip()
    return "" if text.lower() in ("", "none", "null") else text


@lru_cache(maxsize=1)
def _load_foodkeeper_data() -> dict:
    with FOODKEEPER_PATH.open("r", encoding="utf-8") as handle:
        raw = json.load(handle)
    return {sheet["name"]: sheet["data"] for sheet in raw.get("sheets", [])}


@lru_cache(maxsize=1)
def load_entries() -> Tuple[FoodKeeperEntry, ...]:
    sheets = _load_foodkeeper_data()
    categories: Dict[int, dict] = {}
    for row in sheets.get("Category", []):
        item = _row_to_dict(row)
        try:
            cat_id = int(float(item.get("ID")))
        except (TypeError, ValueError):
            continue
        categories[cat_id] = item

    entries: List[FoodKeeperEntry] = []
    seen_ids = set()
    for order, row in enumerate(sheets.get("Product", [])):
        data = _row_to_dict(row)
        try:
            product_id = int(float(data.get("ID")))
        except (TypeError, ValueError):
            continue
        if product_id in seen_ids:
            continue
        seen_ids.add(product_id)
        try:
            cat_id = int(float(data.get("Category_ID")))
        except (TypeError, ValueError):
            cat_id = -1
        cat = categories.get(cat_id, {})
        category = _clean_optional(cat.get("Category_Name"))
        subcategory = _clean_optional(cat.get("Subcategory_Name"))
        name = _clean_optional(data.get("Name"))
        subtitle = _clean_optional(data.get("Name_subtitle"))
        keywords = _clean_optional(data.get("Keywords"))
        if not name:
            continue
        normalized_name = _normalize_text(name)
        normalized_keywords = _normalize_text(keywords)
        keyword_phrases = frozenset(
            phrase.strip()
            for phrase in re.split(r"[,;]", keywords.lower())
            if phrase.strip()
        )
        keyword_token_sets = tuple(
            {
                token_set
                for phrase in keyword_phrases
                if (token_set := _tokens(phrase))
            }
        )
        entries.append(
            FoodKeeperEntry(
                id=product_id,
                name=name,
                subtitle=subtitle,
                keywords=keywords,
                category=category,
                subcategory=subcategory,
                data=data,
                normalized_name=normalized_name,
                compact_name=normalized_name.replace(" ", ""),
                normalized_keywords=normalized_keywords,
                keyword_phrases=keyword_phrases,
                keyword_token_sets=keyword_token_sets,
                name_tokens=_tokens(name),
                subtitle_tokens=_tokens(subtitle),
                keyword_tokens=_tokens(keywords),
                all_tokens=_tokens(f"{name} {subtitle} {keywords}"),
            )
        )
    return tuple(entries)


@lru_cache(maxsize=1)
def entries_by_id() -> Dict[int, FoodKeeperEntry]:
    return {entry.id: entry for entry in load_entries()}


def normalize_storage_location(value: object) -> str:
    cleaned = str(value or "").strip().lower()
    return cleaned if cleaned in STORAGE_LOCATIONS else "fridge"


def storage_label(location: str) -> str:
    return t(_STORAGE_LABELS.get(normalize_storage_location(location), "Fridge"))


def _category_score(category: str, entry: FoodKeeperEntry) -> float:
    app_category = _normalize_text(category).replace(" ", "")
    if not app_category or app_category not in _CATEGORY_AFFINITY:
        return 1.2
    if app_category == "other":
        return 1.2
    fs_category = entry.category
    if fs_category in _CATEGORY_AFFINITY[app_category]:
        return 2.5
    if fs_category == "Food Purchased Frozen":
        return 0.6
    return -4.5


def _has_unrequested_qualifier(entry: FoodKeeperEntry, query_tokens: frozenset) -> bool:
    """Reject substitutes/variants the user did not mention (e.g. vegan, almond)."""
    return bool((entry.name_tokens & _CONFLICT_QUALIFIERS) - query_tokens)


def _has_unrequested_name_modifier(
    entry: FoodKeeperEntry, query_tokens: frozenset
) -> bool:
    """Reject a different food form in the entry name (e.g. black bean *sauce*).

    Query-side required modifiers are already enforced separately. This guards
    the reverse: an entry whose name adds sauce/oil/fried/etc. when the user
    only typed the base food should not answer that query.
    """
    return bool((entry.name_tokens & _REQUIRED_MODIFIERS) - query_tokens)


def _score_entry(
    entry: FoodKeeperEntry,
    query_tokens: frozenset,
    normalized_query: str,
    compact_query: str,
    category: str,
    *,
    enforce_modifiers: bool = True,
    relaxed: bool = False,
) -> float:
    if not query_tokens:
        return 0.0

    if enforce_modifiers:
        for modifier in query_tokens & _REQUIRED_MODIFIERS:
            if modifier not in entry.all_tokens:
                return 0.0

    matched_name = query_tokens & entry.name_tokens
    matched_subtitle = query_tokens & entry.subtitle_tokens
    matched_keywords = query_tokens & entry.keyword_tokens
    matched = matched_name | matched_subtitle | matched_keywords
    compact_exact = bool(compact_query) and compact_query == entry.compact_name
    exact_name = normalized_query == entry.normalized_name
    phrase_hit = query_tokens in entry.keyword_token_sets

    if not matched and not compact_exact:
        return 0.0

    if not relaxed:
        if _has_unrequested_qualifier(entry, query_tokens):
            return 0.0
        if _has_unrequested_name_modifier(entry, query_tokens):
            return 0.0
        # A specific qualifier the user typed must be present on the entry too.
        if (query_tokens & _CONFLICT_QUALIFIERS) - entry.all_tokens:
            return 0.0
        # Every query word must be accounted for by this FoodKeeper entry.
        if matched != query_tokens:
            return 0.0
        # Keyword-only hits are too ambiguous for a local match (e.g. "butter"
        # should not land on an unrelated product that merely lists butter).
        if not (matched_name or matched_subtitle):
            return 0.0

    score = 0.0
    if compact_exact:
        score += 12.0
    if exact_name:
        score += 10.0
    if phrase_hit:
        score += 4.0
    score += 7.0 * len(matched_name)
    score += 4.0 * len(matched_subtitle)
    score += 2.0 * len(matched_keywords)
    score += 8.0 * (len(matched) / len(query_tokens))
    score -= 4.0 * len(entry.name_tokens - query_tokens)
    score += _category_score(category, entry)
    score -= 0.01 * len(entry.all_tokens)
    return score


def _score_head_entry(
    entry: FoodKeeperEntry,
    query_tokens: frozenset,
    head_token: str,
    category: str,
) -> float:
    """Fallback: match the final food head word (e.g. 'Sourdough Bread' -> Bread)."""
    if not head_token or head_token not in entry.name_tokens:
        return 0.0
    if _has_unrequested_qualifier(entry, query_tokens):
        return 0.0
    if _has_unrequested_name_modifier(entry, query_tokens):
        return 0.0
    required_qualifiers = (query_tokens & _CONFLICT_QUALIFIERS) - _OPTIONAL_QUALIFIERS
    if required_qualifiers - entry.all_tokens:
        return 0.0
    for modifier in query_tokens & _REQUIRED_MODIFIERS:
        if modifier not in entry.all_tokens:
            return 0.0

    matched_name = query_tokens & entry.name_tokens
    matched_subtitle = query_tokens & entry.subtitle_tokens
    matched_keywords = query_tokens & entry.keyword_tokens
    matched = matched_name | matched_subtitle | matched_keywords
    if head_token not in matched_name:
        return 0.0

    score = 5.0 * len(matched_name)
    score += 4.0 * len(matched_subtitle)
    score += 2.0 * len(matched_keywords)
    score += 8.0 * (len(matched) / len(query_tokens))
    score -= 4.0 * len(entry.name_tokens - query_tokens)
    score -= 1.5 * len(query_tokens - matched)
    score += _category_score(category, entry)
    score -= 0.01 * len(entry.all_tokens)
    return score


def _query_parts(
    item_name: str,
    category: str = "Other",
) -> Tuple[frozenset, Optional[str], str, str]:
    normalized = _normalize_text(item_name)
    ordered_raw = normalized.split()
    descriptors = set(_QUERY_DESCRIPTOR_WORDS)
    # "Fresh" is a meaningful qualifier for prepared foods (fresh salsa) but
    # just a generic descriptor on produce (fresh spinach).
    if _normalize_text(category).replace(" ", "") == "produce":
        descriptors.add("fresh")
    descriptor_filtered = [
        part
        for part in ordered_raw
        if part not in descriptors and _stem(part) not in descriptors
    ]
    if not descriptor_filtered:
        descriptor_filtered = ordered_raw
    ordered: List[str] = []
    for raw in descriptor_filtered:
        if raw in _STOPWORDS:
            continue
        stemmed = _stem(raw)
        if stemmed and stemmed not in _STOPWORDS:
            ordered.append(stemmed)
    query_tokens = frozenset(ordered) or _tokens(item_name)
    # Fall back to the final food head word (e.g. "Sourdough Bread" -> Bread,
    # "Black Beans" -> Beans) when an unlisted variety/brand precedes it.
    head_token = ordered[-1] if ordered else None
    # "Leftover" already names the FoodKeeper category (Leftovers); the dish
    # name should not prevent matching it. Pizza has its own leftover entry.
    if "leftover" in query_tokens:
        leftover_tokens = query_tokens & {"leftover", "pizza"}
        if leftover_tokens:
            query_tokens = leftover_tokens
            head_token = "leftover"
    return query_tokens, head_token, normalized, normalized.replace(" ", "")


@dataclass(frozen=True)
class FoodKeeperMatch:
    entry: FoodKeeperEntry
    method: str  # "local" or "ai"
    score: float


class _AIChoice(BaseModel):
    foodkeeper_id: Optional[str] = Field(
        default=None,
        description=(
            "The id of the single FoodKeeper entry from the provided candidate list "
            "that best matches the food name, or null if none clearly matches. "
            "Never return an id that is not in the candidate list."
        ),
    )

    @field_validator("foodkeeper_id", mode="before")
    @classmethod
    def _clean_id(cls, value: object) -> Optional[str]:
        if value is None or value == "":
            return None
        if isinstance(value, float) and value.is_integer():
            return str(int(value))
        return str(value).strip() or None


def _candidate_entries(
    query_tokens: frozenset,
    head_token: Optional[str],
    normalized_query: str,
    compact_query: str,
    category: str,
    limit: int = _AI_CANDIDATE_LIMIT,
) -> List[FoodKeeperEntry]:
    scored: List[Tuple[float, float, int, FoodKeeperEntry]] = []
    for index, entry in enumerate(load_entries()):
        loose = _score_entry(
            entry,
            query_tokens,
            normalized_query,
            compact_query,
            category,
            enforce_modifiers=False,
            relaxed=True,
        )
        if head_token is not None:
            loose = max(
                loose,
                _score_head_entry(entry, query_tokens, head_token, category),
            )
        if loose <= 0:
            continue
        ratio = SequenceMatcher(
            None, normalized_query, entry.normalized_name
        ).ratio()
        scored.append((loose + ratio * 3.0, loose, index, entry))
    scored.sort(key=lambda item: (-item[0], item[2]))
    # Only send plausible candidates; a completely unrelated name gets no AI
    # call and simply stays undated.
    return [entry for _, loose, _, entry in scored[:limit] if loose >= 2.5]


def resolve_with_ai(
    item_name: str,
    category: str,
    candidates: Sequence[FoodKeeperEntry],
) -> Optional[FoodKeeperEntry]:
    """Ask Gemini to choose one candidate entry. Storage times still come from JSON."""
    if not candidates:
        return None
    candidate_payload = [
        {
            "id": str(entry.id),
            "name": " ".join(entry.name.split()),
            "subtitle": " ".join(entry.subtitle.split()),
            "keywords": entry.keywords,
            "foodkeeper_category": entry.category,
        }
        for entry in candidates
    ]
    schema_str = json.dumps(_AIChoice.model_json_schema(), separators=(",", ":"))
    system_instruction = (
        "You match a user's food item name to one entry from a fixed USDA "
        "FoodKeeper candidate list. The item name may be in any language; use "
        "its meaning, not the literal words. Choose only an id from the provided list, "
        "or null if no candidate clearly matches. Never invent an id, a storage "
        "duration, or an expiration date. Output valid JSON matching this schema:\n"
        f"{schema_str}"
    )
    contents = (
        f"Item name: {item_name}\n"
        f"Item category: {category or 'unknown'}\n"
        f"USDA FoodKeeper candidates:\n{json.dumps(candidate_payload)}"
    )
    response = generate_gemini_content(
        create_gemini_client(),
        operation="FoodKeeper name matching",
        contents=contents,
        config=_ai_choice_config(system_instruction),
    )
    choice = _AIChoice.model_validate_json(response.text)
    if not choice.foodkeeper_id:
        return None
    allowed = {str(entry.id): entry for entry in candidates}
    return allowed.get(choice.foodkeeper_id)


def _ai_choice_config(system_instruction: str):
    from google.genai import types

    return types.GenerateContentConfig(
        system_instruction=system_instruction,
        response_mime_type="application/json",
        response_schema=_AIChoice,
    )


def match_foodkeeper(
    item_name: str,
    category: str = "Other",
    *,
    allow_ai: bool = False,
    name_en: Optional[str] = None,
) -> Optional[FoodKeeperMatch]:
    canonical = (name_en or "").strip()
    if canonical and canonical.lower() != (item_name or "").strip().lower():
        english_match = _match_foodkeeper_name(
            canonical, category, allow_ai=allow_ai
        )
        if english_match is not None:
            return english_match
        # The canonical English name already had the one AI attempt. Only try
        # the local dataset for the original-language name so one item never
        # triggers two serial Gemini requests.
        return _match_foodkeeper_name(item_name, category, allow_ai=False)
    return _match_foodkeeper_name(item_name, category, allow_ai=allow_ai)


def _match_foodkeeper_name(
    item_name: str,
    category: str = "Other",
    *,
    allow_ai: bool = False,
) -> Optional[FoodKeeperMatch]:
    query_tokens, head_token, normalized_query, compact_query = _query_parts(
        item_name, category
    )
    if not query_tokens and not compact_query:
        return None

    best_entry: Optional[FoodKeeperEntry] = None
    best_score = 0.0
    for entry in load_entries():
        score = _score_entry(
            entry,
            query_tokens,
            normalized_query,
            compact_query,
            category,
        )
        # Treat near-ties as ties so the earlier, more generic FoodKeeper
        # entry (e.g. plain Milk) wins over duplicate variants.
        if score > best_score + 0.05:
            best_entry = entry
            best_score = score

    if best_entry is not None and best_score >= MATCH_THRESHOLD:
        return FoodKeeperMatch(entry=best_entry, method="local", score=best_score)

    # Fall back to the final food word when the user included an unlisted
    # variety or brand (e.g. "Sourdough Bread" -> Bread).
    if head_token is not None and len(query_tokens) > 1:
        head_entry: Optional[FoodKeeperEntry] = None
        head_score = 0.0
        for entry in load_entries():
            score = _score_head_entry(entry, query_tokens, head_token, category)
            if score > head_score + 0.05:
                head_entry = entry
                head_score = score
        if head_entry is not None and head_score >= MATCH_THRESHOLD:
            return FoodKeeperMatch(entry=head_entry, method="local", score=head_score)

    if not allow_ai:
        return None

    candidates = _candidate_entries(
        query_tokens, head_token, normalized_query, compact_query, category
    )
    if not candidates:
        return None
    try:
        chosen = resolve_with_ai(item_name, category, candidates)
    except GeminiCallError as exc:
        logger.warning(
            "FoodKeeper AI matching unavailable for %r: %s",
            item_name,
            exc.detail,
        )
        return None
    except Exception as exc:
        log_gemini_failure("FoodKeeper name matching", exc)
        return None
    if chosen is None:
        return None
    return FoodKeeperMatch(entry=chosen, method="ai", score=best_score)


def _add_duration(start: date, value: float, metric: str) -> date:
    unit = _DURATION_RE.match(metric.strip().lower())
    unit_name = unit.group(0) if unit else ""
    if unit_name in ("hour", "hours"):
        return (datetime.combine(start, datetime.min.time()) + timedelta(hours=value)).date()
    if unit_name in ("day", "days"):
        return start + timedelta(days=value)
    if unit_name in ("week", "weeks"):
        return start + timedelta(weeks=value)
    if unit_name in ("month", "months"):
        return _add_months(start, value)
    if unit_name in ("year", "years"):
        return _add_months(start, value * 12)
    # Unknown metrics are handled before calling this helper, so this fallback
    # is only a defensive guard.
    return start


def _add_months(start: date, months: float) -> date:
    total_months = start.year * 12 + (start.month - 1) + int(round(months))
    year = total_months // 12
    month = total_months % 12 + 1
    day = min(start.day, calendar.monthrange(year, month)[1])
    return date(year, month, day)


def compute_storage_estimate(
    entry: FoodKeeperEntry,
    added_date: str,
    location: str,
    is_opened: bool,
) -> dict:
    """Return FoodKeeper-derived expiration info without inventing a shelf life."""
    location = normalize_storage_location(location)
    try:
        start = date.fromisoformat(added_date)
    except (TypeError, ValueError):
        return {
            "expiration_date": None,
            "expiration_is_estimated": False,
            "duration": None,
            "storage_note": t("Add a valid bought or stored date to estimate an expiration date."),
        }

    timing = entry.numeric_duration(location, is_opened)
    metric = (timing.get("metric") or "").strip()
    metric_lower = metric.lower()
    min_value = timing.get("min")
    max_value = timing.get("max")

    state = t("opened") if is_opened else t("unopened")
    where = f"{storage_label(location)}, {state}"

    if metric_lower in _NON_NUMERIC_METRICS or not metric:
        reason = metric or t("no storage time listed")
        reason = t(metric) if metric else reason
        note = t(
            "USDA FoodKeeper: {entry} · {where} · {reason} (no numeric shelf life, so no date estimated).",
            entry=entry.display_name,
            where=where,
            reason=reason,
        )
        return {
            "expiration_date": None,
            "expiration_is_estimated": False,
            "duration": None,
            "storage_note": note,
        }

    values = [v for v in (min_value, max_value) if v is not None]
    if not values:
        note = t(
            "USDA FoodKeeper: {entry} · {where} · {reason} (no numeric shelf life, so no date estimated).",
            entry=entry.display_name,
            where=where,
            reason=t(metric) if metric else metric,
        )
        return {
            "expiration_date": None,
            "expiration_is_estimated": False,
            "duration": None,
            "storage_note": note,
        }

    # Use the shorter end of FoodKeeper's storage-time range.
    shorter = min(values)
    unit = _DURATION_RE.match(metric_lower)
    unit_name = unit.group(0) if unit else ""
    if unit_name not in (
        "hour",
        "hours",
        "day",
        "days",
        "week",
        "weeks",
        "month",
        "months",
        "year",
        "years",
    ):
        note = t(
            "USDA FoodKeeper: {entry} · {where} · {reason} (no fixed shelf life, so no date estimated).",
            entry=entry.display_name,
            where=where,
            reason=t(metric),
        )
        return {
            "expiration_date": None,
            "expiration_is_estimated": False,
            "duration": None,
            "storage_note": note,
        }

    try:
        estimated = _add_duration(start, shorter, metric)
    except (OverflowError, ValueError):
        estimated = None
    if estimated is None:
        note = t(
            "USDA FoodKeeper: {entry} · {where} · {reason} (date is out of range, so no date estimated).",
            entry=entry.display_name,
            where=where,
            reason=t(metric),
        )
        return {
            "expiration_date": None,
            "expiration_is_estimated": False,
            "duration": None,
            "storage_note": note,
        }

    duration_text = _duration_label(shorter, metric)
    if min_value is not None and max_value is not None and min_value != max_value:
        range_text = t(
            "shorter end of {min}–{max}",
            min=_duration_label(min_value, metric),
            max=_duration_label(max_value, metric),
        )
    else:
        range_text = duration_text
    note = t(
        "USDA FoodKeeper: {entry} · {where} · {duration}.",
        entry=entry.display_name,
        where=where,
        duration=range_text,
    )
    return {
        "expiration_date": estimated.isoformat(),
        "expiration_is_estimated": True,
        "duration": {
            "value": shorter,
            "metric": metric,
            "min": min_value,
            "max": max_value,
            "prefix": timing.get("prefix"),
        },
        "storage_note": note,
    }
