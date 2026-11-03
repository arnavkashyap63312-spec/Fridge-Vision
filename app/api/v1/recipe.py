from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from app.models.fridge import FridgeItemModel
from app.models.recipe import RecipeModel
from app.schemas.recipe import RecipeResponse, RecipePayload, RecipeWithStatus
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
        # single recipe: recipe
        ingredients = [
            {**i, "in_fridge": i["name"].strip().lower() in fridge_names}
            for i in recipe.ingredients
        # for all ingredients in the recipe, we take the ingredients that 
        # have names inside of the list of item names iin the fridge and
        # mark "in_fridge" as true, false otherwise
         ]
        can_make = all(i["in_fridge"] for i in ingredients if not i.get("optional"))
        recipes.append(
            {**recipe.__dict__, "ingredients": ingredients, "can_make": can_make}
        )
    
    return recipes

@router.get("/recipes/{item_id}", response_model=RecipeWithStatus)
def get_inventory(item_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == item_id
    ).first()

    if not db_recipe:
        logger.warning("Get failed: Recipe %s not found", item_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found in database"
        )

    fridge_item_names = db.query(FridgeItemModel.item_name).filter(
        FridgeItemModel.is_consumed == False
    ).all()
    fridge_names = {
        name.strip().lower() for (name, ) in fridge_item_names
    }

    ingredients = [
        {**i, "in_fridge": i["name"].strip().lower() in fridge_names}
        for i in db_recipe.ingredients]
    can_make = all(i["in_fridge"] for i in ingredients if not i.get("optional"))
    
    return {**db_recipe.__dict__,  "ingredients": ingredients, "can_make": can_make}

# ---------------------------------------------------------------------
# ENDPOINT 2: POST /fridge-items (COMPLETED)
# Adds a new item from payload and generates backend fields.
# ---------------------------------------------------------------------
@router.post("/recipes", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def add_item(payload: RecipePayload, db: Session = Depends(get_db)):
    new_recipe = RecipeModel(**payload.model_dump())
  
    db.add(new_recipe)
    db.commit()
    db.refresh(new_recipe)

    logger.info("Added %s (%s)", new_recipe.id, new_recipe.title)

    return new_recipe

# POST /scans

# ---------------------------------------------------------------------
# ENDPOINT 3: PUT /fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Update an existing item by ID.
# ---------------------------------------------------------------------
@router.put("/recipes/{item_id}", response_model=RecipeResponse)
def update_item(item_id: str, payload: RecipePayload, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == item_id
    ).first()

    if not db_recipe:
        logger.warning("Update failed: Recipe %s not found", item_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found in database"
        )

    # Update fields from incoming payload
    for field, value in payload.model_dump().items():
        setattr(db_recipe, field, value)
    db_recipe.updated_at = datetime.now().isoformat()

    db.commit()
    db.refresh(db_recipe)

    logger.info("Updated recipe %s (%s)", item_id, db_recipe.title)    

    return db_recipe

# ---------------------------------------------------------------------
# ENDPOINT 4: DELETE /fridge-items/{item_id} (ARNAV'S TASK)
# Goal: Soft delete by setting is_consumed = True.
# ---------------------------------------------------------------------
@router.delete("/recipes/{item_id}")
def consume_item(item_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == item_id
    ).first()

    if not db_recipe:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found"
        )

    db.delete(db_recipe)
    db.commit()
    logger.info("Deleted recipe %s (%s)", item_id, db_recipe.title)

    return {"message": f"Successfully deleted {db_recipe.title}!"}