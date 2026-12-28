from pathlib import Path
from types import SimpleNamespace
from typing import List, Optional, Set
from datetime import datetime

from fastapi import APIRouter, HTTPException, status, Depends, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.models.fridge import FridgeItemModel
from app.models.recipe import RecipeModel
from app.schemas.consume import ConsumeUndoSnapshot
from app.schemas.recipe import (
    RecipeCookChange,
    RecipeCookRequest,
    RecipeCookResponse,
    RecipeGenerateResponse,
    RecipeResponse,
    RecipeWithStatus,
    GeneratedRecipe,
    GeneratedRecipeWithStatus,
    RecipePayload,
    RecipeSavePayload,
    RecipeRequest,
    RecipeConflictRequest,
    IngredientCheckRequest,
    IngredientCheckResponse,
    RecipePhotoSearchResponse,
    RecipePhotoSelectPayload,
)
from app.services.ai_recipe import AIRecipeService
from app.services import dietary as dietary_service
from app.services.recipe_photo import (
    MAX_IMAGE_BYTES,
    PixabayError,
    PixabayNotConfiguredError,
    RECIPE_IMAGES_DIR,
    photo_service,
    remove_local_recipe_image,
)
from app.core.database import SessionLocal, get_db
from app.core.gemini import (
    GeminiCallError,
    gemini_error_response,
    log_gemini_failure,
)
from app.core.i18n import apply_payload_language, t
from app.core.logger import get_logger
from app.services import spoilage, units

router = APIRouter()
logger = get_logger(__name__)
ai_service = AIRecipeService()


def _fold_name(value: object) -> str:
    import unicodedata

    raw = unicodedata.normalize("NFKD", str(value or "").lower())
    return "".join(ch for ch in raw if not unicodedata.combining(ch)).strip()


def _prefer_sooner(existing: FridgeItemModel, candidate: FridgeItemModel) -> FridgeItemModel:
    e_exp = existing.expiration_date or "9999-12-31"
    i_exp = candidate.expiration_date or "9999-12-31"
    return candidate if i_exp < e_exp else existing


def _build_fridge_name_index(fridge_items: List[FridgeItemModel]) -> dict:
    by_name = {}
    for item in fridge_items:
        keys = {_fold_name(item.item_name)}
        canonical = getattr(item, "name_en", None)
        if canonical:
            keys.add(_fold_name(canonical))
        for key in keys:
            if not key:
                continue
            existing = by_name.get(key)
            by_name[key] = item if existing is None else _prefer_sooner(existing, item)
    return by_name


def _lookup_fridge_item(
    ing: dict, by_name: dict, fridge_items: List[FridgeItemModel]
) -> Optional[FridgeItemModel]:
    keys = [_fold_name(ing.get("name")), _fold_name(ing.get("name_en"))]
    for key in keys:
        if key and key in by_name:
            return by_name[key]
    # Token overlap fallback in either language, independent of word order.
    query_tokens = set()
    for key in keys:
        if key:
            query_tokens |= {tok for tok in key.replace("-", " ").split() if len(tok) >= 3}
    if not query_tokens:
        return None
    best = None
    best_score = 0
    for item in fridge_items:
        item_tokens = set()
        for candidate in (item.item_name, getattr(item, "name_en", None)):
            folded = _fold_name(candidate)
            item_tokens |= {tok for tok in folded.replace("-", " ").split() if len(tok) >= 3}
        score = len(item_tokens & query_tokens)
        if score > best_score:
            best, best_score = item, score
    return best


def _annotate_recipe(recipe: RecipeModel, fridge_items: List[FridgeItemModel]) -> dict:
    by_name = _build_fridge_name_index(fridge_items)

    ingredients = []
    for raw_ing in recipe.ingredients:
        ing = dict(raw_ing)
        matched = _lookup_fridge_item(ing, by_name, fridge_items)
        if matched is None:
            ingredients.append(
                {
                    **ing,
                    "in_fridge": False,
                    "enough": False,
                    "availability_status": "missing",
                    "matched_item_id": None,
                    "matched_item_name": None,
                    "matched_item_unit": None,
                    "available_quantity": None,
                    "package_size_quantity": None,
                    "package_size_unit": None,
                    "available_display": None,
                    "needed_display": None,
                    "after_display": None,
                    "amount_to_deduct": None,
                    "needs_package_size": False,
                    "needs_conversion": False,
                    "suggested_package_unit": None,
                    "status_message": t("Not in your fridge"),
                }
            )
            continue

        avail_primary, avail_secondary = units.format_inventory_display(
            matched.quantity,
            matched.unit,
            matched.package_size_quantity,
            matched.package_size_unit,
        )
        avail_display = (
            f"{avail_primary} ({avail_secondary})" if avail_secondary else avail_primary
        )

        ing_qty = ing.get("quantity")
        ing_unit = (ing.get("unit") or "").strip() or None
        if ing_qty is None or float(ing_qty) <= 0:
            ingredients.append(
                {
                    **ing,
                    "in_fridge": True,
                    "enough": None,
                    "availability_status": "unknown_amount",
                    "matched_item_id": matched.id,
                    "matched_item_name": matched.item_name,
                    "matched_item_unit": matched.unit,
                    "available_quantity": units.clean_number(matched.quantity, 6),
                    "package_size_quantity": matched.package_size_quantity,
                    "package_size_unit": matched.package_size_unit,
                    "available_display": avail_display,
                    "needed_display": None,
                    "after_display": None,
                    "amount_to_deduct": None,
                    "needs_package_size": False,
                    "needs_conversion": False,
                    "suggested_package_unit": None,
                    "status_message": t("Have {amount}", amount=avail_display),
                }
            )
            continue

        conv = units.convert_for_item(
            requested_qty=float(ing_qty),
            requested_unit=ing_unit or matched.unit,
            item_qty=float(matched.quantity),
            item_unit=matched.unit,
            item_name=matched.name_en or matched.item_name,
            package_size_qty=matched.package_size_quantity,
            package_size_unit=matched.package_size_unit,
            check_stock=True,
        )
        needed_label = conv.display_amount or units.fmt_quantity_unit(float(ing_qty), ing_unit or matched.unit)
        if conv.status == units.ConversionStatus.OK:
            ingredients.append(
                {
                    **ing,
                    "in_fridge": True,
                    "enough": True,
                    "availability_status": "enough",
                    "matched_item_id": matched.id,
                    "matched_item_name": matched.item_name,
                    "matched_item_unit": matched.unit,
                    "available_quantity": units.clean_number(matched.quantity, 6),
                    "package_size_quantity": matched.package_size_quantity,
                    "package_size_unit": matched.package_size_unit,
                    "available_display": conv.display_before or avail_display,
                    "needed_display": needed_label,
                    "after_display": conv.display_after,
                    "amount_to_deduct": conv.amount_in_item_unit,
                    "needs_package_size": False,
                    "needs_conversion": False,
                    "suggested_package_unit": None,
                    "status_message": t(
                        "Have enough ({before} → {after} left)",
                        before=conv.display_before or avail_display,
                        after=conv.display_after,
                    ),
                }
            )
        elif conv.status == units.ConversionStatus.EXCEEDS_STOCK:
            ingredients.append(
                {
                    **ing,
                    "in_fridge": True,
                    "enough": False,
                    "availability_status": "short",
                    "matched_item_id": matched.id,
                    "matched_item_name": matched.item_name,
                    "matched_item_unit": matched.unit,
                    "available_quantity": units.clean_number(matched.quantity, 6),
                    "package_size_quantity": matched.package_size_quantity,
                    "package_size_unit": matched.package_size_unit,
                    "available_display": conv.display_before or avail_display,
                    "needed_display": needed_label,
                    "after_display": None,
                    "amount_to_deduct": None,
                    "needs_package_size": False,
                    "needs_conversion": False,
                    "suggested_package_unit": None,
                    "status_message": conv.message
                    or t(
                        "Not enough ({available}, need {needed})",
                        available=avail_display,
                        needed=needed_label,
                    ),
                }
            )
        elif conv.status == units.ConversionStatus.NEEDS_PACKAGE_SIZE:
            ingredients.append(
                {
                    **ing,
                    "in_fridge": True,
                    "enough": None,
                    "availability_status": "needs_package_size",
                    "matched_item_id": matched.id,
                    "matched_item_name": matched.item_name,
                    "matched_item_unit": matched.unit,
                    "available_quantity": units.clean_number(matched.quantity, 6),
                    "package_size_quantity": matched.package_size_quantity,
                    "package_size_unit": matched.package_size_unit,
                    "available_display": avail_display,
                    "needed_display": needed_label,
                    "after_display": None,
                    "amount_to_deduct": None,
                    "needs_package_size": True,
                    "needs_conversion": False,
                    "suggested_package_unit": conv.suggested_package_unit,
                    "status_message": conv.message,
                }
            )
        else:
            ingredients.append(
                {
                    **ing,
                    "in_fridge": True,
                    "enough": None,
                    "availability_status": "needs_conversion",
                    "matched_item_id": matched.id,
                    "matched_item_name": matched.item_name,
                    "matched_item_unit": matched.unit,
                    "available_quantity": units.clean_number(matched.quantity, 6),
                    "package_size_quantity": matched.package_size_quantity,
                    "package_size_unit": matched.package_size_unit,
                    "available_display": avail_display,
                    "needed_display": needed_label,
                    "after_display": None,
                    "amount_to_deduct": None,
                    "needs_package_size": False,
                    "needs_conversion": True,
                    "suggested_package_unit": None,
                    "status_message": conv.message,
                }
            )

    can_make = all(
        i["in_fridge"] and i.get("enough") is not False
        for i in ingredients
        if not i.get("optional")
    )
    return {**recipe.__dict__, "ingredients": ingredients, "can_make": can_make}


def _annotate_generated(recipe: GeneratedRecipe, fridge_items: List[FridgeItemModel]) -> dict:
    """Attach fridge availability to a freshly generated recipe without saving it."""
    pseudo_recipe = SimpleNamespace(
        **recipe.model_dump(),
        image_url=None,
        image_credit_url=None,
        is_saved=False,
    )
    annotated = _annotate_recipe(pseudo_recipe, fridge_items)
    missing = [
        ingredient["name"]
        for ingredient in annotated["ingredients"]
        if not ingredient.get("optional")
        and (
            not ingredient.get("in_fridge")
            or ingredient.get("enough") is False
        )
    ]
    annotated["missing_ingredients"] = missing
    return annotated


def _build_generation_reply(
    recipes: List[dict],
    fridge_count: int,
) -> str:
    """Compose the 1-2 sentence reply shown after every generation."""
    if not recipes:
        return t("No recipes were generated — try describing what you feel like eating.")
    missing: List[str] = []
    titles_ready = 0
    for recipe in recipes:
        missing.extend(recipe.get("missing_ingredients") or [])
        if recipe.get("can_make"):
            titles_ready += 1
    plural = t("recipe") if len(recipes) == 1 else t("recipes")
    item_word = t("item") if fridge_count == 1 else t("items")
    first = t(
        "{count} {recipe_word} from your {fridge_count} fridge {item_word}",
        count=len(recipes),
        recipe_word=plural,
        fridge_count=fridge_count,
        item_word=item_word,
    )
    if titles_ready:
        first += t("; {count} use only what you already have", count=titles_ready)
    if missing:
        seen: List[str] = []
        for name in missing:
            if name not in seen:
                seen.append(name)
        first += t(
            ". Missing ingredients across these ideas: {names}{more}.",
            names=", ".join(seen[:8]),
            more=t(" and more") if len(seen) > 8 else "",
        )
    else:
        first += t(", with no missing ingredients.")
    return first


def _active_fridge_items(db: Session) -> List[FridgeItemModel]:
    """Active items that are not expired, so recipes never suggest expired food."""
    items = (
        db.query(FridgeItemModel)
        .filter(FridgeItemModel.is_consumed == False)
        .all()
    )
    return [item for item in items if not spoilage.is_expired(item)]


def _active_fridge_names(db: Session) -> Set[str]:
    return {item.item_name.strip().lower() for item in _active_fridge_items(db)}


def _ingredient_names(recipe: RecipeModel) -> List[str]:
    names: List[str] = []
    for ingredient in recipe.ingredients or []:
        if isinstance(ingredient, dict):
            name = str(ingredient.get("name") or "").strip()
            if name:
                names.append(name)
    return names


def _has_recipe_photo(recipe: RecipeModel) -> bool:
    url = (recipe.image_url or "").strip()
    if not url or url == "string":
        return False
    if url.startswith("/api/v1/recipe-images/"):
        filename = Path(url).name
        return (RECIPE_IMAGES_DIR / filename).is_file()
    return True


def _apply_pixabay_hit(db_recipe: RecipeModel, hit: dict) -> None:
    """Download a Pixabay hit into the local recipe image folder and update fields."""
    old_image_url = db_recipe.image_url
    image_url, _ = photo_service.download_photo(db_recipe.id, hit)
    db_recipe.image_url = image_url
    db_recipe.image_credit_url = photo_service.page_url_for_hit(hit)
    db_recipe.updated_at = datetime.now().isoformat()
    if old_image_url and old_image_url != image_url:
        remove_local_recipe_image(old_image_url)


def _try_auto_photo(db: Session, db_recipe: RecipeModel) -> None:
    """Best-effort Pixabay photo fetch for a newly saved recipe."""
    if _has_recipe_photo(db_recipe):
        return
    try:
        hit = photo_service.find_best_photo(db_recipe.title, _ingredient_names(db_recipe))
        if not hit:
            logger.info("No Pixabay photo found for recipe %s", db_recipe.id)
            return
        _apply_pixabay_hit(db_recipe, hit)
        db.commit()
        db.refresh(db_recipe)
    except PixabayNotConfiguredError as exc:
        logger.warning("Skipped automatic recipe photo for %s: %s", db_recipe.id, exc)
    except Exception as exc:
        db.rollback()
        logger.warning("Could not fetch automatic recipe photo for %s: %s", db_recipe.id, exc)
        try:
            db.refresh(db_recipe)
        except Exception:
            pass


def backfill_missing_recipe_photos() -> None:
    """Fetch photos once for existing recipes that currently have no photo."""
    db = SessionLocal()
    try:
        recipes = db.query(RecipeModel).order_by(RecipeModel.created_at.asc()).all()
        missing = [recipe for recipe in recipes if not _has_recipe_photo(recipe)]
        if not missing:
            return
        logger.info("Backfilling photos for %d recipe(s) without a photo", len(missing))
        for recipe in missing:
            try:
                hit = photo_service.find_best_photo(
                    recipe.title, _ingredient_names(recipe)
                )
                if not hit:
                    logger.info("No Pixabay photo found for recipe %s", recipe.id)
                    continue
                _apply_pixabay_hit(recipe, hit)
                db.commit()
                db.refresh(recipe)
                logger.info("Saved Pixabay photo for existing recipe %s", recipe.id)
            except PixabayNotConfiguredError as exc:
                db.rollback()
                logger.warning("Recipe photo backfill skipped: %s", exc)
                break
            except Exception as exc:
                db.rollback()
                logger.warning("Recipe photo backfill failed for %s: %s", recipe.id, exc)
    finally:
        db.close()


# ---------------------------------------------------------------------
# ENDPOINT 1: GET /recipes
# ---------------------------------------------------------------------
@router.get("/recipes", response_model=List[RecipeWithStatus])
def get_recipes(db: Session = Depends(get_db)):
    all_recipes = db.query(RecipeModel).order_by(RecipeModel.created_at.desc()).all()
    fridge_items = _active_fridge_items(db)
    return [_annotate_recipe(recipe, fridge_items) for recipe in all_recipes]


# ---------------------------------------------------------------------
# ENDPOINT 2: GET /recipes/{recipe_id}
# ---------------------------------------------------------------------
@router.get("/recipes/{recipe_id}", response_model=RecipeWithStatus)
def get_recipe(recipe_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        logger.warning("Get failed: Recipe %s not found", recipe_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )
    return _annotate_recipe(db_recipe, _active_fridge_items(db))


# ---------------------------------------------------------------------
# ENDPOINT 3: POST /recipes
# Newly saved recipes automatically get a free Pixabay photo when possible.
# ---------------------------------------------------------------------
@router.post("/recipes", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def add_recipe(payload: RecipePayload, db: Session = Depends(get_db)):
    new_recipe = RecipeModel(**payload.model_dump())
    db.add(new_recipe)
    db.commit()
    db.refresh(new_recipe)
    _try_auto_photo(db, new_recipe)
    logger.info("Added recipe %s (%s, saved=%s)", new_recipe.id, new_recipe.title, new_recipe.is_saved)
    return new_recipe


# ---------------------------------------------------------------------
# ENDPOINT 4: PUT /recipes/{recipe_id}
# ---------------------------------------------------------------------
@router.put("/recipes/{recipe_id}", response_model=RecipeResponse)
def update_recipe(recipe_id: str, payload: RecipePayload, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        logger.warning("Update failed: Recipe %s not found", recipe_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )

    old_image_url = db_recipe.image_url
    for field, value in payload.model_dump().items():
        setattr(db_recipe, field, value)
    image_changed = payload.image_url != old_image_url
    if image_changed:
        db_recipe.image_credit_url = None
    db_recipe.updated_at = datetime.now().isoformat()

    db.commit()
    db.refresh(db_recipe)
    if image_changed and old_image_url and old_image_url != payload.image_url:
        remove_local_recipe_image(old_image_url)
    logger.info("Updated recipe %s (%s)", recipe_id, db_recipe.title)
    return db_recipe


# ---------------------------------------------------------------------
# ENDPOINT 5: PATCH /recipes/{recipe_id}/save
# Persist saved/bookmarked status per user_id.
# ---------------------------------------------------------------------
@router.patch("/recipes/{recipe_id}/save", response_model=RecipeWithStatus)
def toggle_save_recipe(
    recipe_id: str,
    payload: RecipeSavePayload,
    db: Session = Depends(get_db),
):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )
    db_recipe.is_saved = payload.is_saved
    db_recipe.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_recipe)
    logger.info("Recipe %s is_saved -> %s (user=%s)", recipe_id, db_recipe.is_saved, db_recipe.user_id)
    return _annotate_recipe(db_recipe, _active_fridge_items(db))


# ---------------------------------------------------------------------
# ENDPOINT 6: GET /recipes/{recipe_id}/photo-options
# Search Pixabay using the recipe title, falling back to the main two
# ingredients, then the main ingredient alone. Returns up to 6 matches.
# ---------------------------------------------------------------------
@router.get("/recipes/{recipe_id}/photo-options", response_model=RecipePhotoSearchResponse)
def get_recipe_photo_options(recipe_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )

    try:
        query, hits = photo_service.search_for_recipe(
            db_recipe.title, _ingredient_names(db_recipe), per_page=6
        )
    except PixabayNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )
    except PixabayError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )

    return {
        "query": query,
        "photos": [photo_service.to_option(hit) for hit in hits[:6]],
    }


# ---------------------------------------------------------------------
# ENDPOINT 7: POST /recipes/{recipe_id}/photo
# Download the chosen Pixabay photo locally and save it in image_url.
# ---------------------------------------------------------------------
@router.post("/recipes/{recipe_id}/photo", response_model=RecipeWithStatus)
def choose_recipe_photo(
    recipe_id: str,
    payload: RecipePhotoSelectPayload,
    db: Session = Depends(get_db),
):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )

    try:
        hit = photo_service.get_photo_by_id(payload.photo_id)
    except PixabayNotConfiguredError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=str(exc),
        )
    except PixabayError as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )
    if not hit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Photo not found on Pixabay."),
        )

    try:
        _apply_pixabay_hit(db_recipe, hit)
    except PixabayError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=str(exc),
        )

    db.commit()
    db.refresh(db_recipe)
    return _annotate_recipe(db_recipe, _active_fridge_items(db))


# ---------------------------------------------------------------------
# ENDPOINT 8: POST /recipes/{recipe_id}/photo/upload
# Store a user-uploaded photo in the local recipe image folder.
# ---------------------------------------------------------------------
@router.post("/recipes/{recipe_id}/photo/upload", response_model=RecipeWithStatus)
def upload_recipe_photo(
    recipe_id: str,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )

    try:
        data = file.file.read(MAX_IMAGE_BYTES + 1)
    finally:
        file.file.close()

    try:
        image_url, _ = photo_service.save_uploaded_photo(
            db_recipe.id, data, file.content_type
        )
    except ValueError as exc:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=str(exc),
        )

    old_image_url = db_recipe.image_url
    db_recipe.image_url = image_url
    db_recipe.image_credit_url = None
    db_recipe.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_recipe)
    if old_image_url and old_image_url != image_url:
        remove_local_recipe_image(old_image_url)
    return _annotate_recipe(db_recipe, _active_fridge_items(db))


# ---------------------------------------------------------------------
# ENDPOINT 9: GET /recipe-images/{filename}
# Serve locally stored recipe photos.
# ---------------------------------------------------------------------
@router.get("/recipe-images/{filename}")
def get_recipe_image(filename: str):
    safe_name = Path(filename).name
    if safe_name != filename or ".." in safe_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=t("Invalid filename"))
    path = (RECIPE_IMAGES_DIR / safe_name).resolve()
    if path.parent != RECIPE_IMAGES_DIR.resolve() or not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=t("Image not found"))
    return FileResponse(path)


# ---------------------------------------------------------------------
# ENDPOINT 10: DELETE /recipes/{recipe_id}
# ---------------------------------------------------------------------
@router.delete("/recipes/{recipe_id}")
def delete_recipe(recipe_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        logger.warning("Delete failed: Recipe %s not found", recipe_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )

    # Clean up a locally stored recipe photo if one exists.
    remove_local_recipe_image(db_recipe.image_url)

    db.delete(db_recipe)
    db.commit()
    logger.info("Deleted recipe %s (%s)", recipe_id, db_recipe.title)
    return {"message": t("Successfully deleted {title}!", title=db_recipe.title)}


# ---------------------------------------------------------------------
# ENDPOINT 11: POST /recipes/generate
# ---------------------------------------------------------------------
@router.post("/recipes/generate", response_model=RecipeGenerateResponse)
def generate_recipes(request: RecipeRequest, db: Session = Depends(get_db)):
    apply_payload_language(getattr(request, "language", None))
    fridge_items = _active_fridge_items(db)

    if not fridge_items:
        active_count = (
            db.query(FridgeItemModel)
            .filter(FridgeItemModel.is_consumed == False)
            .count()
        )
        logger.warning("Recipe generation failed: no usable, non-expired items.")
        detail = (
            t(
                "All active items are past their expiration date, so they were excluded from recipe suggestions. Add fresh items or update their details."
            )
            if active_count
            else t("Your fridge is empty, please add items before generating recipes.")
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail,
        )

    names = []
    for item in fridge_items:
        exp_note = f", expires {item.expiration_date}" if item.expiration_date else ""
        english = ""
        if getattr(item, "name_en", None) and item.name_en.strip().lower() != item.item_name.strip().lower():
            english = f" [English: {item.name_en}]"
        names.append(f"{item.item_name} ({item.quantity:g} {item.unit}{exp_note}){english}")

    try:
        recipes = ai_service.generate_recipes(names, request)
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("recipe generation", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    logger.info("Successfully generated %d recipes.", len(recipes))
    annotated = [
        _annotate_generated(recipe, fridge_items) for recipe in recipes
    ]
    filters = request.dietary_filters or []
    custom_exclude = request.custom_exclude or []
    for recipe in annotated:
        # Authoritative code check so the UI can flag any recipe the model
        # slipped on, even though the prompt also asked for the filters.
        recipe["dietary_conflicts"] = dietary_service.check_ingredients(
            recipe.get("ingredients"), filters, custom_exclude
        )
    reply = _build_generation_reply(annotated, len(fridge_items))
    logger.info("Generation reply: %s", reply)
    return RecipeGenerateResponse(
        reply=reply,
        recipes=[GeneratedRecipeWithStatus.model_validate(recipe) for recipe in annotated],
    )


@router.post("/recipes/conflicts")
def check_recipe_conflicts(
    payload: RecipeConflictRequest, db: Session = Depends(get_db)
):
    """Flag saved recipes whose ingredients conflict with the given filters."""
    filters = payload.dietary_filters or []
    custom_exclude = payload.custom_exclude or []
    saved = (
        db.query(RecipeModel)
        .filter(RecipeModel.is_saved == True)  # noqa: E712
        .all()
    )
    conflicts = []
    for recipe in saved:
        matches = dietary_service.check_ingredients(
            recipe.ingredients, filters, custom_exclude
        )
        if matches:
            conflicts.append(
                {"recipe_id": recipe.id, "title": recipe.title, "conflicts": matches}
            )
    return {"conflicts": conflicts}


@router.post("/recipes/check-ingredients", response_model=IngredientCheckResponse)
def check_recipe_ingredient_list(payload: IngredientCheckRequest):
    """Check an arbitrary ingredient list against dietary/allergy filters."""
    conflicts = dietary_service.check_ingredients(
        payload.ingredients, payload.dietary_filters, payload.custom_exclude
    )
    return IngredientCheckResponse(conflicts=conflicts)


# ---------------------------------------------------------------------
# ENDPOINT 12: POST /recipes/{recipe_id}/cook
# Subtract recipe ingredients ONLY after the user confirms they cooked it.
# Returns undo snapshots compatible with POST /consume/undo.
# ---------------------------------------------------------------------
@router.post("/recipes/{recipe_id}/cook", response_model=RecipeCookResponse)
def cook_recipe(
    recipe_id: str,
    payload: RecipeCookRequest,
    db: Session = Depends(get_db),
):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=t("Recipe not found in database"),
        )

    if not payload.updates:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("No ingredients to subtract."),
        )

    totals = {}
    order = []
    for update in payload.updates:
        item_id = (update.item_id or "").strip()
        amount = float(update.amount_consumed)
        if not item_id or amount <= 0:
            continue
        if item_id not in totals:
            order.append(item_id)
            totals[item_id] = 0.0
        totals[item_id] += amount

    if not order:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("No valid ingredient amounts to subtract."),
        )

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
            detail=t("Some ingredients are no longer in your fridge. Refresh and try again."),
        )

    changes: List[RecipeCookChange] = []
    snapshots: List[ConsumeUndoSnapshot] = []
    for item_id in order:
        item = by_id[item_id]
        before = units.clean_number(float(item.quantity), digits=6)
        amount = units.clean_number(totals[item_id], digits=6)
        if amount > before + 1e-4:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=t(
                    "You only have {amount} of {name} left.",
                    amount=units.fmt_quantity_unit(before, item.unit),
                    name=item.item_name,
                ),
            )
        amount = min(amount, before)
        after = units.clean_number(max(0.0, before - amount), digits=6)
        if after <= 1e-5:
            after = 0.0

        before_primary, _ = units.format_inventory_display(
            before, item.unit, item.package_size_quantity, item.package_size_unit
        )
        after_primary, _ = units.format_inventory_display(
            after, item.unit, item.package_size_quantity, item.package_size_unit
        )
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
        changes.append(
            RecipeCookChange(
                item_id=item.id,
                item_name=item.item_name,
                unit=item.unit,
                quantity_before=before,
                quantity_after=after,
                display_before=before_primary,
                display_after=after_primary,
                removed=will_be_consumed,
            )
        )
        item.quantity = after
        item.is_consumed = will_be_consumed
        item.updated_at = datetime.now().isoformat()

    try:
        db.commit()
    except Exception:
        db.rollback()
        logger.error("Recipe cook failed to commit", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=t("Could not update your inventory. Nothing was changed."),
        )

    logger.info("Cooked recipe %s (%s): updated %d items", db_recipe.id, db_recipe.title, len(changes))
    return RecipeCookResponse(
        message=t(
            "Updated {count} {item_word} for {title}.",
            count=len(changes),
            item_word=t("item") if len(changes) == 1 else t("items"),
            title=db_recipe.title,
        ),
        changes=changes,
        undo=snapshots,
    )
