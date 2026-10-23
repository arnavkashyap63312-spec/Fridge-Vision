from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.orm import Session
from typing import Optional, List
from datetime import datetime

from app.models.fridge import FridgeItemModel
from app.models.recipe import RecipeModel
from app.schemas.recipe import RecipeResponse, GeneratedRecipe
from app.core.database import get_db

from app.core.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)


# ---------------------------------------------------------------------
# ENDPOINT 1: GET /fridge-items (COMPLETED)
# Returns active items where is_consumed is False.
# ---------------------------------------------------------------------
@router.get("/recipes", response_model=List[RecipeResponse])
def get_inventory(db: Session = Depends(get_db)):
    all_recipes = db.query(RecipeModel).all()
    fridge_item_names = db.query(FridgeItemModel.item_name).filter(
        FridgeItemModel.is_consumed == False
    ).all()
    fridge_names = {
        name.strip().lower() for (name, ) in fridge_item_names
    }

    recipes = []
    for recipe in all_recipes:
        ingredient = [
            {**i, "in_fridge": i["name"].strip().lower() in fridge_names}
            for i in recipe.ingredients
        ]
        
        continue
    

    # Mark certain recipes as creatable

    return recipes

@router.get("/recipes", response_model=List[RecipeResponse])
def get_inventory(item_id: str, db: Session = Depends(get_db)):
    active_items = db.query(RecipeModel).filter(
        RecipeModel.id == item_id
    ).all()
    return active_items
# ---------------------------------------------------------------------
# ENDPOINT 2: POST /fridge-items (COMPLETED)
# Adds a new item from payload and generates backend fields.
# ---------------------------------------------------------------------
@router.post("/recipes", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def add_item(payload: RecipeModel, db: Session = Depends(get_db)):
    new_recipe = RecipeModel(
        recipe_name=payload.title,
        category=payload.category,
        ingredients=payload.ingredients
        prep_minutes=payload.prep_minutes
        image_url=payload.image_url,
        expiration_date=payload.expiration_date
        steps=payload.steps
    )
    db.add(new_recipe)
    db.commit()
    db.refresh(new_recipe)

    logger.info("Added %s (%s %s)", new_recipe.item_name, new_recipe.prep_minutes, new_recipe.ingredients)

    return new_recipe

# POST /scans

# ---------------------------------------------------------------------
# ENDPOINT 3: PUT /fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Update an existing item by ID.
# ---------------------------------------------------------------------
@router.put("/fridge-items/{item_id}", response_model=RecipeResponse)
def update_item(item_id: str, payload: RecipeModel, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == item_id
    ).first()

    if not db_recipe:
        logger.warning("Update failed: Recipe %s not found", item_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Item not found in the fridge"
        )

    # Update fields from incoming payload
    db_recipe.recipe_name = payload.recipe_name
    db_recipe.category = payload.category
    db_recipe.ingredients = payload.ingredients
    db_recipe.steps = payload.steps
    db_recipe.prep_minutes = payload.prep_minutes
    db_recipe.image_url = payload.image_url
    db_recipe.expiration_date = payload.expiration_date
    db_recipe.updated_at = datetime.now().isoformat()
    

    db.commit()
    db.refresh(db_recipe)

    

    return db_recipe

# ---------------------------------------------------------------------
# ENDPOINT 4: DELETE /fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Soft delete by setting is_consumed = True.
# ---------------------------------------------------------------------
@router.delete("/fridge-items/{item_id}")
def consume_item(item_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == item_id
    ).first()

    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found"
        )


    db.commit()
    logger.info("consumed item %s (%s)", item_id, db_recipe.item_name)

    return {"message": f"Successfully consumed {db_recipe.item_name}!"}