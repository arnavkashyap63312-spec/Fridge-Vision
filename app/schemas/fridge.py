from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum

# image + instruction (INPUT)
# json (OUTPUT)

# ScanType must be either a photo of fridge or reciept.
class ScanType(str, Enum):
    FRIDGE_PHOTO = "fridge_photo"
    RECEIPT = "receipt"

# The FridgeItem that was recieved must have a name, category, quantity, unit, and expiration date.
class ExtractedFridgeItem(BaseModel):
    item_name: str = Field(description="Normalized food item name, e.g., 'Whole Milk'")
    category: str = Field(description="Category such as Dairy, Produce, Meat, Bakery, Pantry, Beverage")
    quantity: float = Field(description="Numeric quantity detected or estimated")
    unit: str = Field(description="Unit of measurement, e.g., gallons, lbs, items, cartons, oz")
    expiration_date: Optional[str] = Field(None, description="Estimated YYYY-MM-DD expiration date if detectable, else None")


# The ScanResult must be composed of the detected items and a short summary.
class VisionScanResult(BaseModel):
    detected_items: List[ExtractedFridgeItem]
    scan_summary: str = Field(description="A 1-sentence summary of what was parsed from the image")


class FridgeItemPayload(BaseModel):
    item_name: str
    category: str
    quantity: float
    unit: str
    image_url: Optional[str] = None
    expiration_date: Optional[str] = None

# Pydantic schema for outgoing API responses
class FridgeItemResponse(FridgeItemPayload):
    id: str
    user_id: str
    is_consumed: bool
    created_at: str
    updated_at: str

    class Config:
        from_attributes = True  # Allows Pydantic to read ORM model objects directly