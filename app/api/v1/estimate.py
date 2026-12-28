"""Preview and save USDA FoodKeeper estimates for undated items.

Estimate tab previews never write to the database. Saving only applies to
active items that still have no expiration date, so saved/typed dates are
never overwritten.
"""

from concurrent.futures import ThreadPoolExecutor
from contextvars import copy_context
from datetime import date, datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.i18n import t
from app.core.logger import get_logger
from app.models.fridge import FridgeItemModel
from app.schemas.estimation import (
    EstimateApplyItem,
    EstimateApplyRequest,
    EstimateApplyResponse,
    EstimatePreviewRequest,
    EstimatePreviewResponse,
    EstimatePreviewResult,
)
from app.schemas.fridge import FridgeItemResponse
from app.services import estimation, foodkeeper

router = APIRouter()
logger = get_logger(__name__)


def _describe_overwrite(item: FridgeItemModel) -> str:
    return t(
        "{name} already has an expiration date saved. Estimate dates never overwrite a saved date.",
        name=item.item_name,
    )


def _load_active_items_for_estimate(
    db: Session, spec_ids: List[str]
) -> List[FridgeItemModel]:
    if len(set(spec_ids)) != len(spec_ids):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Each item can only appear once in an estimate request."),
        )

    rows = (
        db.query(FridgeItemModel)
        .filter(FridgeItemModel.id.in_(spec_ids))
        .all()
    )
    by_id = {row.id: row for row in rows}
    ordered: List[FridgeItemModel] = []
    for item_id in spec_ids:
        item = by_id.get(item_id)
        if item is None or item.is_consumed:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=t("Item not found in your active inventory."),
            )
        if item.expiration_date:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=_describe_overwrite(item),
            )
        ordered.append(item)
    return ordered


@router.post(
    "/fridge-items/estimate/preview",
    response_model=EstimatePreviewResponse,
)
def preview_estimates(
    payload: EstimatePreviewRequest,
    db: Session = Depends(get_db),
):
    """Compute estimates for the Estimate tab without changing the database."""
    spec_ids = [spec.item_id for spec in payload.items]
    items = _load_active_items_for_estimate(db, spec_ids)

    tasks = []
    for spec, item in zip(payload.items, items):
        # A date in the request (including null) wins; an omitted date falls
        # back to the stored bought/stored date.
        if "added_date" in spec.model_fields_set:
            added_date = spec.added_date
        else:
            added_date = item.added_date

        if added_date:
            added_date = date.fromisoformat(added_date).isoformat()

        tasks.append(
            {
                "item_name": item.item_name,
                "name_en": getattr(item, "name_en", None),
                "category": item.category,
                "added_date": added_date,
                "storage_location": item.storage_location or "fridge",
                "is_opened": bool(item.is_opened),
                "allow_ai": True,
            }
        )

    # AI name matching can be slow, so run the independent per-item lookups
    # concurrently instead of adding one request latency per item. Each task
    # gets a copy of the request context so localized notes keep the language.
    if len(tasks) <= 1:
        computed = [estimation.estimate_expiration(**task) for task in tasks]
    else:
        with ThreadPoolExecutor(
            max_workers=min(4, len(tasks)),
            thread_name_prefix="estimate",
        ) as pool:
            futures = [
                pool.submit(copy_context().run, estimation.estimate_expiration, **task)
                for task in tasks
            ]
            computed = [future.result() for future in futures]

    results: List[EstimatePreviewResult] = []
    for item, task, result in zip(items, tasks, computed):
        added_date = task["added_date"]
        has_match = result.get("foodkeeper_id") is not None
        no_match = bool(added_date) and not has_match
        results.append(
            EstimatePreviewResult(
                item_id=item.id,
                has_match=has_match,
                no_match=no_match,
                **result,
            )
        )

    logger.info("Previewed FoodKeeper estimates for %d item(s)", len(results))
    return EstimatePreviewResponse(items=results)


def _clean_storage_note(note: Optional[str]) -> Optional[str]:
    if note is None:
        return None
    cleaned = str(note).strip()
    return cleaned or None


@router.post(
    "/fridge-items/estimate",
    response_model=EstimateApplyResponse,
)
def apply_estimates(
    payload: EstimateApplyRequest,
    db: Session = Depends(get_db),
):
    """Save reviewed estimate-tab dates for items that still have no date."""
    spec_ids = [spec.item_id for spec in payload.items]
    items = _load_active_items_for_estimate(db, spec_ids)

    prepared = []
    # Validate the whole batch before changing any item.
    for spec, item in zip(payload.items, items):
        fields: dict = {}
        if spec.expiration_is_estimated:
            if not spec.expiration_date or spec.foodkeeper_id is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=t(
                        "An estimated date for {name} needs a USDA FoodKeeper match. Press Estimate again.",
                        name=item.item_name,
                    ),
                )
            entry = foodkeeper.entries_by_id().get(spec.foodkeeper_id)
            if entry is None:
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=t(
                        "That USDA FoodKeeper entry could not be found. Press Estimate again."
                    ),
                )
            method = "ai" if spec.foodkeeper_match_method == "ai" else "local"
            expected = estimation.estimate_for_entry(
                entry,
                added_date=spec.added_date,
                storage_location=item.storage_location or "fridge",
                is_opened=bool(item.is_opened),
                match_method=method,
            )
            if (
                not expected.get("expiration_is_estimated")
                or expected.get("expiration_date") != spec.expiration_date
            ):
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail=t(
                        "The estimated date for {name} is out of date. Press Estimate again.",
                        name=item.item_name,
                    ),
                )
            fields = {
                "expiration_date": expected["expiration_date"],
                "expiration_is_estimated": True,
                "foodkeeper_id": entry.id,
                "foodkeeper_name": entry.display_name,
                "foodkeeper_match_method": method,
                "storage_note": expected.get("storage_note"),
            }
        else:
            # Either a date typed by the user or a deliberate "No date".
            if spec.expiration_date:
                storage_note = None
            else:
                # No expiration date is being saved (the user removed an
                # estimate or chose "No date"). Re-derive the local FoodKeeper
                # match so a stale match-based note from a removed estimate is
                # cleared, while the "no match" notice is preserved. AI is
                # never used on save; this only reads the bundled dataset.
                has_match = (
                    foodkeeper.match_foodkeeper(
                        item.item_name,
                        item.category,
                        allow_ai=False,
                        name_en=getattr(item, "name_en", None),
                    )
                    is not None
                )
                storage_note = None if has_match else _clean_storage_note(spec.storage_note)
            fields = {
                "expiration_date": spec.expiration_date,
                "expiration_is_estimated": False,
                "foodkeeper_id": None,
                "foodkeeper_name": None,
                "foodkeeper_match_method": None,
                "storage_note": storage_note,
            }
        prepared.append((item, spec, fields))

    now = datetime.now().isoformat()
    for item, spec, fields in prepared:
        item.added_date = spec.added_date
        for field, value in fields.items():
            setattr(item, field, value)
        item.check_snoozed_date = None
        item.updated_at = now

    db.commit()
    for item, _, _ in prepared:
        db.refresh(item)

    saved_count = len(prepared)
    estimated_count = sum(
        1 for _, _, fields in prepared if fields["expiration_is_estimated"]
    )
    no_date_count = sum(
        1 for _, _, fields in prepared if not fields["expiration_date"]
    )
    item_word = t("item") if saved_count == 1 else t("items")
    message = t("Saved dates for {count} {item_word}.", count=saved_count, item_word=item_word)
    if estimated_count:
        message += " " + t(
            "{count} estimated from USDA FoodKeeper.", count=estimated_count
        )
    if no_date_count:
        message += " " + t("{count} left with no date.", count=no_date_count)

    logger.info(
        "Saved Estimate tab dates for %d item(s) (%d estimated, %d no date)",
        saved_count,
        estimated_count,
        no_date_count,
    )
    return EstimateApplyResponse(
        items=[FridgeItemResponse.model_validate(item) for item, _, _ in prepared],
        saved_count=saved_count,
        message=message,
    )
