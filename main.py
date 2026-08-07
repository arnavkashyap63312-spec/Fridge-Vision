from fastapi import FastAPI, HTTPException, status
from pydantic import BaseModel
from typing import Optional
import uuid
from datetime import datetime

app = FastAPI(title="Fridge-Vision API (Sprint 1 Mock)")

# =====================================================================
# PART 1: THE IN-MEMORY DATABASE
# =====================================================================
fake_fridge_db = [
    {
        "id": "550e8400-e29b-41d4-a716-446655440000",
        "user_id": "user-123",
        "item_name": "Milk",
        "category": "Dairy",
        "quantity": 1.0,
        "unit": "gallons",
        "image_url": "https://storage.example.com/milk.jpg",
        "is_consumed": False,
        "expiration_date": "2026-08-15",
        "created_at": "2026-08-01T10:00:00",
        "updated_at": "2026-08-01T10:00:00"
    },
    {
        "id": "550e8400-e29b-41d4-a716-446655440001",
        "user_id": "user-123",
        "item_name": "Cheese",
        "category": "Dairy",
        "quantity": 1.0,
        "unit": "gallons",
        "image_url": "https://storage.example.com/milk.jpg",
        "is_consumed": False,
        "expiration_date": "2026-08-15",
        "created_at": "2026-08-01T10:00:00",
        "updated_at": "2026-08-01T10:00:00"
    },
    {
        "id": "a1b2c3d4-e29b-41d4-a716-112233445566",
        "user_id": "user-123",
        "item_name": "Apple",
        "category": "Produce",
        "quantity": 3.0,
        "unit": "pieces",
        "image_url": "https://storage.example.com/apple.jpg",
        "is_consumed": True,  # Soft-deleted item
        "expiration_date": "2026-08-10",
        "created_at": "2026-07-28T10:00:00",
        "updated_at": "2026-07-29T15:30:00"
    }
]

# =====================================================================
# PART 2: PAYLOAD MODEL (PYDANTIC)
# =====================================================================
class FridgeItemPayload(BaseModel):
    item_name: str
    category: str
    quantity: float
    unit: str
    image_url: Optional[str] = None
    expiration_date: Optional[str] = None

# =====================================================================
# PART 3: THE ENDPOINTS
# =====================================================================

# ---------------------------------------------------------------------
# ENDPOINT 1: GET /api/v1/fridge-items (COMPLETED)
# Returns active items where is_consumed is False.
# ---------------------------------------------------------------------
@app.get("/api/v1/fridge-items")
def get_inventory(category: Optional[str] = None):
    active_items = []
    for item in fake_fridge_db:
        if category and item["category"] == category:
            active_items.append(item)
        elif item["is_consumed"] == False:
            active_items.append(item)
    return active_items

# ---------------------------------------------------------------------
# ENDPOINT 2: POST /api/v1/fridge-items (COMPLETED)
# Adds a new item from payload and generates backend fields.
# ---------------------------------------------------------------------
@app.post("/api/v1/fridge-items", status_code=status.HTTP_201_CREATED)
def add_item(payload: FridgeItemPayload):
    new_item = payload.model_dump()
    new_item["id"] = str(uuid.uuid4())
    new_item["user_id"] = "user-123"
    new_item["is_consumed"] = False

    current_time = datetime.now().isoformat()
    new_item["created_at"] = current_time
    new_item["updated_at"] = current_time

    fake_fridge_db.append(new_item)
    return {
        "id": new_item["id"],
        "message": f"Successfully added {new_item['item_name']}!"
    }

# ---------------------------------------------------------------------
# ENDPOINT 3: PUT /api/v1/fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Update an existing item by ID.
# ---------------------------------------------------------------------
@app.put("/api/v1/fridge-items/{item_id}")
def update_item(item_id: str, payload: FridgeItemPayload):
    for item in fake_fridge_db:
        if item["id"] == item_id:
            # Updating incoming payload fields
            item["item_name"] = payload.item_name
            item["category"] = payload.category
            item["quantity"] = payload.quantity
            item["unit"] = payload.unit
            item["image_url"] = payload.image_url
            item["expiration_date"] = payload.expiration_date

            # TODO 1: Update the item's "updated_at" timestamp using datetime.now().isoformat()
            item["updated_at"] = datetime.now().isoformat()

            # TODO 2: Return the updated item dictionary
            return item

    # TODO 3: If the loop ends without finding item_id, raise an HTTPException with status_code=404 and detail="Item not found in the fridge"
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Item not found in the fridge"
    )

# ---------------------------------------------------------------------
# ENDPOINT 4: DELETE /api/v1/fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Soft delete by setting is_consumed = True.
# ---------------------------------------------------------------------
@app.delete("/api/v1/fridge-items/{item_id}")
def consume_item(item_id: str):
    # TODO 1: Loop through fake_fridge_db
    for item in fake_fridge_db:

        # TODO 2: Check if item["id"] matches item_id
        if item["id"] == item_id:

            # TODO 3: Set item["is_consumed"] to True
            item["is_consumed"] = True

            # TODO 4: Update item["updated_at"] to datetime.now().isoformat()
            item["updated_at"] = datetime.now().isoformat()

            # TODO 5: Return a dictionary with key "message" confirming consumption
            return {"message": f"Successfully consumed {item['item_name']}!"}

    # TODO 6: Raise HTTPException with status_code=404 and detail="Item not found in the fridge"
    raise HTTPException(
        status_code=status.HTTP_404_NOT_FOUND,
        detail="Item not found in the fridge"
    )