from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime

from app.core.database import get_db
from app.schemas.fridge import FridgeItemResponse, FridgeItemPayload
from app.models.fridge import FridgeItemModel
from app.core.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)

# ---------------------------------------------------------------------
# ENDPOINT 1: GET /fridge-items (COMPLETED)
# Returns active items where is_consumed is False.
# ---------------------------------------------------------------------
@router.get("/fridge-items", response_model=List[FridgeItemResponse])
def get_inventory(db: Session = Depends(get_db)):
    active_items = db.query(FridgeItemModel).filter(
        FridgeItemModel.is_consumed == False
    ).all()
    return active_items

# ---------------------------------------------------------------------
# ENDPOINT 2: POST /fridge-items (COMPLETED)
# Adds a new item from payload and generates backend fields.
# ---------------------------------------------------------------------
@router.post("/fridge-items", response_model=FridgeItemResponse, status_code=status.HTTP_201_CREATED)
def add_item(payload: FridgeItemPayload, db: Session = Depends(get_db)):
    new_item = FridgeItemModel(
        item_name=payload.item_name,
        category=payload.category,
        quantity=payload.quantity,
        unit=payload.unit,
        image_url=payload.image_url,
        expiration_date=payload.expiration_date,
        expiration_is_estimated=bool(payload.expiration_date and payload.expiration_is_estimated),
        icon_key=payload.icon_key,
    )
    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    logger.info("Added %s (%s %s)", new_item.item_name, new_item.quantity, new_item.unit)

    return new_item


@router.post("/fridge-items/bulk", response_model=List[FridgeItemResponse], status_code=status.HTTP_201_CREATED)
def add_items_bulk(payloads: List[FridgeItemPayload], db: Session = Depends(get_db)):
    if not payloads:
        return []
    new_items: List[FridgeItemModel] = []
    for payload in payloads:
        item = FridgeItemModel(
            item_name=payload.item_name,
            category=payload.category,
            quantity=payload.quantity,
            unit=payload.unit,
            image_url=payload.image_url,
            expiration_date=payload.expiration_date,
            expiration_is_estimated=bool(payload.expiration_date and payload.expiration_is_estimated),
            icon_key=payload.icon_key,
        )
        db.add(item)
        new_items.append(item)

    db.commit()
    for item in new_items:
        db.refresh(item)

    logger.info("Bulk added %d items", len(new_items))
    return new_items

# POST /scans

# ---------------------------------------------------------------------
# ENDPOINT 3: PUT /fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Update an existing item by ID.
# ---------------------------------------------------------------------
@router.put("/fridge-items/{item_id}", response_model=FridgeItemResponse)
def update_item(item_id: str, payload: FridgeItemPayload, db: Session = Depends(get_db)):
    db_item = db.query(FridgeItemModel).filter(
        FridgeItemModel.id == item_id
    ).first()

    if not db_item:
        logger.warning("Update failed: item %s not found", item_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found in the fridge"
        )

    # Update fields from incoming payload
    db_item.item_name = payload.item_name
    db_item.category = payload.category
    db_item.quantity = payload.quantity
    db_item.unit = payload.unit
    db_item.image_url = payload.image_url
    db_item.expiration_date = payload.expiration_date
    db_item.expiration_is_estimated = bool(payload.expiration_date and payload.expiration_is_estimated)
    db_item.icon_key = payload.icon_key
    db_item.updated_at = datetime.now().isoformat()
    if db_item.quantity == 0:
        db_item.is_consumed = True

    db.commit()
    db.refresh(db_item)

 # LOG TODO 3: Log at INFO that the item was updated. Include item_id and the new quantity.
       # If quantity hit 0 (db_item.is_consumed is now True), say it was auto-consumed instead.
       # Hint: if db_item.is_consumed: logger.info("Item %s auto-consumed (quantity 0)", item_id)
       #       else: logger.info("Updated item %s (quantity=%s)", item_id, db_item.quantity)
  
    if db_item.is_consumed == True:
        logger.info("Item %s auto consumed (quantity 0)", item_id)
    else:
        logger.info("updated item %s (quantity=%s)", item_id, db_item.quantity)
    

    return db_item

# ---------------------------------------------------------------------
# ENDPOINT 4: DELETE /fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Soft delete by setting is_consumed = True.
# ---------------------------------------------------------------------
@router.delete("/fridge-items/{item_id}")
def consume_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(FridgeItemModel).filter(
        FridgeItemModel.id == item_id
    ).first()

    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found in the fridge"
        )

    # Perform soft delete
    db_item.is_consumed = True
    db_item.updated_at = datetime.now().isoformat()

    db.commit()

    # LOG TODO 4: Log at INFO that the item was consumed. Include item_id and item_name.
    # Hint: logger.info("Consumed item %s (%s)", item_id, db_item.item_name)
    logger.info("consumed item %s (%s)", item_id, db_item.item_name)

    return {"message": f"Successfully consumed {db_item.item_name}!"}