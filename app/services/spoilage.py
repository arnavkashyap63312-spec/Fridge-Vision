"""Spoilage checks, risk classification, and safety copy.

This module never deletes or mutates inventory by itself; the API routes
perform actions explicitly and return undo snapshots.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Optional, Tuple

try:
    from app.services.foodkeeper import entries_by_id
except Exception:  # pragma: no cover - defensive for unusual import order
    entries_by_id = None  # type: ignore[assignment]

SAFETY_NOTICE = (
    "Looking at or smelling food cannot prove it is safe. When in doubt, throw it out."
)
HIGH_RISK_NOTICE = (
    "High-risk foods should not be kept past their expiration date. "
    "Please throw this out."
)

_SEAFOOD_TERMS = {
    "fish",
    "salmon",
    "tuna",
    "shrimp",
    "prawn",
    "crab",
    "lobster",
    "oyster",
    "clam",
    "mussel",
    "scallop",
    "squid",
    "octopus",
    "cod",
    "tilapia",
    "haddock",
    "trout",
    "sardine",
    "anchovy",
    "mackerel",
    "herring",
    "sushi",
    "sashimi",
    "ceviche",
    "seafood",
    "shellfish",
    "caviar",
    "roe",
    "calamari",
}
_MEAT_TERMS = {
    "chicken",
    "beef",
    "pork",
    "turkey",
    "lamb",
    "veal",
    "duck",
    "bacon",
    "sausage",
    "ham",
    "steak",
    "meat",
    "meatball",
    "burger",
    "brisket",
    "rib",
    "ribs",
    "veal",
    "poultry",
    "deli",
    "salami",
    "pepperoni",
}
_LEFTOVER_TERMS = {
    "leftover",
    "leftovers",
    "cooked",
    "rotisserie",
    "takeout",
    "prepared",
    "soup",
    "stew",
    "casserole",
    "salad",
    "pizza",
    "rice",
    "pasta",
    "quiche",
    "casserole",
}
_DAIRY_EGG_TERMS = {
    "milk",
    "cream",
    "yogurt",
    "yoghurt",
    "kefir",
    "buttermilk",
    "cheese",
    "egg",
    "eggs",
    "cheddar",
    "mozzarella",
    "brie",
    "feta",
    "ricotta",
    "custard",
    "pudding",
    "cheesecake",
}
_HIGH_RISK_PREPARED_TERMS = {
    "hummus",
    "tofu",
    "tempeh",
    "salsa",
    "guacamole",
    "sprout",
    "sprouts",
    "prepared",
    "meal",
}
_CUT_PRODUCE_TERMS = {"cut", "sliced", "shredded", "diced"}
_LOW_RISK_HINTS = {"bread", "bagel", "muffin", "cracker", "cereal", "pasta", "rice"}


def _words(value: object) -> set:
    text = str(value or "").lower()
    text = re.sub(r"['’]", "", text)
    text = re.sub(r"[^a-z0-9]+", " ", text)
    return {word for word in text.split() if word}


def _foodkeeper_category(foodkeeper_id: Optional[int], item_name: str) -> str:
    if not foodkeeper_id or entries_by_id is None:
        return ""
    try:
        entry = entries_by_id().get(int(foodkeeper_id))
    except (TypeError, ValueError):
        return ""
    if entry is None:
        return ""
    return (entry.category or "").strip()


def classify_risk(
    item_name: str,
    category: str = "",
    foodkeeper_id: Optional[int] = None,
) -> Tuple[bool, Optional[str]]:
    """Return (is_high_risk, short label) for a food item.

    High-risk foods include meat, poultry, seafood, leftovers/prepared foods,
    dairy/eggs, and other perishable prepared foods.
    """
    words = _words(item_name)
    category_lower = str(category or "").strip().lower()
    fk_category = _foodkeeper_category(foodkeeper_id, item_name)
    fk_lower = fk_category.lower()

    # Shelf-stable condiments such as oyster sauce, fish sauce, or chicken
    # broth are not perishable seafood/meat just because of their name.
    if category_lower == "pantry" and not (
        words & {"leftover", "leftovers", "cooked", "prepared", "fresh"}
    ) and words & {
        "sauce",
        "oil",
        "vinegar",
        "broth",
        "stock",
        "bouillon",
        "seasoning",
        "extract",
    }:
        return False, None

    if words & _SEAFOOD_TERMS or fk_lower == "seafood":
        return True, "seafood"
    if category_lower == "meat" or fk_lower in ("meat", "poultry"):
        if any(
            term in " ".join(words)
            for term in ("leftover", "cooked", "roasted", "rotisserie", "salad")
        ) or fk_lower == "deli & prepared foods":
            return True, "leftovers or prepared food"
        return True, "meat or poultry"
    if words & _LEFTOVER_TERMS or fk_lower == "deli & prepared foods":
        # Pantry staples such as dry rice/pasta or frozen pizza are not
        # leftovers; only treat the prepared/cooked forms as high risk.
        if any(
            term in words
            for term in (
                "leftover",
                "leftovers",
                "cooked",
                "rotisserie",
                "takeout",
                "prepared",
                "soup",
                "stew",
                "casserole",
                "salad",
            )
        ) or fk_lower == "deli & prepared foods":
            return True, "leftovers or prepared food"
        if category_lower not in ("pantry", "bakery", "beverage"):
            if words & {"pizza"}:
                return True, "leftovers or prepared food"
    if (
        category_lower == "dairy"
        or words & _DAIRY_EGG_TERMS
        or fk_lower == "dairy products & eggs"
    ):
        if words & {"egg", "eggs"}:
            return True, "eggs or dairy"
        return True, "dairy or eggs"
    if words & _CUT_PRODUCE_TERMS and category_lower in ("produce", "other"):
        # Cut/sliced/shredded produce is higher risk, while sliced bread or
        # shredded wheat in bakery/pantry stays lower risk.
        return True, "cut produce" if category_lower == "produce" else "other high-risk perishable"
    if words & _HIGH_RISK_PREPARED_TERMS and category_lower not in ("pantry", "beverage"):
        return True, "other high-risk perishable"
    return False, None


def _days_past(expiration_date: Optional[str], today: Optional[date] = None) -> Optional[int]:
    if not expiration_date:
        return None
    try:
        expires = date.fromisoformat(str(expiration_date).strip())
    except ValueError:
        return None
    reference = today or date.today()
    return (reference - expires).days


def _field(item: object, name: str, default: object = None) -> object:
    """Read a field from either an ORM object or an API response dict."""
    if isinstance(item, dict):
        return item.get(name, default)
    return getattr(item, name, default)


def is_expired(item: object, today: Optional[date] = None) -> bool:
    """True when an item's expiration date is before today (regardless of snooze)."""
    try:
        expires = date.fromisoformat(str(_field(item, "expiration_date", "")).strip())
    except (TypeError, ValueError):
        return False
    return expires < (today or date.today())


def needs_check(item: object, today: Optional[date] = None) -> bool:
    """True when an active item is past its expiration date and not snoozed today."""
    if bool(_field(item, "is_consumed", False)):
        return False
    days = _days_past(_field(item, "expiration_date"), today)
    if days is None or days <= 0:
        return False
    snoozed = _field(item, "check_snoozed_date")
    if snoozed:
        reference = (today or date.today()).isoformat()
        if str(snoozed).strip() == reference:
            return False
    return True


def check_reason(item: object, today: Optional[date] = None) -> Optional[str]:
    if not needs_check(item, today):
        return None
    days = _days_past(_field(item, "expiration_date"), today)
    if days is None:
        return None
    date_label = _field(item, "expiration_date")
    if days == 1:
        base = f"The recorded expiration date was {date_label} (1 day ago)."
    else:
        base = f"The recorded expiration date was {date_label} ({days} days ago)."
    parts = [base, "It may have gone bad."]
    if bool(_field(item, "expiration_is_estimated", False)):
        parts.append(
            "This date was estimated from USDA FoodKeeper using the added date and storage settings."
        )
    return " ".join(parts)


def is_high_risk(item: object) -> bool:
    return bool(_field(item, "is_high_risk", False))


def risk_label(item: object) -> Optional[str]:
    return _field(item, "risk_label")
