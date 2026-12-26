from typing import Literal, Optional

from pydantic import BaseModel

from app.schemas.fridge import FridgeItemResponse


SpoilageActionName = Literal["throw_out", "already_used", "keep_for_now"]


class SpoilageActionRequest(BaseModel):
    action: SpoilageActionName


class SpoilageUndoSnapshot(BaseModel):
    item_id: str
    is_consumed_before: bool
    is_consumed_after: bool
    check_snoozed_date_before: Optional[str] = None
    check_snoozed_date_after: Optional[str] = None


class SpoilageActionResponse(BaseModel):
    item: FridgeItemResponse
    undo: SpoilageUndoSnapshot
    message: str


class SpoilageUndoResponse(BaseModel):
    item: FridgeItemResponse
    message: str
