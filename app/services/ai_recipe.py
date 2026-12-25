import os
import json
from typing import List
from google import genai
from google.genai import types
from tenacity import retry, retry_if_exception, wait_exponential, stop_after_attempt
from app.core.config import settings
from app.core.gemini import is_retryable_gemini_error, log_gemini_retry
from app.schemas.recipe import RecipeRequest, GeneratedRecipe, GeneratedRecipeList
from app.core.logger import get_logger


logger = get_logger(__name__)


RECIPE_PROMPT = f"""
You are a practical home cook helping a user cook with what is already in their fridge.
Suggest exactly 3 different recipes.
For each recipe:
- When an ingredient comes from the fridge, use the fridge item name exactly as listed, without the quantity in parentheses.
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
        gemini_api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        if not gemini_api_key:
            raise RuntimeError("GEMINI_API_KEY environment variable is missing in .env")
        # RECIPE TODO 4: If there is no API key, stop right away with a clear error instead of
        # failing later on the first request.
        # Hint: AIVisionService.__init__ in ai_vision.py does exactly this. Raise a RuntimeError.
        self.client = genai.Client(api_key=gemini_api_key)

    @retry(
        retry=retry_if_exception(is_retryable_gemini_error),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        stop=stop_after_attempt(4),
        before_sleep=log_gemini_retry,
    )
    def _call_gemini_with_retry(self, contents, system_instruction):
        return self.client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=contents,
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=GeneratedRecipeList,
            ),
        )

    def generate_recipes(
        self, fridge_items: List[str], request: RecipeRequest
    ) -> List[GeneratedRecipe]:
        schema_str = json.dumps(GeneratedRecipeList.model_json_schema(), indent=2)
        system_instruction = f"{RECIPE_PROMPT}\n\nOutput your response strictly as valid JSON matching this exact schema:\n{schema_str}"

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
        user_req = request.user_request.strip() if request.user_request and request.user_request.strip() else "none"

        contents += f"\nMeal type: {meal_type}\nDietary filters: {dietary}\nUser request: {user_req}"

        # print(contents)

        response = self._call_gemini_with_retry(contents, system_instruction)

        # RECIPE TODO 6: Log at INFO that the AI responded, and at DEBUG the raw text (response.text).
        # Hint: process_scan in ai_vision.py does the same two log lines.
        logger.info("AI response received for recipe generation.")
        logger.debug("Raw LLM output:\n%s", response.text)

        # RECIPE TODO 7: response.text is a JSON string. Turn it into a GeneratedRecipeList and
        # return just its list of recipes.
        # Hint: process_scan uses VisionScanResult.model_validate_json(raw_text). Use the same method here.
        return GeneratedRecipeList.model_validate_json(response.text).recipes