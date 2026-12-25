from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
from enum import Enum
from datetime import date

ALLOWED_CATEGORIES = (
    "Dairy",
    "Produce",
    "Meat",
    "Bakery",
    "Pantry",
    "Beverage",
    "Other",
)

_CATEGORY_LOOKUP = {c.lower(): c for c in ALLOWED_CATEGORIES}

# Neutral icon keys (category fallbacks) and specific food icon keys.
# Matches local flat SVG assets in frontend/public/icons/food/<key>.svg.
FOOD_ICON_KEYS = (
    # Fruits & Produce
    "apple",
    "banana",
    "orange",
    "lemon",
    "strawberry",
    "blueberry",
    "grapes",
    "green_grapes",
    "avocado",
    "broccoli",
    "carrot",
    "potato",
    "tomato",
    "onion",
    "garlic",
    "lettuce",
    "corn",
    "cucumber",
    "pepper",
    "bell_pepper",
    "mushroom",
    "eggplant",
    "pea_pod",
    "sweet_potato",
    "beans",
    "green_apple",
    "pear",
    "peach",
    "watermelon",
    "pineapple",
    "mango",
    "kiwi",
    "coconut",
    "lime",
    "melon",
    "cherries",
    "zucchini",
    "green_onion",
    "brussels_sprouts",
    "cabbage",
    "cauliflower",
    "celery",
    "radish",
    "beet",
    "leek",
    "artichoke",
    "okra",
    "asparagus",
    "pumpkin",
    "ginger",
    "herbs",
    # Dairy & Eggs
    "milk",
    "cheese",
    "egg",
    "butter",
    "ice_cream",
    "yogurt",
    "sour_cream",
    # Meat & Seafood
    "chicken",
    "steak",
    "bacon",
    "fish",
    "shrimp",
    "sausage",
    "crab",
    "lobster",
    "squid",
    "octopus",
    "oyster",
    "deli_meat",
    # Bakery & Grains
    "bread",
    "bagel",
    "croissant",
    "rice",
    "pasta",
    "pretzel",
    "cookie",
    "pancakes",
    "baguette",
    "flatbread",
    "waffle",
    "grains",
    "doughnut",
    "muffin",
    "cake",
    "pie",
    # Pantry & Condiments
    "canned_food",
    "jar",
    "salt",
    "honey",
    "peanut",
    "olive",
    "chocolate",
    "candy",
    "popcorn",
    "sushi",
    "soup",
    "dumpling",
    "tofu",
    "sauce_bottle",
    "oil_bottle",
    "spice_jar",
    "seeds",
    "crackers",
    "granola_bar",
    "leftovers",
    "chips",
    "frozen_food",
    "pizza",
    "fries",
    # Beverages
    "juice",
    "coffee",
    "tea",
    "soda",
    "water",
    "wine",
    "beer",
    "bubble_tea",
    "beverage_box",
    # Neutral category fallbacks
    "category_dairy",
    "category_produce",
    "category_meat",
    "category_bakery",
    "category_pantry",
    "category_beverage",
    "category_other",
)

_ICON_KEY_SET = set(FOOD_ICON_KEYS)


def _normalize_date(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip()
    if not cleaned or cleaned.lower() == "string":
        return None
    try:
        parsed = date.fromisoformat(cleaned)
        return parsed.isoformat()
    except ValueError:
        return None


def _normalize_icon_key(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = value.strip().lower()
    if not cleaned or cleaned == "string" or cleaned not in _ICON_KEY_SET:
        return None
    return cleaned


def normalize_category_or_other(value: str) -> str:
    cleaned = (value or "").strip()
    if not cleaned or cleaned.lower() == "string":
        return "Other"
    return _CATEGORY_LOOKUP.get(cleaned.lower(), "Other")


def validate_user_category(value: str) -> str:
    cleaned = (value or "").strip()
    if not cleaned:
        raise ValueError("Category cannot be blank.")
    if cleaned.lower() == "string":
        raise ValueError("Invalid placeholder category 'string'.")
    # Normalize known categories; map unfamiliar categories (e.g. 'Frozen', 'Condiments') to 'Other'.
    return _CATEGORY_LOOKUP.get(cleaned.lower(), "Other")


# ScanType must be either a photo of fridge or receipt.
class ScanType(str, Enum):
    FRIDGE_PHOTO = "fridge_photo"
    RECEIPT = "receipt"


# The FridgeItem extracted by AI vision must have name, category, quantity, unit,
# expiration date, whether that date was estimated, and an optional icon_key.
class ExtractedFridgeItem(BaseModel):
    item_name: str = Field(description="Normalized food item name, e.g., 'Whole Milk'")
    category: str = Field(
        description=(
            "Category from: Dairy, Produce, Meat, Bakery, Pantry, Beverage, Other. "
            "Use 'Other' if the item does not fit those categories."
        )
    )
    quantity: float = Field(description="Numeric quantity detected or estimated")
    unit: str = Field(description="Unit of measurement, e.g., gallons, lbs, items, cartons, oz")
    expiration_date: Optional[str] = Field(
        None,
        description=(
            "Expiration date in YYYY-MM-DD format. Use the printed/best-by date if visible "
            "on packaging. Otherwise, estimate a realistic shelf-life date relative to today's "
            "date (err on the short side for perishables like produce, meat, dairy, and bakery). "
            "Only leave null for indefinite non-perishables (e.g. salt, pure honey)."
        ),
    )
    expiration_is_estimated: bool = Field(
        False,
        description=(
            "True ONLY when expiration_date was estimated by you based on typical shelf life. "
            "False when the expiration/best-by date was directly read from packaging or when "
            "expiration_date is null."
        ),
    )
    icon_key: Optional[str] = Field(
        None,
        description=(
            "Best matching food icon key from the provided icon list (e.g., 'egg', 'milk', "
            "'cheese', 'broccoli', 'potato'). Return null if no specific icon clearly matches — "
            "do not guess a misleading icon."
        ),
    )

    @field_validator("category", mode="before")
    @classmethod
    def _clean_category(cls, v: str) -> str:
        return normalize_category_or_other(str(v) if v is not None else "")

    @field_validator("expiration_date", mode="before")
    @classmethod
    def _clean_expiration_date(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_date(v)

    @field_validator("icon_key", mode="before")
    @classmethod
    def _clean_icon_key(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_icon_key(v)


# The ScanResult must be composed of the detected items and a short summary.
class VisionScanResult(BaseModel):
    detected_items: List[ExtractedFridgeItem]
    scan_summary: str = Field(description="A 1-sentence summary of what was parsed from the image")


class ScanPreviewResponse(BaseModel):
    scan_summary: str
    detected_items: List[ExtractedFridgeItem]


class FridgeItemPayload(BaseModel):
    item_name: str
    category: str
    quantity: float
    unit: str
    image_url: Optional[str] = None
    expiration_date: Optional[str] = None
    expiration_is_estimated: bool = False
    icon_key: Optional[str] = None

    @field_validator("item_name", mode="before")
    @classmethod
    def _clean_item_name(cls, v: str) -> str:
        cleaned = str(v).strip() if v is not None else ""
        if not cleaned or cleaned.lower() == "string":
            raise ValueError("Item name must be a valid non-empty food name.")
        return cleaned

    @field_validator("category", mode="before")
    @classmethod
    def _clean_category(cls, v: str) -> str:
        return validate_user_category(str(v) if v is not None else "")

    @field_validator("unit", mode="before")
    @classmethod
    def _clean_unit(cls, v: str) -> str:
        cleaned = str(v).strip() if v is not None else ""
        if not cleaned or cleaned.lower() == "string":
            raise ValueError("Unit must be a valid non-empty measurement unit.")
        return cleaned

    @field_validator("expiration_date", mode="before")
    @classmethod
    def _clean_expiration_date(cls, v: Optional[str]) -> Optional[str]:
        if v is None:
            return None
        cleaned = str(v).strip()
        if not cleaned:
            return None
        if cleaned.lower() == "string":
            raise ValueError("Invalid expiration date 'string'.")
        try:
            return date.fromisoformat(cleaned).isoformat()
        except ValueError as exc:
            raise ValueError("expiration_date must be in YYYY-MM-DD format.") from exc

    @field_validator("icon_key", mode="before")
    @classmethod
    def _clean_icon_key(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_icon_key(v)


# Pydantic schema for outgoing API responses
class FridgeItemResponse(BaseModel):
    id: str
    user_id: str
    item_name: str
    category: str
    quantity: float
    unit: str
    image_url: Optional[str] = None
    expiration_date: Optional[str] = None
    expiration_is_estimated: bool = False
    icon_key: Optional[str] = None
    is_consumed: bool
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True  # Allows Pydantic to read ORM model objects directly
