import math
import re
from datetime import datetime
from typing import Dict, List, Optional, Tuple

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.gemini import (
    GeminiCallError,
    gemini_error_response,
    log_gemini_failure,
)
from app.core.i18n import t, apply_payload_language
from app.core.logger import get_logger
from app.models.fridge import FridgeItemModel
from app.models.recipe import RecipeModel
from app.schemas.consume import (
    MAX_CONSUME_TEXT_LENGTH,
    MAX_CONSUME_UPDATES,
    ConsumeCalculateRequest,
    ConsumeCalculateResponse,
    ConsumeConfirmRequest,
    ConsumeConfirmResponse,
    ConsumeDishEstimateRequest,
    ConsumeDishEstimateResponse,
    ConsumeDishIngredientAI,
    ConsumeDishIngredientRow,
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


# ----------------------------------------------------------------------
# Dish consumption ("I ate 2 slices of pizza")
# ----------------------------------------------------------------------
_DISH_STOPWORDS = {
    "the", "a", "an", "of", "i", "ate", "had", "eaten", "some", "my",
    "with", "and", "for", "slices", "slice", "bowl", "bowls", "pieces",
    "piece", "plate", "plates", "serving", "servings",
}


def _tokens(value: str) -> set:
    return {
        token
        for token in re.split(r"[^a-z0-9]+", (value or "").lower())
        if len(token) >= 3 and token not in _DISH_STOPWORDS
    }


def _servings_from_text(text: str) -> float:
    match = re.search(r"\d+(?:\.\d+)?", text or "")
    if not match:
        return 1.0
    try:
        servings = float(match.group(0))
    except ValueError:
        return 1.0
    return min(max(servings, 1.0), 12.0)


def _find_saved_recipe(db: Session, text: str) -> Optional[RecipeModel]:
    """Pick the saved recipe whose title best matches the dish mention."""
    mention_tokens = _tokens(text)
    if not mention_tokens:
        return None
    recipes = db.query(RecipeModel).order_by(RecipeModel.updated_at.desc()).all()
    saved_first = sorted(recipes, key=lambda recipe: not bool(recipe.is_saved))
    best: Optional[RecipeModel] = None
    best_score = 0
    for recipe in saved_first:
        score = len(_tokens(recipe.title or "") & mention_tokens)
        if score > best_score:
            best, best_score = recipe, score
    return best if best_score >= 1 else None


def _recipe_ingredients_as_ai(recipe: RecipeModel) -> List[ConsumeDishIngredientAI]:
    rows: List[ConsumeDishIngredientAI] = []
    for raw in recipe.ingredients or []:
        if not isinstance(raw, dict):
            continue
        name = str(raw.get("name") or "").strip()
        if not name:
            continue
        quantity = raw.get("quantity")
        try:
            quantity = float(quantity) if quantity is not None else None
        except (TypeError, ValueError):
            quantity = None
        rows.append(
            ConsumeDishIngredientAI(
                name=name,
                name_en=str(raw.get("name_en") or "").strip() or None,
                quantity=quantity if quantity and quantity > 0 else None,
                unit=str(raw.get("unit") or "").strip() or None,
                optional=bool(raw.get("optional")),
            )
        )
    return rows


def _expiry_sort_key(item: FridgeItemModel) -> Tuple[str, str]:
    return (item.expiration_date or "9999-12-31", item.item_name.lower())


def _fold_text(value: str) -> str:
    import unicodedata

    raw = unicodedata.normalize("NFKD", str(value or "").lower())
    return "".join(ch for ch in raw if not unicodedata.combining(ch)).strip()


def _item_names(item: FridgeItemModel) -> List[str]:
    names = [_fold_text(item.item_name)]
    canonical = getattr(item, "name_en", None)
    if canonical:
        names.append(_fold_text(canonical))
    return [name for name in dict.fromkeys(names) if name]


def _match_inventory_item(
    name: str, items: List[FridgeItemModel], name_en: Optional[str] = None
) -> Optional[FridgeItemModel]:
    """Match an ingredient name (localized or canonical English) to a fridge item."""
    cleaned_names = [_fold_text(name)]
    if name_en:
        cleaned_names.append(_fold_text(name_en))
    cleaned_names = [cleaned for cleaned in dict.fromkeys(cleaned_names) if cleaned]
    if not cleaned_names:
        return None
    for item in items:
        if any(item_name in cleaned_names for item_name in _item_names(item)):
            return item
    name_tokens = set()
    for cleaned in cleaned_names:
        name_tokens |= _tokens(cleaned)
    best: Optional[FridgeItemModel] = None
    best_score = 0
    for item in items:
        item_tokens = set()
        for item_name in _item_names(item):
            item_tokens |= _tokens(item_name)
        score = len(item_tokens & name_tokens)
        if score > best_score:
            best, best_score = item, score
    if best is not None:
        return best
    # Fall back to substring matches ("sourdough bread" -> "Bread").
    matches = []
    for item in items:
        for item_name in _item_names(item):
            if any(cleaned in item_name or item_name in cleaned for cleaned in cleaned_names):
                matches.append(item)
                break
    return sorted(matches, key=_expiry_sort_key)[0] if matches else None


def _dish_ingredient_rows(
    ingredients: List[ConsumeDishIngredientAI],
    servings: float,
    items: List[FridgeItemModel],
) -> List[ConsumeDishIngredientRow]:
    rows: List[ConsumeDishIngredientRow] = []
    for ingredient in ingredients[:20]:
        requested_qty = None
        if ingredient.quantity is not None and ingredient.quantity > 0:
            requested_qty = units.clean_number(float(ingredient.quantity) * servings, digits=6)
        requested_unit = (ingredient.unit or "").strip() or None
        matched = _match_inventory_item(ingredient.name, items, ingredient.name_en)
        if matched is None:
            rows.append(
                ConsumeDishIngredientRow(
                    name=ingredient.name,
                    name_en=ingredient.name_en,
                    requested_quantity=requested_qty,
                    requested_unit=requested_unit,
                    optional=ingredient.optional,
                    availability_status="missing",
                    status_message=t("Not in your fridge"),
                )
            )
            continue

        if requested_qty is None:
            rows.append(
                ConsumeDishIngredientRow(
                    name=ingredient.name,
                    name_en=ingredient.name_en,
                    requested_quantity=None,
                    requested_unit=requested_unit or matched.unit,
                    optional=ingredient.optional,
                    matched_item_id=matched.id,
                    matched_item_name=matched.item_name,
                    matched_item_unit=matched.unit,
                    available_quantity=units.clean_number(float(matched.quantity), digits=6),
                    package_size_quantity=matched.package_size_quantity,
                    package_size_unit=matched.package_size_unit,
                    availability_status="unknown_amount",
                    status_message=t("Have {amount}", amount=units.fmt_quantity_unit(float(matched.quantity), matched.unit)),
                )
            )
            continue

        result = units.convert_for_item(
            requested_qty=requested_qty,
            requested_unit=requested_unit or matched.unit,
            item_qty=float(matched.quantity),
            item_unit=matched.unit,
            item_name=matched.name_en or matched.item_name,
            package_size_qty=matched.package_size_quantity,
            package_size_unit=matched.package_size_unit,
            check_stock=True,
        )
        base = dict(
            name=ingredient.name,
            name_en=ingredient.name_en,
            requested_quantity=requested_qty,
            requested_unit=requested_unit or matched.unit,
            optional=ingredient.optional,
            matched_item_id=matched.id,
            matched_item_name=matched.item_name,
            matched_item_unit=matched.unit,
            available_quantity=units.clean_number(float(matched.quantity), digits=6),
            package_size_quantity=matched.package_size_quantity,
            package_size_unit=matched.package_size_unit,
        )
        if result.status == units.ConversionStatus.OK:
            rows.append(
                ConsumeDishIngredientRow(
                    **base,
                    amount_consumed=result.amount_in_item_unit,
                    availability_status="enough",
                    status_message=result.message
                    or t(
                        "Will use {amount} of {item}",
                        amount=result.display_amount,
                        item=matched.item_name,
                    ),
                )
            )
        elif result.status == units.ConversionStatus.EXCEEDS_STOCK:
            rows.append(
                ConsumeDishIngredientRow(
                    **base,
                    availability_status="short",
                    status_message=result.message,
                )
            )
        elif result.status == units.ConversionStatus.NEEDS_PACKAGE_SIZE:
            rows.append(
                ConsumeDishIngredientRow(
                    **base,
                    availability_status="needs_package_size",
                    needs_package_size=True,
                    suggested_package_unit=result.suggested_package_unit,
                    status_message=result.message,
                )
            )
        else:
            rows.append(
                ConsumeDishIngredientRow(
                    **base,
                    availability_status="needs_conversion",
                    needs_conversion=True,
                    status_message=result.message,
                )
            )
    return rows


def _dish_reply(
    dish_name: str,
    servings: float,
    source: str,
    recipe_title: Optional[str],
    rows: List[ConsumeDishIngredientRow],
    origin: Optional[str] = None,
) -> str:
    matched = sum(1 for row in rows if row.matched_item_id)
    missing = [row.name for row in rows if not row.matched_item_id and not row.optional]
    origin_label = (
        t("your saved recipe “{title}”", title=recipe_title)
        if source == "saved_recipe"
        else t("a Gemini estimate")
    )
    serving_label = t("serving") if servings == 1 else t("servings")
    ingredient_label = t("ingredient") if len(rows) == 1 else t("ingredients")
    first = t(
        "“{dish}” for {servings} {serving_label} estimated from {origin}: {count} {ingredient_label}, {matched} matched to your fridge.",
        dish=dish_name,
        servings=f"{servings:g}",
        serving_label=serving_label,
        origin=origin_label,
        count=len(rows),
        ingredient_label=ingredient_label,
        matched=matched,
    )
    if missing:
        listed = ", ".join(missing[:6]) + (t(" and more") if len(missing) > 6 else "")
        if origin == "fridge":
            first += t(
                " Not in your fridge: {listed} — you said this was only from your fridge.",
                listed=listed,
            )
        elif origin == "elsewhere":
            first += t(
                " Not in your fridge: {listed} (assumed from elsewhere; only fridge items will be subtracted).",
                listed=listed,
            )
        else:
            first += t(" Not in your fridge: {listed}.", listed=listed)
    else:
        first += t(" Nothing changes until you confirm.")
    return first


@router.post("/consume/estimate-dish", response_model=ConsumeDishEstimateResponse)
def estimate_dish(payload: ConsumeDishEstimateRequest, db: Session = Depends(get_db)):
    """Estimate ingredients for a dish mention (saved recipe first, then Gemini).

    Read-only: the fridge is only updated when the user confirms rows through
    POST /consume/confirm.
    """
    apply_payload_language(getattr(payload, "language", None))
    text = " ".join((payload.text or "").split()).strip()
    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Tell us which dish you ate first."),
        )
    if len(text) > MAX_CONSUME_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Please keep your dish description under {max} characters.", max=MAX_CONSUME_TEXT_LENGTH),
        )

    origin = (payload.origin or "").strip().lower() or None
    if origin is not None and origin not in ("fridge", "elsewhere"):
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail=t("origin must be 'fridge' or 'elsewhere'."),
        )

    items = _active_items(db)
    recipe = _find_saved_recipe(db, text)
    if recipe is not None:
        ingredients = _recipe_ingredients_as_ai(recipe)
        if not ingredients:
            recipe = None
    source = "saved_recipe" if recipe is not None else "gemini_estimate"
    dish_name = ""
    if recipe is not None:
        dish_name = recipe.title or text
        servings = _servings_from_text(text)
        recipe_id: Optional[str] = recipe.id
        recipe_title: Optional[str] = recipe.title
    else:
        try:
            estimate = ai_service.estimate_dish(text, getattr(payload, "language", None))
        except GeminiCallError as exc:
            raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
        except Exception as exc:
            log_gemini_failure("consume dish estimate", exc)
            error_status, detail = gemini_error_response(exc)
            raise HTTPException(status_code=error_status, detail=detail) from exc
        dish_name = " ".join((estimate.dish_name or text).split())[:120]
        ingredients = estimate.ingredients
        ai_servings = estimate.servings
        servings = float(ai_servings) if ai_servings and ai_servings > 0 else _servings_from_text(text)
        servings = min(max(servings, 1.0), 12.0)
        recipe_id = None
        recipe_title = None

    rows = _dish_ingredient_rows(ingredients, servings, items)
    reply = _dish_reply(dish_name or text, servings, source, recipe_title, rows, origin)
    logger.info(
        "Dish estimate (%s, origin=%s): %d ingredients, %d matched",
        source,
        origin,
        len(rows),
        sum(1 for row in rows if row.matched_item_id),
    )
    return ConsumeDishEstimateResponse(
        dish_name=dish_name or text,
        servings=servings,
        source=source,
        recipe_id=recipe_id,
        recipe_title=recipe_title,
        origin=origin,
        reply=reply,
        ingredients=rows,
    )


@router.post("/consume/preview", response_model=ConsumePreviewResponse)
def preview_consume(payload: ConsumePreviewRequest, db: Session = Depends(get_db)):
    """Match a natural-language meal description to active inventory without saving anything."""
    apply_payload_language(getattr(payload, "language", None))
    text = " ".join((payload.text or "").split())
    if not text:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Tell us what you ate first."),
        )
    if len(text) > MAX_CONSUME_TEXT_LENGTH:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Please keep your meal description under {max} characters.", max=MAX_CONSUME_TEXT_LENGTH),
        )

    items = _active_items(db)
    if not items:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Your fridge is empty. Add items before recording what you ate."),
        )

    inventory = [_as_response(item) for item in items]
    try:
        raw = ai_service.analyze(text, inventory, getattr(payload, "language", None))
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
            detail=t("Item not found in your fridge."),
        )

    result = units.convert_for_item(
        requested_qty=payload.requested_quantity,
        requested_unit=payload.requested_unit,
        item_qty=item.quantity,
        item_unit=item.unit,
        item_name=item.name_en or item.item_name,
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
            detail=t("Add at least one valid amount before confirming."),
        )
    if len(payload.updates) > MAX_CONSUME_UPDATES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Too many items in one confirmation. Please split this into smaller updates."),
        )

    totals: Dict[str, float] = {}
    order: List[str] = []
    for update in payload.updates:
        item_id = (update.item_id or "").strip()
        amount = float(update.amount_consumed) if update.amount_consumed is not None else float("nan")
        if not item_id:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=t("Every confirmed update needs an item."),
            )
        if not math.isfinite(amount) or _round6(amount) <= 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=t("Each amount eaten must be greater than 0."),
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
            detail=t("Some items are no longer in your fridge. Refresh and match your meal again."),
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
                detail=t("{name} has no stock left. Refresh and try again.", name=item.item_name),
            )
        if amount > before + 1e-4:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=t(
                    "You only have {amount} {unit} of {name} left. Adjust the amount and try again.",
                    amount=units.clean_number(before, digits=4),
                    unit=item.unit,
                    name=item.item_name,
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
            detail=t("Could not update your inventory. Nothing was changed."),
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
            detail=t("There is nothing to undo."),
        )

    seen = set()
    for snapshot in payload.snapshots:
        item_id = (snapshot.item_id or "").strip()
        if not item_id or item_id in seen:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=t("Undo request contains an invalid or duplicate item."),
            )
        seen.add(item_id)

    item_ids = [snapshot.item_id.strip() for snapshot in payload.snapshots]
    items = db.query(FridgeItemModel).filter(FridgeItemModel.id.in_(item_ids)).all()
    by_id = {item.id: item for item in items}
    if any(item_id not in by_id for item_id in item_ids):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=t("Some items from that confirmation no longer exist, so undo is no longer available."),
        )

    for snapshot in payload.snapshots:
        item = by_id[snapshot.item_id.strip()]
        unchanged_quantity = abs(float(item.quantity) - float(snapshot.quantity_after)) <= 0.0002
        unchanged_consumed = bool(item.is_consumed) == bool(snapshot.is_consumed_after)
        if not unchanged_quantity or not unchanged_consumed:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=t(
                    "{name} changed after that confirmation, so undo is no longer available.",
                    name=item.item_name,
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
            detail=t("Could not undo that confirmation. Nothing was changed."),
        )
    for item in restored_items:
        db.refresh(item)

    logger.info("Consume undo restored %d item(s)", len(restored_items))
    return ConsumeUndoResponse(
        updated_items=[_as_response(item) for item in restored_items]
    )
