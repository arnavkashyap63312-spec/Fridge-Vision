from pathlib import Path
from typing import List, Set
from datetime import datetime

from fastapi import APIRouter, HTTPException, status, Depends, File, UploadFile
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session

from app.models.fridge import FridgeItemModel
from app.models.recipe import RecipeModel
from app.schemas.recipe import (
    RecipeResponse,
    RecipeWithStatus,
    RecipePayload,
    RecipeSavePayload,
    RecipeRequest,
    GeneratedRecipe,
    RecipePhotoSearchResponse,
    RecipePhotoSelectPayload,
)
from app.services.ai_recipe import AIRecipeService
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
from app.core.logger import get_logger
from app.services import spoilage

router = APIRouter()
logger = get_logger(__name__)
ai_service = AIRecipeService()


def _annotate_recipe(recipe: RecipeModel, fridge_names: Set[str]) -> dict:
    ingredients = [
        {**i, "in_fridge": i["name"].strip().lower() in fridge_names}
        for i in recipe.ingredients
    ]
    can_make = all(i["in_fridge"] for i in ingredients if not i.get("optional"))
    return {**recipe.__dict__, "ingredients": ingredients, "can_make": can_make}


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
    fridge_names = _active_fridge_names(db)
    return [_annotate_recipe(recipe, fridge_names) for recipe in all_recipes]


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
            detail="Recipe not found in database",
        )
    return _annotate_recipe(db_recipe, _active_fridge_names(db))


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
            detail="Recipe not found in database",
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
            detail="Recipe not found in database",
        )
    db_recipe.is_saved = payload.is_saved
    db_recipe.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_recipe)
    logger.info("Recipe %s is_saved -> %s (user=%s)", recipe_id, db_recipe.is_saved, db_recipe.user_id)
    return _annotate_recipe(db_recipe, _active_fridge_names(db))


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
            detail="Recipe not found in database",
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
            detail="Recipe not found in database",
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
            detail="Photo not found on Pixabay.",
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
    return _annotate_recipe(db_recipe, _active_fridge_names(db))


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
            detail="Recipe not found in database",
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
    return _annotate_recipe(db_recipe, _active_fridge_names(db))


# ---------------------------------------------------------------------
# ENDPOINT 9: GET /recipe-images/{filename}
# Serve locally stored recipe photos.
# ---------------------------------------------------------------------
@router.get("/recipe-images/{filename}")
def get_recipe_image(filename: str):
    safe_name = Path(filename).name
    if safe_name != filename or ".." in safe_name:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid filename")
    path = (RECIPE_IMAGES_DIR / safe_name).resolve()
    if path.parent != RECIPE_IMAGES_DIR.resolve() or not path.is_file():
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Image not found")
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
            detail="Recipe not found in database",
        )

    # Clean up a locally stored recipe photo if one exists.
    remove_local_recipe_image(db_recipe.image_url)

    db.delete(db_recipe)
    db.commit()
    logger.info("Deleted recipe %s (%s)", recipe_id, db_recipe.title)
    return {"message": f"Successfully deleted {db_recipe.title}!"}


# ---------------------------------------------------------------------
# ENDPOINT 11: POST /recipes/generate
# ---------------------------------------------------------------------
@router.post("/recipes/generate", response_model=List[GeneratedRecipe])
def generate_recipes(request: RecipeRequest, db: Session = Depends(get_db)):
    fridge_items = _active_fridge_items(db)

    if not fridge_items:
        active_count = (
            db.query(FridgeItemModel)
            .filter(FridgeItemModel.is_consumed == False)
            .count()
        )
        logger.warning("Recipe generation failed: no usable, non-expired items.")
        detail = (
            "All active items are past their expiration date, so they were excluded "
            "from recipe suggestions. Add fresh items or update their details."
            if active_count
            else "Your fridge is empty, please add items before generating recipes."
        )
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=detail,
        )

    names = []
    for item in fridge_items:
        exp_note = f", expires {item.expiration_date}" if item.expiration_date else ""
        names.append(f"{item.item_name} ({item.quantity:g} {item.unit}{exp_note})")

    try:
        recipes = ai_service.generate_recipes(names, request)
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("recipe generation", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    logger.info("Successfully generated %d recipes.", len(recipes))
    return recipes
