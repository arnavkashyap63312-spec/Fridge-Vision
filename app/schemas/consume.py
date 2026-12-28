from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field

MAX_CONSUME_TEXT_LENGTH = 600
MAX_CONSUME_UPDATES = 40


class ConsumeStatus(str, Enum):
    READY = "ready"
    NEEDS_CLARIFICATION = "needs_clarification"
    NEEDS_PACKAGE_SIZE = "needs_package_size"
    NOT_FOUND = "not_found"


class ConsumeAIEntry(BaseModel):
    """One food/drink mention returned by Gemini for the Consume review flow.

    Gemini ONLY reads what the user ate and the unit they mentioned.
    All arithmetic and unit conversion happens deterministically in Python.
    """

    spoken_text: str = Field(
        description="Short phrase from the user's message for this food or drink, e.g. '2 eggs'."
    )
    matched_item_id: Optional[str] = Field(
        default=None,
        description=(
            "The exact inventory item id that best matches this mention, or null if "
            "nothing in the inventory matches. Never invent an id."
        ),
    )
    consumed_quantity: Optional[float] = Field(
        default=None,
        description=(
            "Numeric amount the user ate in the unit they actually spoke (do NOT convert units "
            "and do NOT subtract from inventory). Null when vague or fractional (like 'half' or 'all')."
        ),
    )
    consumed_unit: Optional[str] = Field(
        default=None,
        description=(
            "The unit the user actually spoke (e.g. 'eggs', 'cups', 'tbsp', 'tsp', 'fl oz', "
            "'pints', 'quarts', 'gallons', 'ml', 'L', 'g', 'kg', 'oz', 'lb', 'slices', 'sticks', "
            "'cans', 'dozen', 'carton', 'bottle', 'loaf'). Null when not stated."
        ),
    )
    is_fraction: Optional[float] = Field(
        default=None,
        description=(
            "Fraction of the CURRENT inventory item consumed for relative phrases only: "
            "0.5 for 'half', 1.0 for 'all'/'the rest'/'whole', 0.25 for 'a quarter'. "
            "Otherwise null."
        ),
    )
    unsure: bool = Field(
        default=False,
        description=(
            "True ONLY when the amount is vague (e.g. 'some', 'a little', 'a splash', 'a few') "
            "or the mention is genuinely ambiguous. Do NOT set true just because units differ "
            "from the inventory unit — the app converts units in code."
        ),
    )
    clarification: Optional[str] = Field(
        default=None,
        description=(
            "One short, direct question for the user when unsure is true. Null when unsure is false."
        ),
    )
    alternative_item_ids: List[str] = Field(
        default_factory=list,
        description=(
            "Other plausible inventory item ids for the same mention, ordered by "
            "soonest expiration first. Empty when only one item is plausible."
        ),
    )


class ConsumeAIResult(BaseModel):
    entries: List[ConsumeAIEntry] = Field(
        default_factory=list,
        description=(
            "One entry per distinct food or drink mentioned by the user. Use one "
            "entry when the same inventory item is mentioned more than once."
        ),
    )
    summary: str = Field(
        default="",
        description="A short one-sentence recap of the matched foods or questions.",
    )


class ConsumeDishIngredientAI(BaseModel):
    name: str = Field(description="Ingredient name in the user's language, e.g. 'harina' or 'mozzarella'.")
    name_en: Optional[str] = Field(
        default=None,
        description=(
            "Canonical English ingredient name (e.g. 'flour' or 'mozzarella'). "
            "Always provide this even when name is in another language; it is used "
            "for fridge matching, unit conversion, density and allergy checks."
        ),
    )
    quantity: Optional[float] = Field(
        default=None,
        description=(
            "Amount of this ingredient for ONE serving/portion as a plain number "
            "(e.g. 30 for 30 g of flour per portion). Null when unknown."
        ),
    )
    unit: Optional[str] = Field(
        default=None,
        description="Unit for the quantity above, e.g. 'g', 'cups', 'slices', 'items'.",
    )
    optional: bool = Field(
        default=False,
        description="True for garnishes or nice-to-have extras.",
    )


class ConsumeDishAIResult(BaseModel):
    dish_name: str = Field(default="", description="The dish the user described, e.g. 'pizza'.")
    servings: Optional[float] = Field(
        default=None,
        description="Number of portions mentioned (e.g. 2 for '2 slices'). Null when unstated.",
    )
    ingredients: List[ConsumeDishIngredientAI] = Field(
        default_factory=list,
        description="Typical home-cooking ingredients for ONE portion of this dish.",
    )
    summary: str = Field(default="", description="One short sentence about the estimate.")


class ConsumePreviewRequest(BaseModel):
    text: str
    language: Optional[str] = None


class ConsumePreviewEntry(BaseModel):
    id: str
    spoken_text: str
    status: ConsumeStatus
    item_id: Optional[str] = None
    item_name: Optional[str] = None
    category: Optional[str] = None
    icon_key: Optional[str] = None
    unit: Optional[str] = None
    package_size_quantity: Optional[float] = None
    package_size_unit: Optional[str] = None
    quantity_before: Optional[float] = None
    requested_quantity: Optional[float] = None
    requested_unit: Optional[str] = None
    amount_consumed: Optional[float] = None
    quantity_after: Optional[float] = None
    display_unit: Optional[str] = None
    display_before: Optional[str] = None
    display_amount: Optional[str] = None
    display_after: Optional[str] = None
    needs_package_size: bool = False
    needs_conversion: bool = False
    suggested_package_unit: Optional[str] = None
    unsure: bool = False
    clarification: Optional[str] = None
    alternative_item_ids: List[str] = Field(default_factory=list)
    suggested_item_id: Optional[str] = None
    suggestion_reason: Optional[str] = None


class ConsumePreviewResponse(BaseModel):
    entries: List[ConsumePreviewEntry]


class ConsumeDishEstimateRequest(BaseModel):
    text: str
    origin: Optional[str] = None  # "fridge" | "elsewhere" (how the dish was sourced)
    language: Optional[str] = None


class ConsumeDishIngredientRow(BaseModel):
    """One editable ingredient estimate — nothing is applied until the user confirms."""

    name: str
    name_en: Optional[str] = None
    requested_quantity: Optional[float] = None
    requested_unit: Optional[str] = None
    optional: bool = False
    matched_item_id: Optional[str] = None
    matched_item_name: Optional[str] = None
    matched_item_unit: Optional[str] = None
    available_quantity: Optional[float] = None
    package_size_quantity: Optional[float] = None
    package_size_unit: Optional[str] = None
    amount_consumed: Optional[float] = None
    availability_status: str = "missing"
    status_message: Optional[str] = None
    needs_package_size: bool = False
    needs_conversion: bool = False
    suggested_package_unit: Optional[str] = None


class ConsumeDishEstimateResponse(BaseModel):
    dish_name: str
    servings: float
    source: str  # "saved_recipe" | "gemini_estimate"
    recipe_id: Optional[str] = None
    recipe_title: Optional[str] = None
    origin: Optional[str] = None
    reply: str
    ingredients: List[ConsumeDishIngredientRow]


class ConsumeCalculateRequest(BaseModel):
    """Deterministic recalculation request (no AI call)."""

    item_id: str
    requested_quantity: float
    requested_unit: str


class ConsumeCalculateResponse(BaseModel):
    status: ConsumeStatus
    item_id: str
    item_name: str
    item_unit: str
    package_size_quantity: Optional[float] = None
    package_size_unit: Optional[str] = None
    quantity_before: float
    amount_consumed: Optional[float] = None
    quantity_after: Optional[float] = None
    display_unit: Optional[str] = None
    display_before: Optional[str] = None
    display_amount: Optional[str] = None
    display_after: Optional[str] = None
    needs_package_size: bool = False
    needs_conversion: bool = False
    suggested_package_unit: Optional[str] = None
    message: Optional[str] = None


class ConsumeConfirmUpdate(BaseModel):
    item_id: str
    amount_consumed: float


class ConsumeConfirmRequest(BaseModel):
    updates: List[ConsumeConfirmUpdate]


class ConsumeUndoSnapshot(BaseModel):
    item_id: str
    quantity_before: float
    is_consumed_before: bool = False
    quantity_after: float
    is_consumed_after: bool = False


class ConsumeConfirmResponse(BaseModel):
    updated_items: List["FridgeItemResponse"]
    undo: List[ConsumeUndoSnapshot]


class ConsumeUndoRequest(BaseModel):
    snapshots: List[ConsumeUndoSnapshot]


class ConsumeUndoResponse(BaseModel):
    updated_items: List["FridgeItemResponse"]


# Imported after the models above to keep the public schema module easy to scan.
from app.schemas.fridge import FridgeItemResponse  # noqa: E402

ConsumeConfirmResponse.model_rebuild()
ConsumeUndoResponse.model_rebuild()
