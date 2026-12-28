from sqlalchemy import Column, String, Float, Boolean, Integer
from datetime import datetime
from typing import Optional
import uuid
from app.core.database import Base
from app.services import spoilage


class FridgeItemModel(Base):
    __tablename__ = "fridge_items"

    # Primary key stored as string UUID
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))

    # User ownership foreign key representation
    user_id = Column(String, default="user-123")

    # Item details
    item_name = Column(String, nullable=False)
    # Canonical English food name used for matching, unit density, spoilage
    # risk and allergy checks regardless of the UI language.
    name_en = Column(String, nullable=True)
    category = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    # Optional package size definition: "1 <unit> = <package_size_quantity> <package_size_unit>"
    # e.g. 1 carton = 12 eggs, 1 bottle = 1 gallon, 1 loaf = 20 slices
    package_size_quantity = Column(Float, nullable=True)
    package_size_unit = Column(String, nullable=True)
    image_url = Column(String, nullable=True)
    expiration_date = Column(String, nullable=True)
    expiration_is_estimated = Column(Boolean, default=False, nullable=False)
    icon_key = Column(String, nullable=True)

    # Storage/date inputs used for USDA FoodKeeper estimation.
    # Old rows start with added_date = NULL so the UI asks for the real date.
    storage_location = Column(String, nullable=False, default="fridge")
    added_date = Column(String, nullable=True)
    is_opened = Column(Boolean, nullable=False, default=False)

    # FoodKeeper match metadata/explanation (never a replacement for the date).
    foodkeeper_id = Column(Integer, nullable=True)
    foodkeeper_name = Column(String, nullable=True)
    foodkeeper_match_method = Column(String, nullable=True)
    storage_note = Column(String, nullable=True)

    # "Keep for now" suppresses the check card for the current day only.
    check_snoozed_date = Column(String, nullable=True)

    # Soft delete flag
    is_consumed = Column(Boolean, default=False)

    # Timestamps
    created_at = Column(String, default=lambda: datetime.now().isoformat())
    updated_at = Column(String, default=lambda: datetime.now().isoformat())

    @property
    def needs_check(self) -> bool:
        return spoilage.needs_check(self)

    @property
    def check_reason(self) -> Optional[str]:
        return spoilage.check_reason(self)

    @property
    def is_high_risk(self) -> bool:
        high_risk, _ = spoilage.classify_risk(
            self.item_name, self.category, self.foodkeeper_id, self.name_en
        )
        return high_risk

    @property
    def risk_label(self) -> Optional[str]:
        _, label = spoilage.classify_risk(
            self.item_name, self.category, self.foodkeeper_id, self.name_en
        )
        return label
