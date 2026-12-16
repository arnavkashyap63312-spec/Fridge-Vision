from fastapi import APIRouter, HTTPException, status, Depends
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from app.models.fridge import FridgeItemModel
from app.models.recipe import RecipeModel
from app.schemas.recipe import RecipeResponse, RecipeWithStatus, RecipePayload, RecipeRequest, GeneratedRecipe
from app.services.ai_recipe import AIRecipeService
from app.core.database import get_db

from app.core.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)
ai_service = AIRecipeService()


# ---------------------------------------------------------------------
# ENDPOINT 1: GET /recipes
# Returns EVERY recipe. Each ingredient gets in_fridge and each recipe gets
# can_make, so the frontend's "can make" button just filters on can_make.
# ---------------------------------------------------------------------
@router.get("/recipes", response_model=List[RecipeWithStatus])
def get_recipes(db: Session = Depends(get_db)):
    all_recipes = db.query(RecipeModel).all()
    fridge_item_names = db.query(FridgeItemModel.item_name).filter(
        FridgeItemModel.is_consumed == False
    ).all()
    fridge_names = {
        name.strip().lower() for (name, ) in fridge_item_names
    }

    recipes = []
    for recipe in all_recipes:
        # for all ingredients in the recipe, we take the ingredients that
        # have names inside of the list of item names in the fridge and
        # mark "in_fridge" as true, false otherwise
        # ponytail: exact case-insensitive name match, ignores quantity. Add fuzzy/quantity checks if it matters.
        ingredients = [
            {**i, "in_fridge": i["name"].strip().lower() in fridge_names}
            for i in recipe.ingredients
        ]
        can_make = all(i["in_fridge"] for i in ingredients if not i.get("optional"))
        recipes.append(
            {**recipe.__dict__, "ingredients": ingredients, "can_make": can_make}
        )

    return recipes

# ---------------------------------------------------------------------
# ENDPOINT 2: GET /recipes/{recipe_id}
# Same thing as above but for a single recipe.
# ---------------------------------------------------------------------
@router.get("/recipes/{recipe_id}", response_model=RecipeWithStatus)
def get_recipe(recipe_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == recipe_id
    ).first()

    if not db_recipe:
        logger.warning("Get failed: Recipe %s not found", recipe_id)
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
        for i in db_recipe.ingredients
    ]
    can_make = all(i["in_fridge"] for i in ingredients if not i.get("optional"))

    return {**db_recipe.__dict__, "ingredients": ingredients, "can_make": can_make}

# ---------------------------------------------------------------------
# ENDPOINT 3: POST /recipes
# Adds a new recipe from payload and generates backend fields.
# ---------------------------------------------------------------------
@router.post("/recipes", response_model=RecipeResponse, status_code=status.HTTP_201_CREATED)
def add_recipe(payload: RecipePayload, db: Session = Depends(get_db)):
    new_recipe = RecipeModel(**payload.model_dump())

    db.add(new_recipe)
    db.commit()
    db.refresh(new_recipe)

    logger.info("Added recipe %s (%s)", new_recipe.id, new_recipe.title)

    return new_recipe

# ---------------------------------------------------------------------
# ENDPOINT 4: PUT /recipes/{recipe_id}
# Replaces an existing recipe's fields by ID.
# ---------------------------------------------------------------------
@router.put("/recipes/{recipe_id}", response_model=RecipeResponse)
def update_recipe(recipe_id: str, payload: RecipePayload, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == recipe_id
    ).first()

    if not db_recipe:
        logger.warning("Update failed: Recipe %s not found", recipe_id)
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

    logger.info("Updated recipe %s (%s)", recipe_id, db_recipe.title)

    return db_recipe

# ---------------------------------------------------------------------
# ENDPOINT 5: DELETE /recipes/{recipe_id}
# Hard delete: recipes have no soft-delete flag like fridge items.
# ---------------------------------------------------------------------
@router.delete("/recipes/{recipe_id}")
def delete_recipe(recipe_id: str, db: Session = Depends(get_db)):
    db_recipe = db.query(RecipeModel).filter(
        RecipeModel.id == recipe_id
    ).first()

    if not db_recipe:
        logger.warning("Delete failed: Recipe %s not found", recipe_id)
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Recipe not found in database"
        )

    db.delete(db_recipe)
    db.commit()

    logger.info("Deleted recipe %s (%s)", recipe_id, db_recipe.title)

    return {"message": f"Successfully deleted {db_recipe.title}!"}

# ---------------------------------------------------------------------
# ENDPOINT 6: POST /recipes/generate
# Asks the AI for 3 recipes made from the current fridge. Does NOT save them:
# the frontend's Save button sends the chosen one to POST /recipes.
# ---------------------------------------------------------------------
@router.post("/recipes/generate", response_model=List[GeneratedRecipe])
def generate_recipes(request: RecipeRequest, db: Session = Depends(get_db)):
    fridge_items = db.query(FridgeItemModel).filter(
        FridgeItemModel.is_consumed == False
    ).all()

    # RECIPE TODO 8: If the fridge is empty there's nothing to cook with, so stop here.
    # Raise a 400 Bad Request with a message telling the user to add items first.
    # Hint: copy the HTTPException shape from update_recipe, but with a different status code.
    if not fridge_items:
        logger.warning("Recipe generation failed: Fridge is empty.")
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Your fridge is empty, please add items before generating recipes."
        )


    # RECIPE TODO 9: Turn each fridge item into one readable line for the AI, e.g. "Eggs (6 items)".
    # The quantity stops the AI from planning 6 eggs when there are only 2.
    # Hint: a list comprehension over fridge_items using item.item_name, item.quantity and item.unit.
    #       Format the quantity with :g so 6.0 prints as "6" and 1.5 as "1.5".
    names = [] # we want this to be a list of strings


    # for item in fridge_items:
    #     # item_str = str(item.item_name) + " (" + str(item.quantity) + " " + str(item.unit) + ")" 
    #     item_str = f"{item.item_name} ({item.quantity:g} {item.unit})"
    #     # construct the string e.g. "Eggs (6 items)"
    #     print(item_str)

    #     names.append(item_str)

    names = [f"{item.item_name} ({item.quantity:g} {item.unit})" for item in fridge_items]

    try:
        recipes = ai_service.generate_recipes(names, request)
    except Exception as e:
        logger.error("Recipe Generation Failed")
        # RECIPE TODO 10: The AI call failed. Log at ERROR with the traceback, then raise a
        # 500 Internal Server Error whose detail includes str(e).
        # Hint: the except block in upload_and_process_scan (scans.py) does exactly this.
        raise HTTPException(
                    status_code=status.HTTP_500_Internal_Server_Error,
                    detail="AI Call for Recipe Generation Failed",
        )

    # RECIPE TODO 11: Log at INFO how many recipes the AI generated.
    logger.info("Successfully generated %s recipes.", recipes)
    
    return recipes
