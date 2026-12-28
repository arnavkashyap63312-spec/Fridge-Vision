"""Spoilage checks, risk classification, and safety copy.

This module never deletes or mutates inventory by itself; the API routes
perform actions explicitly and return undo snapshots.
"""

from __future__ import annotations

import re
from datetime import date
from typing import Optional, Tuple

from app.core.i18n import t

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


_LOCALIZED_FOOD_WORDS = {
    # Spanish / French / Hindi / Chinese common allergen and risk terms.
    "leche": "milk", "lait": "milk", "दूध": "milk", "牛奶": "milk",
    "queso": "cheese", "fromage": "cheese", "पनीर": "cheese", "奶酪": "cheese",
    "huevo": "egg", "huevos": "egg", "oeuf": "egg", "œuf": "egg", "oeufs": "egg", "œufs": "egg",
    "अंडा": "egg", "अंडे": "egg", "鸡蛋": "egg", "雞蛋": "egg",
    "mantequilla": "butter", "beurre": "butter", "मक्खन": "butter", "黄油": "butter",
    "yogur": "yogurt", "yaourt": "yogurt", "दही": "yogurt", "酸奶": "yogurt",
    "crema": "cream", "crème": "cream", "क्रीम": "cream", "奶油": "cream",
    "pollo": "chicken", "poulet": "chicken", "चिकन": "chicken", "鸡肉": "chicken",
    "carne": "meat", "viande": "meat", "मांस": "meat", "肉": "meat",
    "res": "beef", "boeuf": "beef", "bœuf": "beef", "गोमांस": "beef", "牛肉": "beef",
    "cerdo": "pork", "porc": "pork", "सूअर": "pork", "猪肉": "pork",
    "pescado": "fish", "poisson": "fish", "मछली": "fish", "鱼": "fish", "魚": "fish",
    "salmón": "salmon", "salmon": "salmon", "saumon": "salmon", "सैल्मन": "salmon", "三文鱼": "salmon",
    "atún": "tuna", "thon": "tuna", "टूना": "tuna", "金枪鱼": "tuna",
    "camarón": "shrimp", "camarones": "shrimp", "crevette": "shrimp", "झींगा": "shrimp", "虾": "shrimp", "蝦": "shrimp",
    "marisco": "seafood", "fruits de mer": "seafood", "समुद्री भोजन": "seafood", "海鲜": "seafood",
    "sobra": "leftover", "sobras": "leftover", "restes": "leftover", "बचा": "leftover", "剩菜": "leftover",
    "arroz": "rice", "riz": "rice", "चावल": "rice", "米饭": "rice",
    "pasta": "pasta", "pastas": "pasta", "सूखा": "pantry", "意面": "pasta",
    "ensalada": "salad", "salade": "salad", "सलाद": "salad", "沙拉": "salad",
    "sopa": "soup", "soupe": "soup", "सूप": "soup", "汤": "soup",
    "pan": "bread", "pain": "bread", "रोटी": "bread", "面包": "bread",
    "cortado": "cut", "cortada": "cut", "tranché": "cut", "कटा": "cut", "切片": "cut",
}

_LOCALIZED_FOOD_TERMS = (
    ("fish", ("poisson", "pescado", "मछली", "鱼", "魚", "salmon", "saumon", "salmón", "tuna", "thon", "atún", "shrimp", "crevette", "camarón", "camarones", "झींगा", "虾", "蝦", "seafood", "marisco", "fruits de mer", "समुद्री भोजन", "海鲜", "蟹", "crab", "crabe", "cangrejo", "lobster", "homard", "langosta", "लॉब्स्टर", "龙虾", "oyster", "huître", "ostra", "सीप", "牡蛎")),
    ("meat or poultry", ("poulet", "pollo", "चिकन", "鸡肉", "雞肉", "beef", "boeuf", "bœuf", "res", "गोमांस", "牛肉", "pork", "porc", "cerdo", "सूअर", "猪肉", "豬肉", "meat", "viande", "carne", "मांस", "肉", "turkey", "dinde", "pavo", "टर्की", "火鸡", "lamb", "agneau", "cordero", "भेड़", "羊肉", "bacon", "lardons", "tocino", "बेकन", "培根", "sausage", "saucisse", "salchicha", "सॉसेज", "香肠", "ham", "jambon", "jamón", "हैम", "火腿")),
    ("leftovers or prepared food", ("leftover", "leftovers", "sobra", "sobras", "restes", "बचा", "剩菜", "cooked", "cuit", "cocinado", "पका", "熟食", "soup", "soupe", "sopa", "सूप", "汤", "stew", "ragoût", "guiso", "स्टू", "炖菜", "salad", "salade", "ensalada", "सलाद", "沙拉", "pizza", "pizze", "पिज़्ज़ा", "披萨", "sushi", "寿司")),
    ("dairy or eggs", ("milk", "leche", "lait", "दूध", "牛奶", "yogurt", "yoghurt", "yaourt", "yogur", "दही", "酸奶", "cream", "crème", "crema", "क्रीम", "奶油", "cheese", "fromage", "queso", "पनीर", "奶酪", "butter", "beurre", "mantequilla", "मक्खन", "黄油", "egg", "eggs", "oeuf", "œuf", "huevo", "huevos", "अंडा", "अंडे", "鸡蛋", "雞蛋", "蛋")),
)

_CUT_PRODUCE_LOCALIZED = ("cortado", "cortada", "tranché", "tranchée", "कटा", "कटी", "切片", "切块")
_CONDIMENT_RE = ("salsa", "sauce", "aceite", "huile", "तेल", "油", "caldo", "bouillon", "शोरबा", "汤底")
_LEFTOVER_EXPLICIT_LOCALIZED = ("sobra", "sobras", "restes", "बचा", "剩菜", "cooked", "cuit", "cocinado", "पका", "熟食", "soup", "soupe", "sopa", "सूप", "汤", "stew", "ragoût", "guiso", "स्टू", "炖菜", "salad", "salade", "ensalada", "सलाद", "沙拉", "pizza", "पिज़्ज़ा", "披萨")


def _localized_food_words(text: str) -> set:
    lowered = str(text or "").lower()
    words = set()
    for english, terms in _LOCALIZED_FOOD_TERMS:
        if any(term in lowered for term in terms):
            if english == "fish":
                words.add("fish")
            elif english == "meat or poultry":
                words.add("meat")
            elif english == "leftovers or prepared food":
                words.update({"leftover", "cooked"})
            elif english == "dairy or eggs":
                words.add("milk")
    if _has_cut_term(lowered):
        words.add("cut")
    return words


def _has_cut_term(lowered: str) -> bool:
    return any(term in lowered for term in _CUT_PRODUCE_LOCALIZED)


def classify_risk(
    item_name: str,
    category: str = "",
    foodkeeper_id: Optional[int] = None,
    name_en: Optional[str] = None,
) -> Tuple[bool, Optional[str]]:
    """Return (is_high_risk, short label) for a food item.

    High-risk foods include meat, poultry, seafood, leftovers/prepared foods,
    dairy/eggs, and other perishable prepared foods.
    """
    words = _words(item_name) | _words(name_en)
    # Normalize common non-English food words when no canonical English name exists.
    words |= _localized_food_words(" ".join(str(part or "") for part in (item_name, name_en)))
    category_lower = str(category or "").strip().lower()
    fk_category = _foodkeeper_category(foodkeeper_id, item_name)
    fk_lower = fk_category.lower()

    # Shelf-stable condiments such as oyster sauce, fish sauce, or chicken
    # broth are not perishable seafood/meat just because of their name.
    if _has_cut_term(str(item_name or "").lower()):
        words.add("cut")
    if category_lower == "pantry" and not (
        words & {"leftover", "leftovers", "cooked", "prepared", "fresh"}
    ) and (words & {
        "sauce",
        "oil",
        "vinegar",
        "broth",
        "stock",
        "bouillon",
        "seasoning",
        "extract",
    } or any(term in str(item_name or "").lower() for term in _CONDIMENT_RE)):
        return False, None

    if words & _SEAFOOD_TERMS or fk_lower == "seafood":
        return True, t("seafood")
    if category_lower == "meat" or fk_lower in ("meat", "poultry"):
        if any(
            term in " ".join(words)
            for term in ("leftover", "cooked", "roasted", "rotisserie", "salad")
        ) or fk_lower == "deli & prepared foods":
            return True, t("leftovers or prepared food")
        return True, t("meat or poultry")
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
            return True, t("leftovers or prepared food")
        if category_lower not in ("pantry", "bakery", "beverage"):
            if words & {"pizza"}:
                return True, t("leftovers or prepared food")
    if (
        category_lower == "dairy"
        or words & _DAIRY_EGG_TERMS
        or fk_lower == "dairy products & eggs"
    ):
        if words & {"egg", "eggs"}:
            return True, t("eggs or dairy")
        return True, t("dairy or eggs")
    if words & _CUT_PRODUCE_TERMS and category_lower in ("produce", "other"):
        # Cut/sliced/shredded produce is higher risk, while sliced bread or
        # shredded wheat in bakery/pantry stays lower risk.
        return True, t("cut produce") if category_lower == "produce" else t("other high-risk perishable")
    if words & _HIGH_RISK_PREPARED_TERMS and category_lower not in ("pantry", "beverage"):
        return True, t("other high-risk perishable")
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
        base = t("The recorded expiration date was {date} (1 day ago).", date=date_label)
    else:
        base = t("The recorded expiration date was {date} ({days} days ago).", date=date_label, days=days)
    parts = [base, t("It may have gone bad.")]
    if bool(_field(item, "expiration_is_estimated", False)):
        parts.append(
            t("This date was estimated from USDA FoodKeeper using the added date and storage settings.")
        )
    return " ".join(parts)


def is_high_risk(item: object) -> bool:
    return bool(_field(item, "is_high_risk", False))


def risk_label(item: object) -> Optional[str]:
    return _field(item, "risk_label")
