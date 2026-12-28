from pydantic import BaseModel, Field
from typing import List, Optional
from enum import Enum


class RecipeIngredient(BaseModel):
    name: str = Field(description="Ingredient name in the user's language; use the exact fridge item name when it comes from the fridge")
    name_en: Optional[str] = Field(
        default=None,
        description=(
            "Canonical English ingredient name (e.g. 'milk', 'flour'). Always provide "
            "this even when name is in another language; it is used for fridge "
            "matching, unit conversions, density and dietary/allergy checks."
        ),
    )
    quantity: Optional[float] = None
    unit: Optional[str] = None
    optional: bool = False

class RecipeIngredientStatus(RecipeIngredient):
    in_fridge: bool
    enough: Optional[bool] = None
    availability_status: str = "missing"  # "enough" | "short" | "missing" | "needs_package_size" | "needs_conversion" | "unknown_amount"
    matched_item_id: Optional[str] = None
    matched_item_name: Optional[str] = None
    matched_item_unit: Optional[str] = None
    available_quantity: Optional[float] = None
    package_size_quantity: Optional[float] = None
    package_size_unit: Optional[str] = None
    available_display: Optional[str] = None
    needed_display: Optional[str] = None
    after_display: Optional[str] = None
    amount_to_deduct: Optional[float] = None
    needs_package_size: bool = False
    needs_conversion: bool = False
    suggested_package_unit: Optional[str] = None
    status_message: Optional[str] = None


class RecipeCookUpdate(BaseModel):
    item_id: str
    amount_consumed: float


class RecipeCookRequest(BaseModel):
    updates: List[RecipeCookUpdate] = []


class RecipeCookChange(BaseModel):
    item_id: str
    item_name: str
    unit: str
    quantity_before: float
    quantity_after: float
    display_before: Optional[str] = None
    display_after: Optional[str] = None
    removed: bool = False


class RecipeCookResponse(BaseModel):
    message: str
    changes: List[RecipeCookChange]
    undo: List["ConsumeUndoSnapshot"]


# frontend POST /recipes/generate
class RecipeRequest(BaseModel):
    user_request: Optional[str] = None
    meal_type: Optional[str] = None
    dietary_filters: List[str] = []
    custom_exclude: List[str] = []
    language: Optional[str] = None
    # RECIPE TODO 1: Add the 3 fields the user can send when asking the AI for recipes.
    # All must be optional so the user can hit "Generate" with nothing filled in.
    #   user_request     free text, e.g. "something quick with chicken"
    #   meal_type        e.g. "breakfast", "dinner"
    #   dietary_filters  a LIST of strings, e.g. ["vegetarian", "gluten-free"], defaulting to empty
    # Hint: look at how image_url is made optional in RecipePayload below.
    


class RecipeConflictRequest(BaseModel):
    dietary_filters: List[str] = []
    custom_exclude: List[str] = []


class IngredientCheckRequest(BaseModel):
    ingredients: List[RecipeIngredient]
    dietary_filters: List[str] = []
    custom_exclude: List[str] = []


class GeneratedRecipe(BaseModel):
    title: str 
    steps: List[str]
    prep_minutes: Optional[int] = None
    meal_type: Optional[str] = None
    category: Optional[str] = None
    ingredients: List[RecipeIngredient]


class DietaryConflict(BaseModel):
    filter: str
    ingredient: str
    optional: bool = False


class IngredientCheckResponse(BaseModel):
    conflicts: List[DietaryConflict]


class GeneratedRecipeWithStatus(GeneratedRecipe):
    ingredients: List[RecipeIngredientStatus]
    can_make: bool
    missing_ingredients: List[str] = []
    dietary_conflicts: List[DietaryConflict] = []


class RecipeGenerateResponse(BaseModel):
    reply: str
    recipes: List[GeneratedRecipeWithStatus]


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


from app.schemas.consume import ConsumeUndoSnapshot  # noqa: E402

RecipeCookResponse.model_rebuild()