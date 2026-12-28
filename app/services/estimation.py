"""FoodKeeper-backed expiration estimation helpers.

Only items without an expiration date are estimated, and every number comes
from the bundled USDA FoodKeeper dataset. Gemini is limited to choosing a
FoodKeeper entry when a food name cannot be matched locally.
"""

from __future__ import annotations

from datetime import date
from typing import Dict, Iterable, Optional

from app.core.i18n import t
from app.core.logger import get_logger
from app.services.foodkeeper import (
    FoodKeeperEntry,
    compute_storage_estimate,
    match_foodkeeper,
    normalize_storage_location,
)

logger = get_logger(__name__)

NO_ADDED_DATE_NOTE = (
    "Add the date you bought or stored this item to estimate an expiration date."
)
INVALID_ADDED_DATE_NOTE = (
    "That bought/stored date is not valid. Enter a valid date like YYYY-MM-DD "
    "to estimate an expiration date."
)
NO_MATCH_NOTE = (
    "No good USDA FoodKeeper match was found for this item, so no date was estimated."
)


def _date_text(value: object) -> Optional[str]:
    if value is None:
        return None
    text = str(value).strip()
    if not text:
        return None
    try:
        return date.fromisoformat(text).isoformat()
    except ValueError:
        return None


def _base_estimate() -> Dict[str, object]:
    return {
        "expiration_date": None,
        "expiration_is_estimated": False,
        "foodkeeper_id": None,
        "foodkeeper_name": None,
        "foodkeeper_match_method": None,
        "storage_note": None,
    }


def estimate_for_entry(
    entry: FoodKeeperEntry,
    *,
    added_date: Optional[str],
    storage_location: str,
    is_opened: bool,
    match_method: str = "local",
) -> Dict[str, object]:
    """Compute FoodKeeper storage fields for an already-chosen entry."""
    location = normalize_storage_location(storage_location)
    clean_added_date = _date_text(added_date)
    base = _base_estimate()
    if not clean_added_date:
        note = t(INVALID_ADDED_DATE_NOTE) if added_date is not None and str(added_date).strip() else t(NO_ADDED_DATE_NOTE)
        return {**base, "storage_note": note}

    computed = compute_storage_estimate(
        entry, clean_added_date, location, bool(is_opened)
    )
    note = computed.get("storage_note")
    if match_method == "ai" and note:
        note = t("{note} (match chosen with AI help from the FoodKeeper list)", note=note)
    return {
        "expiration_date": computed.get("expiration_date"),
        "expiration_is_estimated": bool(computed.get("expiration_is_estimated")),
        "foodkeeper_id": entry.id,
        "foodkeeper_name": entry.display_name,
        "foodkeeper_match_method": match_method,
        "storage_note": note,
    }


def estimate_expiration(
    *,
    item_name: str,
    category: str,
    added_date: Optional[str],
    storage_location: str,
    is_opened: bool,
    allow_ai: bool = True,
    name_en: Optional[str] = None,
) -> Dict[str, object]:
    """Return expiration fields for an item using USDA FoodKeeper data.

    The caller decides whether the item is eligible (i.e. has no date).
    """
    clean_added_date = _date_text(added_date)
    if not clean_added_date:
        note = t(INVALID_ADDED_DATE_NOTE) if added_date is not None and str(added_date).strip() else t(NO_ADDED_DATE_NOTE)
        return {**_base_estimate(), "storage_note": note}

    match = match_foodkeeper(item_name, category, allow_ai=allow_ai, name_en=name_en)
    if match is None:
        return {**_base_estimate(), "storage_note": t(NO_MATCH_NOTE)}

    result = estimate_for_entry(
        match.entry,
        added_date=clean_added_date,
        storage_location=storage_location,
        is_opened=is_opened,
        match_method=match.method,
    )
    logger.info(
        "FoodKeeper estimate %s for %r -> %s",
        match.method,
        item_name,
        result.get("expiration_date") or "No date",
    )
    return result


def apply_estimate_fields(item: object, *, allow_ai: bool = True) -> None:
    """Estimate and write FoodKeeper fields onto a FridgeItemModel instance."""
    result = estimate_expiration(
        item_name=getattr(item, "item_name", ""),
        name_en=getattr(item, "name_en", None),
        category=getattr(item, "category", "Other"),
        added_date=getattr(item, "added_date", None),
        storage_location=getattr(item, "storage_location", "fridge"),
        is_opened=bool(getattr(item, "is_opened", False)),
        allow_ai=allow_ai,
    )
    # Only write model columns; result keys mirror FridgeItemModel fields.
    for field, value in result.items():
        setattr(item, field, value)


def clear_estimate_fields(item: object, *, note: Optional[str] = None) -> None:
    item.expiration_date = None
    item.expiration_is_estimated = False
    item.foodkeeper_id = None
    item.foodkeeper_name = None
    item.foodkeeper_match_method = None
    item.storage_note = note


def estimate_for_new_item(item: object, *, allow_ai: bool = True) -> None:
    """Apply estimation only when the item currently has no expiration date."""
    if getattr(item, "expiration_date", None):
        return
    apply_estimate_fields(item, allow_ai=allow_ai)
