import math
from datetime import datetime
from typing import Dict, List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.gemini import (
    GeminiCallError,
    gemini_error_response,
    log_gemini_failure,
)
from app.core.logger import get_logger
from app.models.fridge import FridgeItemModel
from app.schemas.consume import (
    MAX_CONSUME_TEXT_LENGTH,
    MAX_CONSUME_UPDATES,
    ConsumeCalculateRequest,
    ConsumeCalculateResponse,
    ConsumeConfirmRequest,
    ConsumeConfirmResponse,
    ConsumePreviewRequest,
    ConsumePreviewResponse,
    ConsumeStatus,
    ConsumeUndoRequest,
    ConsumeUndoResponse,
    ConsumeUndoSnapshot,
)
from app.schemas.fridge import FridgeItemResponse
from app.services import units
from app.services.ai_consume import AIConsumeService, build_consume_preview

router = APIRouter()
logger = get_logger(__name__)
ai_service = AIConsumeService()

_EPSILON = 1e-5


def _round6(value: float) -> float:
    return units.clean_number(float(value), digits=6)


def _active_items(db: Session) -> List[FridgeItemModel]:
    return (
        db.query(FridgeItemModel)
        .filter(FridgeItemModel.is_consumed == False)
        .all()
    )


def _as_response(item: FridgeItemModel) -> FridgeItemResponse:
    return FridgeItemResponse.model_validate(item)


@router.post("/consume/preview", response_model=ConsumePreviewResponse)
def preview_consume(payload: ConsumePreviewRequest, db: Session = Depends(get_db)):
    """Match a natural-language meal description to active inventory without saving anything."""
    text = " ".join((payload.text or "").split())
    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Tell us what you ate first.",
        )
    if len(text) > MAX_CONSUME_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Please keep your meal description under {MAX_CONSUME_TEXT_LENGTH} characters.",
        )

    items = _active_items(db)
    if not items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your fridge is empty. Add items before recording what you ate.",
        )

    inventory = [_as_response(item) for item in items]
    try:
        raw = ai_service.analyze(text, inventory)
        entries = build_consume_preview(raw, inventory)
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("consume preview", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    logger.info(
        "Consume preview: %d entries (%s)",
        len(entries),
        ", ".join(f"{entry.status.value}:{entry.item_name or entry.spoken_text}" for entry in entries),
    )
    return ConsumePreviewResponse(entries=entries)


@router.post("/consume/calculate", response_model=ConsumeCalculateResponse)
def calculate_consume(payload: ConsumeCalculateRequest, db: Session = Depends(get_db)):
    """Pure deterministic unit conversion for a single item (no AI call)."""
    item = (
        db.query(FridgeItemModel)
        .filter(
            FridgeItemModel.id == payload.item_id.strip(),
            FridgeItemModel.is_consumed == False,
        )
        .first()
    )
    if not item:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found in your fridge.",
        )

    result = units.convert_for_item(
        requested_qty=payload.requested_quantity,
        requested_unit=payload.requested_unit,
        item_qty=item.quantity,
        item_unit=item.unit,
        item_name=item.item_name,
        package_size_qty=item.package_size_quantity,
        package_size_unit=item.package_size_unit,
        check_stock=True,
    )
    if result.status == units.ConversionStatus.OK:
        out_status = ConsumeStatus.READY
    elif result.status == units.ConversionStatus.NEEDS_PACKAGE_SIZE:
        out_status = ConsumeStatus.NEEDS_PACKAGE_SIZE
    else:
        out_status = ConsumeStatus.NEEDS_CLARIFICATION

    return ConsumeCalculateResponse(
        status=out_status,
        item_id=item.id,
        item_name=item.item_name,
        item_unit=item.unit,
        package_size_quantity=item.package_size_quantity,
        package_size_unit=item.package_size_unit,
        quantity_before=_round6(item.quantity),
        amount_consumed=result.amount_in_item_unit,
        quantity_after=result.quantity_after_item,
        display_unit=result.display_unit,
        display_before=result.display_before,
        display_amount=result.display_amount,
        display_after=result.display_after,
        needs_package_size=(result.status == units.ConversionStatus.NEEDS_PACKAGE_SIZE),
        needs_conversion=(result.status == units.ConversionStatus.NEEDS_CONVERSION),
        suggested_package_unit=result.suggested_package_unit,
        message=result.message,
    )


@router.post("/consume/confirm", response_model=ConsumeConfirmResponse)
def confirm_consume(payload: ConsumeConfirmRequest, db: Session = Depends(get_db)):
    """Apply all reviewed amounts atomically only after the user presses Confirm."""
    if not payload.updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Add at least one valid amount before confirming.",
        )
    if len(payload.updates) > MAX_CONSUME_UPDATES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Too many items in one confirmation. Please split this into smaller updates.",
        )

    totals: Dict[str, float] = {}
    order: List[str] = []
    for update in payload.updates:
        item_id = (update.item_id or "").strip()
        amount = float(update.amount_consumed) if update.amount_consumed is not None else float("nan")
        if not item_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Every confirmed update needs an item.",
            )
        if not math.isfinite(amount) or _round6(amount) <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Each amount eaten must be greater than 0.",
            )
        if item_id not in totals:
            order.append(item_id)
            totals[item_id] = 0.0
        totals[item_id] += amount

    items = (
        db.query(FridgeItemModel)
        .filter(
            FridgeItemModel.id.in_(order),
            FridgeItemModel.is_consumed == False,
        )
        .all()
    )
    by_id = {item.id: item for item in items}
    missing = [item_id for item_id in order if item_id not in by_id]
    if missing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Some items are no longer in your fridge. Refresh and match your meal again.",
        )

    updated_items: List[FridgeItemModel] = []
    snapshots: List[ConsumeUndoSnapshot] = []
    for item_id in order:
        item = by_id[item_id]
        before = _round6(item.quantity)
        amount = _round6(totals[item_id])
        if before <= 0:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=f"{item.item_name} has no stock left. Refresh and try again.",
            )
        if amount > before + 1e-4:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"You only have {before:g} {item.unit} of {item.item_name} left. "
                    "Adjust the amount and try again."
                ),
            )
        amount = min(amount, before)
        after = _round6(before - amount)
        if after <= _EPSILON:
            after = 0.0

        was_consumed = bool(item.is_consumed)
        will_be_consumed = after <= 0
        snapshots.append(
            ConsumeUndoSnapshot(
                item_id=item.id,
                quantity_before=before,
                is_consumed_before=was_consumed,
                quantity_after=after,
                is_consumed_after=will_be_consumed,
            )
        )
        item.quantity = after
        item.is_consumed = will_be_consumed
        item.updated_at = datetime.now().isoformat()
        updated_items.append(item)

    try:
        db.commit()
    except Exception:
        db.rollback()
        logger.error("Consume confirm failed to commit", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not update your inventory. Nothing was changed.",
        )
    for item in updated_items:
        db.refresh(item)

    logger.info(
        "Consume confirmed: %s",
        ", ".join(
            f"{snapshot.item_id}: {snapshot.quantity_before:g}->{snapshot.quantity_after:g}"
            for snapshot in snapshots
        ),
    )
    return ConsumeConfirmResponse(
        updated_items=[_as_response(item) for item in updated_items],
        undo=snapshots,
    )


@router.post("/consume/undo", response_model=ConsumeUndoResponse)
def undo_consume(payload: ConsumeUndoRequest, db: Session = Depends(get_db)):
    """Restore the quantities from a confirmation if those items have not changed since."""
    if not payload.snapshots:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="There is nothing to undo.",
        )

    seen = set()
    for snapshot in payload.snapshots:
        item_id = (snapshot.item_id or "").strip()
        if not item_id or item_id in seen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Undo request contains an invalid or duplicate item.",
            )
        seen.add(item_id)

    item_ids = [snapshot.item_id.strip() for snapshot in payload.snapshots]
    items = db.query(FridgeItemModel).filter(FridgeItemModel.id.in_(item_ids)).all()
    by_id = {item.id: item for item in items}
    if any(item_id not in by_id for item_id in item_ids):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Some items from that confirmation no longer exist, so undo is no longer available.",
        )

    for snapshot in payload.snapshots:
        item = by_id[snapshot.item_id.strip()]
        unchanged_quantity = abs(float(item.quantity) - float(snapshot.quantity_after)) <= 0.0002
        unchanged_consumed = bool(item.is_consumed) == bool(snapshot.is_consumed_after)
        if not unchanged_quantity or not unchanged_consumed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=(
                    f"{item.item_name} changed after that confirmation, so undo is no longer available."
                ),
            )

    restored_items: List[FridgeItemModel] = []
    for snapshot in payload.snapshots:
        item = by_id[snapshot.item_id.strip()]
        before = max(0.0, _round6(snapshot.quantity_before))
        item.quantity = 0.0 if before <= _EPSILON else before
        item.is_consumed = bool(snapshot.is_consumed_before) or item.quantity <= 0
        item.updated_at = datetime.now().isoformat()
        restored_items.append(item)

    try:
        db.commit()
    except Exception:
        db.rollback()
        logger.error("Consume undo failed to commit", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Could not undo that confirmation. Nothing was changed.",
        )
    for item in restored_items:
        db.refresh(item)

    logger.info("Consume undo restored %d item(s)", len(restored_items))
    return ConsumeUndoResponse(
        updated_items=[_as_response(item) for item in restored_items]
    )
