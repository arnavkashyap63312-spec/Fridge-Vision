"""Deterministic dietary / allergy filtering for recipes.

Ingredient names are matched against keyword rules so we can flag recipes that
conflict with the user's diet or allergies without relying on the model. Matching
is intentionally conservative (when unsure, flag), and the UI always tells users
to double-check packaging labels.

This is a heuristics layer, not a guarantee: always verify with the manufacturer.
"""
from typing import Dict, List, Optional
import unicodedata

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

# Multilingual fallback keywords so allergy/diet checks still work when an
# ingredient arrives without a canonical English name (name_en).
_LOCALIZED_KEYWORDS: Dict[str, List[str]] = {
    "vegan": [
        "carne", "pollo", "cerdo", "cordero", "pavo", "tocino", "salchicha", "jamón",
        "pescado", "salmón", "atún", "camarón", "camarones", "marisco", "leche", "queso",
        "mantequilla", "crema", "yogur", "huevo", "huevos", "miel", "gelatina",
        "viande", "poulet", "porc", "agneau", "dinde", "lardons", "saucisse", "jambon",
        "poisson", "saumon", "thon", "crevette", "fruits de mer", "lait", "fromage",
        "beurre", "crème", "yaourt", "œuf", "œufs", "oeuf", "oeufs", "miel", "gélatine",
        "मांस", "चिकन", "मुर्गा", "सूअर", "मछली", "झींगा", "दूध", "पनीर", "मक्खन",
        "दही", "क्रीम", "अंडा", "अंडे", "शहद", "जिलेटिन",
        "肉", "鸡肉", "雞肉", "猪肉", "豬肉", "牛肉", "羊肉", "鱼", "魚", "虾", "蝦",
        "牛奶", "奶酪", "黄油", "黃油", "奶油", "酸奶", "鸡蛋", "雞蛋", "蛋", "蜂蜜",
    ],
    "vegetarian": [
        "carne", "pollo", "cerdo", "cordero", "pavo", "tocino", "salchicha", "jamón",
        "pescado", "salmón", "atún", "camarón", "camarones", "marisco",
        "viande", "poulet", "porc", "agneau", "dinde", "lardons", "saucisse", "jambon",
        "poisson", "saumon", "thon", "crevette", "fruits de mer",
        "मांस", "चिकन", "मुर्गा", "सूअर", "मछली", "झींगा",
        "肉", "鸡肉", "雞肉", "猪肉", "豬肉", "牛肉", "羊肉", "鱼", "魚", "虾", "蝦",
    ],
    "gluten-free": [
        "trigo", "pan", "pasta", "harina", "fideos", "cebada", "centeno", "cuscús",
        "tortilla", "cereal", "galleta", "pizza", "masa", "salsa de soja",
        "blé", "pain", "farine", "nouilles", "orge", "seigle", "couscous",
        "biscuit", "pâte", "sauce soja", "sauce de soja",
        "गेहूं", "गेहूँ", "रोटी", "पास्ता", "आटा", "जौ", "पिज्जा", "सॉस",
        "小麦", "麵包", "面包", "面条", "麵條", "面粉", "麵粉", "大麦", "黑麦", "饼干", "披萨", "醬油", "酱油",
    ],
    "dairy-free": [
        "leche", "queso", "mantequilla", "crema", "yogur", "ghee", "suero", "caseína",
        "nata", "lácteo", "lacteo",
        "lait", "fromage", "beurre", "crème", "yaourt", "lactosérum", "caséine",
        "laitier", "crème fraîche",
        "दूध", "पनीर", "मक्खन", "क्रीम", "दही", "घी", "छाछ",
        "牛奶", "奶酪", "黄油", "黃油", "奶油", "酸奶", "乳制品", "乳酪",
    ],
    "nut": [
        "almendra", "almendras", "anacardo", "anacardos", "nuez", "nueces", "pecana",
        "pistacho", "avellana", "pacana", "cacahuete", "maní", "mani", "crema de cacahuete",
        "amande", "amandes", "noix de cajou", "noix", "pistache", "noisette", "pacane",
        "cacahuète", "arachide", "beurre de cacahuète",
        "बादाम", "काजू", "अखरोट", "पिस्ता", "मूंगफली", "मूँगफली", "हेज़लनट",
        "杏仁", "腰果", "核桃", "开心果", "開心果", "榛子", "花生", "坚果", "堅果",
    ],
    "egg": [
        "huevo", "huevos", "mayonesa", "mayonesa", "albúmina", "clara de huevo",
        "oeuf", "oeufs", "œuf", "œufs", "mayonnaise", "albumen", "blanc d'oeuf",
        "अंडा", "अंडे", "अण्डा", "अण्डे", "मेयोनेज़", "मेयोनेज", "अंडे की सफेदी",
        "鸡蛋", "雞蛋", "蛋", "蛋黄酱", "蛋黃醬", "蛋白",
    ],
    "shellfish": [
        "camarón", "camarones", "gamba", "gambas", "cangrejo", "langosta", "almeja",
        "mejillón", "ostra", "vieira", "calamar", "pulpo", "marisco", "crustáceo",
        "crevette", "crevettes", "crabe", "homard", "palourde", "moule", "huître",
        "coquille saint-jacques", "calmar", "pieuvre", "fruits de mer", "crustacé",
        "झींगा", "झींगे", "केकड़ा", "केंकड़ा", "लॉब्स्टर", "सीप", "मसल", "ऑक्टोपस",
        "虾", "蝦", "螃蟹", "蟹", "龙虾", "龍蝦", "贝类", "貝類", "牡蛎", "牡蠣", "鱿鱼", "章鱼",
    ],
    "soy": [
        "soja", "tofu", "tempeh", "edamame", "miso", "tamari", "lecitina", "salsa de soja",
        "soya", "lécithine", "sauce soja", "sauce de soja",
        "सोया", "सोयाबीन", "टोफू", "मिसो", "टमारी", "लेसिथिन",
        "大豆", "酱油", "醬油", "豆腐", "味噌", "毛豆", "卵磷脂",
    ],
}

for _filter, _terms in _LOCALIZED_KEYWORDS.items():
    KEYWORD_RULES.setdefault(_filter, [])
    for _term in _terms:
        if _term not in KEYWORD_RULES[_filter]:
            KEYWORD_RULES[_filter].append(_term)

NEGATIONS_LOCALIZED: Dict[str, List[str]] = {
    "nut": ["nuez moscada", "muscade", "noix de muscade", "जायफल", "肉豆蔻"],
}

# Terms that contain a keyword but are not the allergen (e.g. nutmeg is not a nut).
NEGATIONS: Dict[str, List[str]] = {
    "nut": ["nutmeg"],
}

# Always shown alongside dietary/allergy results.
CHECK_LABELS_NOTE = (
    "Always check product labels — ingredient lists can change or be incomplete."
)


def _fold(name: str) -> str:
    raw = unicodedata.normalize("NFKD", (name or "").strip().lower())
    return "".join(ch for ch in raw if not unicodedata.combining(ch))


def _normalize(name: str) -> str:
    return _fold(name)


def _matches(ingredient_name: str, filter_key: str) -> bool:
    name = _normalize(ingredient_name)
    if not name:
        return False
    if filter_key in NEGATIONS_LOCALIZED:
        for negation in NEGATIONS_LOCALIZED[filter_key]:
            name = name.replace(_fold(negation), " ")
    for keyword in KEYWORD_RULES.get(filter_key, []):
        if _fold(keyword) in name:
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
            name_en = ing.get("name_en") or ""
            optional = bool(ing.get("optional"))
        else:
            name = getattr(ing, "name", "") or ""
            name_en = getattr(ing, "name_en", "") or ""
            optional = bool(getattr(ing, "optional", False))
        if not name and not name_en:
            continue
        if not name:
            name = name_en
        matched = [f for f in active if _matches(name, f) or (name_en and _matches(name_en, f))]
        for term in custom:
            tnorm = _fold(str(term).strip())
            if tnorm and (tnorm in _normalize(name) or (name_en and tnorm in _normalize(name_en))):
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