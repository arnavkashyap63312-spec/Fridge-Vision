from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field

MAX_CONSUME_TEXT_LENGTH = 600
MAX_CONSUME_UPDATES = 40


class ConsumeStatus(str, Enum):
    READY = "ready"
    NEEDS_CLARIFICATION = "needs_clarification"
    NOT_FOUND = "not_found"


class ConsumeAIEntry(BaseModel):
    """One food/drink mention returned by Gemini for the Consume review flow."""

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
    amount_consumed: Optional[float] = Field(
        default=None,
        description=(
            "Amount eaten expressed in the matched inventory item's unit. Null when "
            "the amount is vague, units cannot be converted confidently, or the "
            "amount exceeds what is available."
        ),
    )
    amount_remaining: Optional[float] = Field(
        default=None,
        description=(
            "Amount that will be left in the inventory after eating, equal to the "
            "inventory quantity minus amount_consumed. Null when unsure."
        ),
    )
    unsure: bool = Field(
        default=False,
        description=(
            "True when the amount is vague, units do not confidently match, stock "
            "would be exceeded, or the match/amount is otherwise uncertain. False "
            "when the amount and match are clear. Do not set true solely because "
            "several inventory items are plausible; pick the soonest-expiring one "
            "and list the others in alternative_item_ids."
        ),
    )
    clarification: Optional[str] = Field(
        default=None,
        description=(
            "One short, direct question for the user when unsure is true, including "
            "the available quantity/unit when useful. Null when unsure is false."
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


class ConsumePreviewRequest(BaseModel):
    text: str


class ConsumePreviewEntry(BaseModel):
    id: str
    spoken_text: str
    status: ConsumeStatus
    item_id: Optional[str] = None
    item_name: Optional[str] = None
    category: Optional[str] = None
    icon_key: Optional[str] = None
    unit: Optional[str] = None
    quantity_before: Optional[float] = None
    amount_consumed: Optional[float] = None
    quantity_after: Optional[float] = None
    unsure: bool = False
    clarification: Optional[str] = None
    alternative_item_ids: List[str] = Field(default_factory=list)
    suggested_item_id: Optional[str] = None
    suggestion_reason: Optional[str] = None


class ConsumePreviewResponse(BaseModel):
    entries: List[ConsumePreviewEntry]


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
