from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class RecipeIngredient(BaseModel):
    name: str
    quantity: Optional[int] = None
    unit: Optional[str] = None
    optional: bool = False

class RecipeIngredientStatus(RecipeIngredient):
    in_fridge: bool


# frontend POST
# class RecipeRequest(BaseModel):


class GeneratedRecipe(BaseModel):
    title: str 
    steps: List[str]
    prep_minutes: Optional[int] = None
    meal_type: Optional[str] = None
    category: Optional[str] = None
    ingredients: List[RecipeIngredient]


class RecipePayload(GeneratedRecipe):
    image_url: Optional[str] = None

# API Output
class RecipeResponse(GeneratedRecipe):
    created_at: str
    updated_at: str
    id: str
    user_id: str
    image_url: Optional[str] = None
    
    class Config:
        form_attributes = True


class RecipeWithStatus(RecipeResponse):
    ingredients: List[RecipeIngredientStatus]
    can_make: bool