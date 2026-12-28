from datetime import date
from typing import List, Optional

from pydantic import BaseModel, Field, field_validator

from app.core.i18n import t
from app.schemas.fridge import FridgeItemResponse


def _required_iso_date(value: object, *, field: str) -> str:
    cleaned = str(value).strip() if value is not None else ""
    if not cleaned:
        raise ValueError(t("{field} is required.", field=field))
    try:
        return date.fromisoformat(cleaned).isoformat()
    except ValueError as exc:
        raise ValueError(t("{field} must be in YYYY-MM-DD format.", field=field)) from exc


def _optional_iso_date(value: object, *, field: str) -> Optional[str]:
    if value is None:
        return None
    cleaned = str(value).strip()
    if not cleaned:
        return None
    try:
        return date.fromisoformat(cleaned).isoformat()
    except ValueError as exc:
        raise ValueError(t("{field} must be in YYYY-MM-DD format.", field=field)) from exc


class EstimatePreviewItem(BaseModel):
    item_id: str = Field(min_length=1)
    added_date: Optional[str] = None

    @field_validator("item_id", mode="before")
    @classmethod
    def _clean_item_id(cls, value: object) -> str:
        cleaned = str(value).strip() if value is not None else ""
        if not cleaned:
            raise ValueError(t("item_id is required."))
        return cleaned

    @field_validator("added_date", mode="before")
    @classmethod
    def _clean_added_date(cls, value: object) -> Optional[str]:
        return _optional_iso_date(value, field="added_date")


class EstimatePreviewRequest(BaseModel):
    items: List[EstimatePreviewItem] = Field(min_length=1)


class EstimatePreviewResult(BaseModel):
    item_id: str
    expiration_date: Optional[str] = None
    expiration_is_estimated: bool = False
    foodkeeper_id: Optional[int] = None
    foodkeeper_name: Optional[str] = None
    foodkeeper_match_method: Optional[str] = None
    storage_note: Optional[str] = None
    has_match: bool = False
    no_match: bool = False


class EstimatePreviewResponse(BaseModel):
    items: List[EstimatePreviewResult]


class EstimateApplyItem(BaseModel):
    item_id: str
    added_date: str
    expiration_date: Optional[str] = None
    expiration_is_estimated: bool = False
    foodkeeper_id: Optional[int] = None
    foodkeeper_name: Optional[str] = Field(default=None, max_length=300)
    foodkeeper_match_method: Optional[str] = Field(default=None, max_length=20)
    storage_note: Optional[str] = Field(default=None, max_length=500)

    @field_validator("item_id", mode="before")
    @classmethod
    def _clean_item_id(cls, value: object) -> str:
        cleaned = str(value).strip() if value is not None else ""
        if not cleaned:
            raise ValueError(t("item_id is required."))
        return cleaned

    @field_validator("added_date", mode="before")
    @classmethod
    def _clean_added_date(cls, value: object) -> str:
        return _required_iso_date(value, field="added_date")

    @field_validator("expiration_date", mode="before")
    @classmethod
    def _clean_expiration_date(cls, value: object) -> Optional[str]:
        return _optional_iso_date(value, field="expiration_date")


class EstimateApplyRequest(BaseModel):
    items: List[EstimateApplyItem] = Field(min_length=1)


class EstimateApplyResponse(BaseModel):
    items: List[FridgeItemResponse]
    saved_count: int
    message: str
