from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.orm import Session
from typing import List
from datetime import date, datetime

from app.core.database import get_db
from app.schemas.consume import ConsumeUndoSnapshot
from app.schemas.fridge import (
    FridgeItemResponse,
    FridgeItemPayload,
    ItemDeleteResponse,
    PackageSizePayload,
)
from app.schemas.spoilage import (
    SpoilageActionRequest,
    SpoilageActionResponse,
    SpoilageUndoResponse,
    SpoilageUndoSnapshot,
)
from app.models.fridge import FridgeItemModel
from app.services import estimation, spoilage, units
from app.core.i18n import t, apply_payload_language
from app.core.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


def _apply_new_item_payload(item: FridgeItemModel, payload: FridgeItemPayload) -> None:
    item.item_name = payload.item_name
    item.name_en = payload.name_en
    item.category = payload.category
    item.quantity = payload.quantity
    item.unit = payload.unit
    item.package_size_quantity = payload.package_size_quantity
    item.package_size_unit = payload.package_size_unit
    item.image_url = payload.image_url
    item.expiration_date = payload.expiration_date
    item.expiration_is_estimated = bool(
        payload.expiration_date and payload.expiration_is_estimated
    )
    item.icon_key = payload.icon_key
    item.storage_location = payload.storage_location
    # New items default to today's bought/stored date when the client omits
    # it. An explicit null means "unknown date"; ask the user instead of guessing.
    if "added_date" in payload.model_fields_set:
        item.added_date = payload.added_date
    else:
        item.added_date = date.today().isoformat()
    item.is_opened = payload.is_opened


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
    new_item = FridgeItemModel()
    _apply_new_item_payload(new_item, payload)
    if payload.recalculate_estimate or not new_item.expiration_date:
        estimation.apply_estimate_fields(new_item, allow_ai=False)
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
        item = FridgeItemModel()
        _apply_new_item_payload(item, payload)
        if payload.recalculate_estimate or not item.expiration_date:
            estimation.apply_estimate_fields(item, allow_ai=False)
        db.add(item)
        new_items.append(item)

    db.commit()
    for item in new_items:
        db.refresh(item)

    logger.info("Bulk added %d items", len(new_items))
    return new_items


# ---------------------------------------------------------------------
# ENDPOINT 3: PUT /fridge-items/{item_id}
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
            detail=t("Item not found in the fridge")
        )

    old_name = db_item.item_name
    old_category = db_item.category
    old_storage = db_item.storage_location or "fridge"
    old_added_date = db_item.added_date
    old_opened = bool(db_item.is_opened)
    old_expiration = db_item.expiration_date
    old_estimated = bool(db_item.expiration_is_estimated)

    # New fields have defaults so older API clients still work; preserve stored
    # values when a PUT omits them.
    fields_set = payload.model_fields_set
    next_storage = (
        payload.storage_location
        if "storage_location" in fields_set
        else old_storage
    )
    next_added_date = (
        payload.added_date if "added_date" in fields_set else old_added_date
    )
    next_opened = (
        bool(payload.is_opened) if "is_opened" in fields_set else old_opened
    )
    incoming_estimated = (
        bool(payload.expiration_is_estimated)
        if "expiration_is_estimated" in fields_set
        else old_estimated
    )
    wants_recalculate = bool(payload.recalculate_estimate)

    inputs_changed = (
        payload.item_name != old_name
        or payload.category != old_category
        or next_storage != old_storage
        or next_added_date != old_added_date
        or next_opened != old_opened
    )
    incoming_date = (
        payload.expiration_date
        if "expiration_date" in fields_set
        else old_expiration
    )
    details_changed = inputs_changed or (
        "expiration_date" in fields_set
        and payload.expiration_date != old_expiration
    )

    # Update editable fields from incoming payload.
    db_item.item_name = payload.item_name
    if "name_en" in fields_set:
        db_item.name_en = payload.name_en
    db_item.category = payload.category
    db_item.quantity = payload.quantity
    db_item.unit = payload.unit
    if "package_size_quantity" in fields_set:
        db_item.package_size_quantity = payload.package_size_quantity
    if "package_size_unit" in fields_set:
        db_item.package_size_unit = payload.package_size_unit
    db_item.image_url = payload.image_url
    db_item.icon_key = payload.icon_key
    db_item.storage_location = next_storage
    db_item.added_date = next_added_date
    db_item.is_opened = next_opened

    should_recalculate = wants_recalculate or incoming_date is None
    if (
        old_estimated
        and inputs_changed
        and incoming_date == old_expiration
    ):
        should_recalculate = True

    if should_recalculate:
        estimation.apply_estimate_fields(db_item, allow_ai=False)
    else:
        db_item.expiration_date = incoming_date
        if incoming_date == old_expiration:
            db_item.expiration_is_estimated = bool(
                incoming_date and incoming_estimated
            )
        else:
            # A date typed/changed by the user is a manual date, even if it
            # replaced an earlier FoodKeeper estimate.
            db_item.expiration_is_estimated = bool(
                incoming_date
                and incoming_estimated
                and not details_changed
            )
            if incoming_date and not db_item.expiration_is_estimated:
                db_item.foodkeeper_id = None
                db_item.foodkeeper_name = None
                db_item.foodkeeper_match_method = None
                db_item.storage_note = None

    if details_changed or should_recalculate:
        db_item.check_snoozed_date = None

    db_item.updated_at = datetime.now().isoformat()
    if db_item.quantity == 0:
        db_item.is_consumed = True

    db.commit()
    db.refresh(db_item)

    if db_item.is_consumed == True:
        logger.info("Item %s auto consumed (quantity 0)", item_id)
    else:
        logger.info("updated item %s (quantity=%s)", item_id, db_item.quantity)

    return db_item


# ---------------------------------------------------------------------
# ENDPOINT 3b: PATCH /fridge-items/{item_id}/package-size
# Save package size (e.g. 1 carton = 12 eggs) without touching other fields.
# ---------------------------------------------------------------------
@router.patch("/fridge-items/{item_id}/package-size", response_model=FridgeItemResponse)
def update_package_size(
    item_id: str,
    payload: PackageSizePayload,
    db: Session = Depends(get_db),
):
    db_item = db.query(FridgeItemModel).filter(FridgeItemModel.id == item_id).first()
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Item not found in the fridge"),
        )
    db_item.package_size_quantity = float(payload.package_size_quantity)
    db_item.package_size_unit = payload.package_size_unit.strip()
    db_item.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_item)
    logger.info(
        "Saved package size for %s: 1 %s = %g %s",
        db_item.item_name,
        db_item.unit,
        db_item.package_size_quantity,
        db_item.package_size_unit,
    )
    return db_item


# ---------------------------------------------------------------------
# Spoilage check actions ("Check this" workflow)
# ---------------------------------------------------------------------
@router.post(
    "/fridge-items/{item_id}/check-actions",
    response_model=SpoilageActionResponse,
)
def apply_spoilage_action(
    item_id: str,
    payload: SpoilageActionRequest,
    db: Session = Depends(get_db),
):
    db_item = db.query(FridgeItemModel).filter(
        FridgeItemModel.id == item_id
    ).first()
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Item not found in the fridge"),
        )

    before_consumed = bool(db_item.is_consumed)
    before_snooze = db_item.check_snoozed_date

    if payload.action == "keep_for_now":
        if before_consumed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=t("This item is no longer in your active inventory."),
            )
        high_risk, label = spoilage.classify_risk(
            db_item.item_name, db_item.category, db_item.foodkeeper_id, db_item.name_en
        )
        if high_risk:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=t(
                    "{name} is a high-risk food ({label}). Please throw it out instead of keeping it.",
                    name=db_item.item_name,
                    label=label or t("perishable"),
                ),
            )
        db_item.check_snoozed_date = date.today().isoformat()
        message = t("Kept {name} for now. We'll check again tomorrow.", name=db_item.item_name)
    else:
        if before_consumed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=t("This item is already marked as used or thrown out."),
            )
        db_item.is_consumed = True
        if payload.action == "throw_out":
            message = t("Marked {name} as thrown out.", name=db_item.item_name)
        else:
            message = t("Marked {name} as already used.", name=db_item.item_name)
        db_item.check_snoozed_date = None

    db_item.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_item)

    snapshot = SpoilageUndoSnapshot(
        item_id=db_item.id,
        is_consumed_before=before_consumed,
        is_consumed_after=bool(db_item.is_consumed),
        check_snoozed_date_before=before_snooze,
        check_snoozed_date_after=db_item.check_snoozed_date,
    )
    logger.info(
        "Spoilage action %s for %s (%s)",
        payload.action,
        db_item.id,
        db_item.item_name,
    )
    return SpoilageActionResponse(
        item=FridgeItemResponse.model_validate(db_item),
        undo=snapshot,
        message=message,
    )


@router.post(
    "/fridge-items/{item_id}/check-actions/undo",
    response_model=SpoilageUndoResponse,
)
def undo_spoilage_action(
    item_id: str,
    payload: SpoilageUndoSnapshot,
    db: Session = Depends(get_db),
):
    if payload.item_id != item_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Undo snapshot does not match this item."),
        )
    db_item = db.query(FridgeItemModel).filter(
        FridgeItemModel.id == item_id
    ).first()
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Item not found in the fridge"),
        )

    if bool(db_item.is_consumed) != bool(payload.is_consumed_after) or (
        db_item.check_snoozed_date or None
    ) != (payload.check_snoozed_date_after or None):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=t(
                "{name} changed after that action, so undo is no longer available.",
                name=db_item.item_name,
            ),
        )

    db_item.is_consumed = bool(payload.is_consumed_before)
    db_item.check_snoozed_date = payload.check_snoozed_date_before
    db_item.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_item)

    logger.info("Undid spoilage action for %s (%s)", db_item.id, db_item.item_name)
    return SpoilageUndoResponse(
        item=FridgeItemResponse.model_validate(db_item),
        message=t("Restored {name}.", name=db_item.item_name),
    )


# ---------------------------------------------------------------------
# ENDPOINT 4: DELETE /fridge-items/{item_id}
# Soft delete by setting is_consumed = True. Returns an undo snapshot so
# the app can offer "Undo" for every removal, including used-up items.
# ---------------------------------------------------------------------
@router.delete("/fridge-items/{item_id}", response_model=ItemDeleteResponse)
def consume_item(item_id: str, db: Session = Depends(get_db)):
    db_item = db.query(FridgeItemModel).filter(
        FridgeItemModel.id == item_id
    ).first()

    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Item not found in the fridge")
        )

    snapshot = ConsumeUndoSnapshot(
        item_id=db_item.id,
        quantity_before=units.clean_number(float(db_item.quantity), digits=6),
        is_consumed_before=bool(db_item.is_consumed),
        quantity_after=units.clean_number(float(db_item.quantity), digits=6),
        is_consumed_after=True,
    )

    # Perform soft delete
    db_item.is_consumed = True
    db_item.updated_at = datetime.now().isoformat()

    db.commit()
    db.refresh(db_item)

    logger.info("consumed item %s (%s)", item_id, db_item.item_name)

    return ItemDeleteResponse(
        item=FridgeItemResponse.model_validate(db_item),
        undo=snapshot,
        message=t("Removed {name} from your fridge.", name=db_item.item_name),
    )


@router.post(
    "/fridge-items/{item_id}/delete/undo",
    response_model=ItemDeleteResponse,
)
def undo_delete_item(item_id: str, payload: ConsumeUndoSnapshot, db: Session = Depends(get_db)):
    """Restore an item removed by DELETE /fridge-items/{item_id}."""
    if payload.item_id != item_id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Undo snapshot does not match this item."),
        )
    db_item = db.query(FridgeItemModel).filter(FridgeItemModel.id == item_id).first()
    if not db_item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Item not found in the fridge"),
        )
    if not bool(db_item.is_consumed) or abs(float(db_item.quantity) - float(payload.quantity_after)) > 0.0002:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=t(
                "{name} changed after that removal, so undo is no longer available.",
                name=db_item.item_name,
            ),
        )

    restored_quantity = max(0.0, float(payload.quantity_before))
    db_item.quantity = 0.0 if restored_quantity <= 1e-6 else restored_quantity
    db_item.is_consumed = db_item.quantity <= 0
    db_item.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_item)

    logger.info("Undid removal of item %s (%s)", item_id, db_item.item_name)
    return ItemDeleteResponse(
        item=FridgeItemResponse.model_validate(db_item),
        undo=payload,
        message=t("Restored {name}.", name=db_item.item_name),
    )
