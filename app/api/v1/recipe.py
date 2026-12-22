from pathlib import Path
from typing import List, Set
from datetime import datetime

from fastapi import APIRouter, HTTPException, status, Depends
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
)
from app.services.ai_recipe import AIRecipeService
from app.services.ai_image import RecipeImageService, RECIPE_IMAGES_DIR
from app.core.database import get_db
from app.core.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)
ai_service = AIRecipeService()
image_service = RecipeImageService()


def _annotate_recipe(recipe: RecipeModel, fridge_names: Set[str]) -> dict:
    ingredients = [
        {**i, "in_fridge": i["name"].strip().lower() in fridge_names}
        for i in recipe.ingredients
    ]
    can_make = all(i["in_fridge"] for i in ingredients if not i.get("optional"))
    return {**recipe.__dict__, "ingredients": ingredients, "can_make": can_make}


def _active_fridge_names(db: Session) -> Set[str]:
    fridge_item_names = (
        db.query(FridgeItemModel.item_name)
        .filter(FridgeItemModel.is_consumed == False)
        .all()
    )
    return {name.strip().lower() for (name,) in fridge_item_names}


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
# ---------------------------------------------------------------------
@router.post("/recipes", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def add_recipe(payload: RecipePayload, db: Session = Depends(get_db)):
    new_recipe = RecipeModel(**payload.model_dump())
    db.add(new_recipe)
    db.commit()
    db.refresh(new_recipe)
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

    for field, value in payload.model_dump().items():
        setattr(db_recipe, field, value)
    db_recipe.updated_at = datetime.now().isoformat()

    db.commit()
    db.refresh(db_recipe)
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
# ENDPOINT 6: POST /recipes/{recipe_id}/image
# Generates ONE image per library recipe via gemini-3.1-flash-lite-image,
# caches it on disk, stores image_url, and reuses it on subsequent calls.
# Does NOT automatically retry on failure.
# ---------------------------------------------------------------------
@router.post("/recipes/{recipe_id}/image", response_model=RecipeWithStatus)
def generate_recipe_image(recipe_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(RecipeModel.id == recipe_id).first()
    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found in database",
        )

    # Reuse existing image if already generated and still present on disk.
    if db_recipe.image_url and db_recipe.image_url.startswith("/api/v1/recipe-images/"):
        existing_name = Path(db_recipe.image_url).name
        if (RECIPE_IMAGES_DIR / existing_name).is_file():
            return _annotate_recipe(db_recipe, _active_fridge_names(db))
    elif db_recipe.image_url and db_recipe.image_url.startswith("http"):
        return _annotate_recipe(db_recipe, _active_fridge_names(db))

    ingredient_names = [i.get("name", "") for i in (db_recipe.ingredients or []) if i.get("name")]
    try:
        image_url, _ = image_service.generate_and_save(
            recipe_id=db_recipe.id,
            title=db_recipe.title,
            ingredients=ingredient_names,
            meal_type=db_recipe.meal_type,
        )
    except Exception as e:
        logger.error("Recipe image generation failed for %s: %s", recipe_id, e, exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Image generation failed: {str(e)}",
        )

    db_recipe.image_url = image_url
    db_recipe.updated_at = datetime.now().isoformat()
    db.commit()
    db.refresh(db_recipe)
    return _annotate_recipe(db_recipe, _active_fridge_names(db))


# ---------------------------------------------------------------------
# ENDPOINT 7: GET /recipe-images/{filename}
# Serve locally cached generated recipe images.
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
# ENDPOINT 8: DELETE /recipes/{recipe_id}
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

    # Clean up locally generated image file if one exists.
    if db_recipe.image_url and db_recipe.image_url.startswith("/api/v1/recipe-images/"):
        file_path = RECIPE_IMAGES_DIR / Path(db_recipe.image_url).name
        if file_path.is_file():
            try:
                file_path.unlink()
            except OSError:
                logger.warning("Failed to remove image file %s", file_path)

    db.delete(db_recipe)
    db.commit()
    logger.info("Deleted recipe %s (%s)", recipe_id, db_recipe.title)
    return {"message": f"Successfully deleted {db_recipe.title}!"}


# ---------------------------------------------------------------------
# ENDPOINT 9: POST /recipes/generate
# ---------------------------------------------------------------------
@router.post("/recipes/generate", response_model=List[GeneratedRecipe])
def generate_recipes(request: RecipeRequest, db: Session = Depends(get_db)):
    fridge_items = (
        db.query(FridgeItemModel)
        .filter(FridgeItemModel.is_consumed == False)
        .all()
    )

    if not fridge_items:
        logger.warning("Recipe generation failed: Fridge is empty.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your fridge is empty, please add items before generating recipes.",
        )

    names = []
    for item in fridge_items:
        exp_note = f", expires {item.expiration_date}" if item.expiration_date else ""
        names.append(f"{item.item_name} ({item.quantity:g} {item.unit}{exp_note})")

    try:
        recipes = ai_service.generate_recipes(names, request)
    except Exception as e:
        logger.error("Recipe generation failed", exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI call for recipe generation failed: {str(e)}",
        )

    logger.info("Successfully generated %d recipes.", len(recipes))
    return recipes
