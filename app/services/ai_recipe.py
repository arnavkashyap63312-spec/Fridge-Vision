import json
from typing import List
from google.genai import types
from app.core.gemini import create_gemini_client, generate_gemini_content
from app.schemas.recipe import RecipeRequest, GeneratedRecipe, GeneratedRecipeList
from app.core.i18n import get_language, get_language_name, normalize_language
from app.core.logger import get_logger


logger = get_logger(__name__)


RECIPE_PROMPT = f"""
You are a practical home cook helping a user cook with what is already in their fridge.
Suggest exactly 3 different recipes.
For each recipe:
- When an ingredient comes from the fridge, use the fridge item name exactly as listed, without the quantity in parentheses.
- For every ingredient always provide `name` in the reply language and `name_en` as the canonical English ingredient name (e.g. "flour", "milk"), even when the name is already English.
- Write recipe titles and steps in the requested reply language.
- Basic staples (salt, pepper, oil, water) are fine. Mark garnishes and nice-to-have extras as optional.
- Keep steps short, one action per step, in order.
- Do NOT use more of an item than the fridge currently has. (e.g. Making a recipe for six eggs whilst the fridge only contains two.)
- Follow the meal type and dietary filters when they're given. If they are given perform multiple checks to make sure they follow.
- Make sure to give a realistic prep_minutes, check with multiple sources before givign the correct prep_minutes. 
"""
# RECIPE TODO 3: Add at least 3 more rules to RECIPE_PROMPT above, each as a "- " line. Cover:
#   - not using MORE of an item than the fridge has (e.g. 6 eggs when there are 2)
#   - strictly following the meal type and dietary filters when they're given
#   - giving a realistic prep_minutes
# Hint: compare FRIDGE_PROMPT / RECEIPT_PROMPT in ai_vision.py. Short, direct rules work best.
# Try it: generate with and without your rules and compare the recipes you get back.


class AIRecipeService:
    def __init__(self):
        self.client = None

    def _get_client(self):
        if self.client is None:
            self.client = create_gemini_client()
        return self.client

    def generate_recipes(
        self, fridge_items: List[str], request: RecipeRequest
    ) -> List[GeneratedRecipe]:
        language_name = get_language_name(
            normalize_language(getattr(request, "language", None)) or get_language()
        )
        schema_str = json.dumps(GeneratedRecipeList.model_json_schema(), separators=(",", ":"))
        system_instruction = (
            f"{RECIPE_PROMPT}\n\nRespond in {language_name}. Every ingredient must include "
            f"`name_en` with the canonical English ingredient name so matching, units and "
            f"allergy checks work in every language.\n\nOutput your response strictly as valid "
            f"JSON matching this exact schema:\n{schema_str}"
        )

        # print(fridge_items)

        # print(request.user_request)
        # print(request.meal_type)
        # print(request.dietary_filters)

        # RECIPE TODO 5: Build the message we send the AI: what's in the fridge plus what the user asked for.
        # For fridge_items = ["Eggs (6 items)", "Milk (1 gallons)"] and a request with meal_type="breakfast",
        # contents should look like:
        #   Fridge contents:
        #   - Eggs (6 items)
        #   - Milk (1 gallons)
        #   Meal type: breakfast
        #   Dietary filters: none
        #   User request: none
        # Use 'any' / 'none' when the user left a field empty.
        # Hint: "\n".join(...) puts each item on its own line; `request.meal_type or 'any'` handles empty values.
        contents = "Fridge contents:"

        for item in fridge_items:
            contents += f"\n- {item}"

        meal_type = request.meal_type.strip() if request.meal_type and request.meal_type.strip() else "any"
        dietary = ", ".join(request.dietary_filters) if request.dietary_filters else "none"
        custom = ", ".join(request.custom_exclude) if getattr(request, "custom_exclude", None) else "none"
        user_req = request.user_request.strip() if request.user_request and request.user_request.strip() else "none"

        contents += f"\nMeal type: {meal_type}\nDietary filters: {dietary}\nIngredients to avoid: {custom}\nUser request: {user_req}"

        # print(contents)

        response = generate_gemini_content(
            self._get_client(),
            operation="recipe generation",
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=GeneratedRecipeList,
            ),
        )

        # RECIPE TODO 6: Log at INFO that the AI responded, and at DEBUG the raw text (response.text).
        # Hint: process_scan in ai_vision.py does the same two log lines.
        logger.info("AI response received for recipe generation.")
        logger.debug("Raw LLM output:\n%s", response.text)

        # RECIPE TODO 7: response.text is a JSON string. Turn it into a GeneratedRecipeList and
        # return just its list of recipes.
        # Hint: process_scan uses VisionScanResult.model_validate_json(raw_text). Use the same method here.
        return GeneratedRecipeList.model_validate_json(response.text).recipes