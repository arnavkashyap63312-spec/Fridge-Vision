from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class RecipeIngredient(BaseModel):
    name: str = Field(description="Use the exact fridge item name when the ingredient comes from the fridge")
    quantity: Optional[float] = None
    unit: Optional[str] = None
    optional: bool = False

class RecipeIngredientStatus(RecipeIngredient):
    in_fridge: bool


# frontend POST /recipes/generate
class RecipeRequest(BaseModel):
    user_request: Optional[str] = None
    meal_type: Optional[str] = None
    dietary_filters: List[str] = []
    # RECIPE TODO 1: Add the 3 fields the user can send when asking the AI for recipes.
    # All must be optional so the user can hit "Generate" with nothing filled in.
    #   user_request     free text, e.g. "something quick with chicken"
    #   meal_type        e.g. "breakfast", "dinner"
    #   dietary_filters  a LIST of strings, e.g. ["vegetarian", "gluten-free"], defaulting to empty
    # Hint: look at how image_url is made optional in RecipePayload below.
    


class GeneratedRecipe(BaseModel):
    title: str 
    steps: List[str]
    prep_minutes: Optional[int] = None
    meal_type: Optional[str] = None
    category: Optional[str] = None
    ingredients: List[RecipeIngredient]


# Gemini output wrapper: the AI returns ONE JSON object holding a list of recipes.
class GeneratedRecipeList(BaseModel):
    recipes: List[GeneratedRecipe]
    # RECIPE TODO 2: Add a single field named `recipes` that holds a list of GeneratedRecipe.
    # Hint: VisionScanResult in app/schemas/fridge.py wraps a list of ExtractedFridgeItem the same way.



class RecipePayload(GeneratedRecipe):
    image_url: Optional[str] = None
    is_saved: bool = False

class RecipeSavePayload(BaseModel):
    is_saved: bool

# API Output
class RecipeResponse(GeneratedRecipe):
    created_at: str
    updated_at: str
    id: str
    user_id: str
    image_url: Optional[str] = None
    image_credit_url: Optional[str] = None
    is_saved: bool = False
    
    class Config:
        from_attributes = True  # Allows Pydantic to read ORM model objects directly


class RecipeWithStatus(RecipeResponse):
    ingredients: List[RecipeIngredientStatus]
    can_make: bool


class RecipePhotoOption(BaseModel):
    id: int
    preview_url: str
    page_url: str
    tags: str
    photographer: str


class RecipePhotoSearchResponse(BaseModel):
    query: Optional[str] = None
    photos: List[RecipePhotoOption] = []


class RecipePhotoSelectPayload(BaseModel):
    photo_id: int