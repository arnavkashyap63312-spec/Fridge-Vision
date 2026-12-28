from pydantic import BaseModel, Field, field_validator
from typing import List, Optional
from enum import Enum
from datetime import date

from app.core.i18n import t

ALLOWED_CATEGORIES = (
    "Dairy",
    "Produce",
    "Meat",
    "Bakery",
    "Pantry",
    "Beverage",
    "Other",
)

STORAGE_LOCATIONS = ("fridge", "freezer", "pantry")

_CATEGORY_LOOKUP = {c.lower(): c for c in ALLOWED_CATEGORIES}


def _normalize_storage_location(value: Optional[str]) -> str:
    cleaned = str(value or "").strip().lower()
    if not cleaned:
        return "fridge"
    if cleaned not in STORAGE_LOCATIONS:
        raise ValueError(t("storage_location must be one of fridge, freezer, pantry."))
    return cleaned


def _normalize_added_date(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = str(value).strip()
    if not cleaned:
        return None
    try:
        return date.fromisoformat(cleaned).isoformat()
    except ValueError as exc:
        raise ValueError(t("added_date must be in YYYY-MM-DD format.")) from exc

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
        raise ValueError(t("Category cannot be blank."))
    if cleaned.lower() == "string":
        raise ValueError(t("Invalid placeholder category 'string'."))
    # Normalize known categories; map unfamiliar categories (e.g. 'Frozen', 'Condiments') to 'Other'.
    return _CATEGORY_LOOKUP.get(cleaned.lower(), "Other")


# ScanType must be either a photo of fridge or receipt.
class ScanType(str, Enum):
    FRIDGE_PHOTO = "fridge_photo"
    RECEIPT = "receipt"


def _normalize_package_size_unit(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = str(value).strip()
    if not cleaned or cleaned.lower() == "string":
        return None
    return cleaned


def _normalize_package_size_quantity(value: Optional[float]) -> Optional[float]:
    if value is None or isinstance(value, bool):
        return None
    try:
        number = float(value)
    except (TypeError, ValueError):
        return None
    if number <= 0:
        return None
    return number


def _normalize_confidence(value: object) -> Optional[int]:
    if value is None or isinstance(value, bool):
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if num < 0 or num > 100:
        return None
    return int(round(num))


class PackageSizePayload(BaseModel):
    package_size_quantity: float = Field(..., gt=0)
    package_size_unit: str = Field(..., min_length=1)

    @field_validator("package_size_unit", mode="before")
    @classmethod
    def _clean_pkg_unit(cls, v: str) -> str:
        cleaned = str(v).strip() if v is not None else ""
        if not cleaned or cleaned.lower() == "string":
            raise ValueError(t("Package size unit cannot be blank."))
        return cleaned


# The FridgeItem extracted by AI vision must have name, category, quantity, unit,
# expiration date, whether that date was estimated, and an optional icon_key.
class ExtractedFridgeItem(BaseModel):
    item_name: str = Field(description="Normalized food item name in the user's language, e.g., 'Leche entera'")
    name_en: Optional[str] = Field(
        None,
        description=(
            "Canonical English food name for the same item (e.g. 'Whole Milk'). "
            "Always provide this even when item_name is in another language; it is "
            "used for matching, unit conversion, spoilage risk and allergy checks."
        ),
    )
    category: str = Field(
        description=(
            "Category from: Dairy, Produce, Meat, Bakery, Pantry, Beverage, Other. "
            "Use 'Other' if the item does not fit those categories."
        )
    )
    quantity: float = Field(description="Numeric quantity detected or estimated")
    unit: str = Field(description="Unit of measurement, e.g., gallons, lbs, items, cartons, oz")
    package_size_quantity: Optional[float] = Field(
        None,
        description=(
            "Contents per single unit when clearly printed on the packaging or receipt "
            "(e.g. 12 for a 12-count egg carton, 1 for a 1-gallon milk bottle, 20 for a 20-slice loaf). "
            "Leave null if not clearly shown; NEVER guess."
        ),
    )
    package_size_unit: Optional[str] = Field(
        None,
        description=(
            "Unit of package_size_quantity when clearly printed (e.g. 'eggs', 'gallon', 'oz', 'ml', 'slices', 'sticks'). "
            "Leave null if not clearly shown; NEVER guess."
        ),
    )
    expiration_date: Optional[str] = Field(
        None,
        description=(
            "Expiration date in YYYY-MM-DD format ONLY when the printed/best-by/sell-by "
            "date is clearly visible on the packaging. Otherwise leave null. Never estimate "
            "or invent a shelf-life date; the app calculates estimates from USDA FoodKeeper."
        ),
    )
    expiration_is_estimated: bool = Field(
        False,
        description=(
            "Always false for AI scans. AI must only return dates clearly printed on "
            "packaging; the app estimates missing dates separately from USDA FoodKeeper."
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
    confidence: Optional[int] = Field(
        None,
        description=(
            "Your own confidence score from 0 to 100 (integer) for how sure you are about "
            "this item's name, quantity, and unit. Leave null if you cannot provide a score."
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

    @field_validator("package_size_quantity", mode="before")
    @classmethod
    def _clean_pkg_qty(cls, v: Optional[float]) -> Optional[float]:
        return _normalize_package_size_quantity(v)

    @field_validator("package_size_unit", mode="before")
    @classmethod
    def _clean_pkg_unit(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_package_size_unit(v)

    @field_validator("confidence", mode="before")
    @classmethod
    def _clean_confidence(cls, v: object) -> Optional[int]:
        return _normalize_confidence(v)


# The ScanResult must be composed of the detected items and a short summary.
class VisionScanResult(BaseModel):
    detected_items: List[ExtractedFridgeItem]
    scan_summary: str = Field(description="A 1-sentence summary of what was parsed from the image")


class ScanPreviewResponse(BaseModel):
    scan_summary: str
    detected_items: List[ExtractedFridgeItem]


def is_valid_quantity(value: object) -> bool:
    """True only for a finite, strictly positive quantity."""
    if value is None or isinstance(value, bool):
        return False
    try:
        number = float(value)
    except (TypeError, ValueError):
        return False
    return number > 0


def _validate_quantity(value: object) -> float:
    if value is None or (isinstance(value, str) and not value.strip()):
        raise ValueError(t("Quantity is required and must be greater than 0."))
    try:
        number = float(value)
    except (TypeError, ValueError) as exc:
        raise ValueError(t("Quantity must be a number greater than 0.")) from exc
    if not number > 0 or number == float("inf") or number != number:
        raise ValueError(t("Quantity must be greater than 0."))
    return number


class FridgeItemPayload(BaseModel):
    item_name: str
    name_en: Optional[str] = None
    category: str
    quantity: float
    unit: str
    package_size_quantity: Optional[float] = None
    package_size_unit: Optional[str] = None
    image_url: Optional[str] = None
    expiration_date: Optional[str] = None
    expiration_is_estimated: bool = False
    icon_key: Optional[str] = None
    storage_location: str = "fridge"
    added_date: Optional[str] = None
    is_opened: bool = False
    recalculate_estimate: bool = False

    @field_validator("item_name", mode="before")
    @classmethod
    def _clean_item_name(cls, v: str) -> str:
        cleaned = str(v).strip() if v is not None else ""
        if not cleaned or cleaned.lower() == "string":
            raise ValueError(t("Item name must be a valid non-empty food name."))
        return cleaned

    @field_validator("quantity", mode="before")
    @classmethod
    def _clean_quantity(cls, v: object) -> float:
        return _validate_quantity(v)

    @field_validator("category", mode="before")
    @classmethod
    def _clean_category(cls, v: str) -> str:
        return validate_user_category(str(v) if v is not None else "")

    @field_validator("unit", mode="before")
    @classmethod
    def _clean_unit(cls, v: str) -> str:
        cleaned = str(v).strip() if v is not None else ""
        if not cleaned or cleaned.lower() == "string":
            raise ValueError(t("Unit must be a valid non-empty measurement unit."))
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
            raise ValueError(t("Invalid expiration date 'string'."))
        try:
            return date.fromisoformat(cleaned).isoformat()
        except ValueError as exc:
            raise ValueError(t("expiration_date must be in YYYY-MM-DD format.")) from exc

    @field_validator("icon_key", mode="before")
    @classmethod
    def _clean_icon_key(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_icon_key(v)

    @field_validator("package_size_quantity", mode="before")
    @classmethod
    def _clean_pkg_qty(cls, v: Optional[float]) -> Optional[float]:
        return _normalize_package_size_quantity(v)

    @field_validator("package_size_unit", mode="before")
    @classmethod
    def _clean_pkg_unit(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_package_size_unit(v)

    @field_validator("storage_location", mode="before")
    @classmethod
    def _clean_storage_location(cls, v: Optional[str]) -> str:
        return _normalize_storage_location(v)

    @field_validator("added_date", mode="before")
    @classmethod
    def _clean_added_date(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_added_date(v)

    @field_validator("package_size_quantity", mode="before")
    @classmethod
    def _clean_payload_pkg_qty(cls, v: Optional[float]) -> Optional[float]:
        return _normalize_package_size_quantity(v)

    @field_validator("package_size_unit", mode="before")
    @classmethod
    def _clean_payload_pkg_unit(cls, v: Optional[str]) -> Optional[str]:
        return _normalize_package_size_unit(v)


# Pydantic schema for outgoing API responses
class FridgeItemResponse(BaseModel):
    id: str
    user_id: str
    item_name: str
    name_en: Optional[str] = None
    category: str
    quantity: float
    unit: str
    package_size_quantity: Optional[float] = None
    package_size_unit: Optional[str] = None
    image_url: Optional[str] = None
    expiration_date: Optional[str] = None
    expiration_is_estimated: bool = False
    icon_key: Optional[str] = None
    storage_location: str = "fridge"
    added_date: Optional[str] = None
    is_opened: bool = False
    foodkeeper_id: Optional[int] = None
    foodkeeper_name: Optional[str] = None
    foodkeeper_match_method: Optional[str] = None
    storage_note: Optional[str] = None
    check_snoozed_date: Optional[str] = None
    needs_check: bool = False
    check_reason: Optional[str] = None
    is_high_risk: bool = False
    risk_label: Optional[str] = None
    is_consumed: bool
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True  # Allows Pydantic to read ORM model objects directly


class ItemDeleteResponse(BaseModel):
    item: FridgeItemResponse
    undo: "ConsumeUndoSnapshot"
    message: str


from app.schemas.consume import ConsumeUndoSnapshot  # noqa: E402

ItemDeleteResponse.model_rebuild()
