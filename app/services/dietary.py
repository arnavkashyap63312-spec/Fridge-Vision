"""Deterministic dietary / allergy filtering for recipes.

Ingredient names are matched against keyword rules so we can flag recipes that
conflict with the user's diet or allergies without relying on the model. Matching
is intentionally conservative (when unsure, flag), and the UI always tells users
to double-check packaging labels.

This is a heuristics layer, not a guarantee: always verify with the manufacturer.
"""
from typing import Dict, List, Optional

# Canonical filter keys accepted on the wire (frontend + API).
DIETARY_FILTERS: List[str] = [
    "vegetarian",
    "vegan",
    "gluten-free",
    "dairy-free",
    "nut",
    "egg",
    "shellfish",
    "soy",
]

# Substring rules (lowercase) matched against each ingredient name.
KEYWORD_RULES: Dict[str, List[str]] = {
    "vegan": [
        "meat", "chicken", "beef", "pork", "lamb", "turkey", "bacon", "sausage",
        "ham", "salmon", "tuna", "fish", "shrimp", "prawn", "crab", "lobster",
        "seafood", "milk", "cheese", "butter", "cream", "yogurt", "yoghurt",
        "egg", "honey", "gelatin", "whey", "casein", "cheddar", "mozzarella",
        "parmesan", "mascarpone", "ricotta",
    ],
    "vegetarian": [
        "meat", "chicken", "beef", "pork", "lamb", "turkey", "bacon", "sausage",
        "ham", "salmon", "tuna", "fish", "shrimp", "prawn", "crab", "lobster",
        "seafood",
    ],
    "gluten-free": [
        "wheat", "bread", "pasta", "flour", "noodle", "barley", "rye",
        "couscous", "bulgur", "semolina", "tortilla", "cereal", "cracker",
        "pizza", "crust", "soy sauce", "oyster sauce", "mirin",
    ],
    "dairy-free": [
        "milk", "cheese", "butter", "cream", "yogurt", "yoghurt", "ghee",
        "whey", "casein", "cheddar", "mozzarella", "parmesan", "mascarpone",
        "ricotta", "dairy",
    ],
    "nut": [
        "almond", "cashew", "walnut", "pecan", "pistachio", "hazelnut",
        "macadamia", "brazil", "pine nut", "chestnut", "peanut", "nut butter",
        "mixed nut", "nuts", "nut",
    ],
    "egg": ["egg", "mayonnaise", "mayo", "albumin"],
    "shellfish": [
        "shrimp", "prawn", "crab", "lobster", "crawfish", "crayfish", "clam",
        "mussel", "oyster", "scallop", "squid", "octopus", "shellfish",
    ],
    "soy": ["soy", "soya", "tofu", "tempeh", "edamame", "miso", "tamari", "lecithin"],
}

# Terms that contain a keyword but are not the allergen (e.g. nutmeg is not a nut).
NEGATIONS: Dict[str, List[str]] = {
    "nut": ["nutmeg"],
}

# Always shown alongside dietary/allergy results.
CHECK_LABELS_NOTE = (
    "Always check product labels — ingredient lists can change or be incomplete."
)


def _normalize(name: str) -> str:
    return (name or "").strip().lower()


def _matches(ingredient_name: str, filter_key: str) -> bool:
    name = _normalize(ingredient_name)
    if not name:
        return False
    for keyword in KEYWORD_RULES.get(filter_key, []):
        if keyword in name:
            # e.g. "nutmeg" contains "nut" but is not a nut.
            if filter_key == "nut" and "nutmeg" in name and keyword in ("nut", "nuts"):
                continue
            return True
    return False


def check_ingredients(
    ingredients: Optional[List[object]],
    filters: Optional[List[str]],
    custom_exclude: Optional[List[str]] = None,
) -> List[dict]:
    """Return every dietary/allergy conflict for a list of ingredients.

    Each conflict is {"filter": str, "ingredient": str, "optional": bool}.
    Custom exclusion terms are reported under their own term as the filter.
    """
    active = [f for f in (filters or []) if f in DIETARY_FILTERS]
    custom = [c for c in (custom_exclude or []) if c and str(c).strip()]
    conflicts: List[dict] = []
    seen = set()
    for ing in ingredients or []:
        if isinstance(ing, dict):
            name = ing.get("name") or ""
            optional = bool(ing.get("optional"))
        else:
            name = getattr(ing, "name", "") or ""
            optional = bool(getattr(ing, "optional", False))
        if not name:
            continue
        matched = [f for f in active if _matches(name, f)]
        for term in custom:
            if str(term).strip().lower() in _normalize(name):
                matched.append(str(term).strip())
        for filter_key in matched:
            key = (filter_key, _normalize(name), optional)
            if key in seen:
                continue
            seen.add(key)
            conflicts.append(
                {"filter": filter_key, "ingredient": name, "optional": optional}
            )
    return conflicts


def has_conflicts(
    ingredients: Optional[List[object]],
    filters: Optional[List[str]],
    custom_exclude: Optional[List[str]] = None,
) -> bool:
    return bool(check_ingredients(ingredients, filters, custom_exclude))