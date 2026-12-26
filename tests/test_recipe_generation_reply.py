"""Generation reply tests: reply text, missing ingredients, single AI request."""
import os
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

# Configure an isolated database before importing the FastAPI app modules.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-recipe-reply-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.schemas.recipe import GeneratedRecipe, RecipeIngredient  # noqa: E402


def _recipe(title: str, ingredients) -> GeneratedRecipe:
    return GeneratedRecipe(
        title=title,
        steps=[f"Step for {title}"],
        prep_minutes=10,
        meal_type="dinner",
        category="Quick",
        ingredients=[RecipeIngredient(**ing) for ing in ingredients],
    )


class RecipeGenerationReplyTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = TestClient(app)
        cls.http.post(
            "/api/v1/fridge-items",
            json={"item_name": "Eggs", "category": "Dairy", "quantity": 6, "unit": "items"},
        )
        cls.http.post(
            "/api/v1/fridge-items",
            json={"item_name": "Spinach", "category": "Produce", "quantity": 2, "unit": "cups"},
        )

    def test_reply_names_missing_ingredients_and_matches_inventory(self):
        generated = [
            _recipe(
                "Omelette",
                [
                    {"name": "Eggs", "quantity": 2, "unit": "items"},
                    {"name": "Spinach", "quantity": 1, "unit": "cups"},
                ],
            ),
            _recipe(
                "Fancy Toast",
                [
                    {"name": "Eggs", "quantity": 1, "unit": "items"},
                    {"name": "Butter", "quantity": 2, "unit": "tbsp"},
                    {"name": "Truffle oil", "quantity": 1, "unit": "tbsp", "optional": True},
                ],
            ),
        ]
        from app.api.v1 import recipe as recipe_api

        with patch.object(
            recipe_api.ai_service, "generate_recipes", return_value=generated
        ) as fake_generate:
            response = self.http.post(
                "/api/v1/recipes/generate",
                json={"user_request": "something quick", "meal_type": "dinner"},
            )
        self.assertEqual(fake_generate.call_count, 1, "one Gemini request per generation")
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(len(body["recipes"]), 2)
        self.assertIn("2 recipes", body["reply"])
        self.assertIn("Butter", body["reply"], body["reply"])
        self.assertNotIn("Truffle oil", body["reply"], "optional extras are not 'missing'")
        self.assertNotIn("no missing ingredients", body["reply"])
        first, second = body["recipes"]
        self.assertTrue(first["can_make"])
        self.assertEqual(first["missing_ingredients"], [])
        self.assertFalse(second["can_make"])
        self.assertEqual(second["missing_ingredients"], ["Butter"])
        egg_status = next(
            ing for ing in first["ingredients"] if ing["name"] == "Eggs"
        )
        self.assertTrue(egg_status["in_fridge"])
        self.assertEqual(egg_status["availability_status"], "enough")
        butter_status = next(
            ing for ing in second["ingredients"] if ing["name"] == "Butter"
        )
        self.assertFalse(butter_status["in_fridge"])
        self.assertEqual(butter_status["availability_status"], "missing")

    def test_reply_says_nothing_missing_when_inventory_covers_everything(self):
        generated = [
            _recipe(
                "Spinach eggs",
                [
                    {"name": "Eggs", "quantity": 1, "unit": "items"},
                    {"name": "Spinach", "quantity": 1, "unit": "cups"},
                ],
            )
        ]
        from app.api.v1 import recipe as recipe_api

        with patch.object(
            recipe_api.ai_service, "generate_recipes", return_value=generated
        ):
            response = self.http.post("/api/v1/recipes/generate", json={})
        self.assertEqual(response.status_code, 200, response.text)
        reply = response.json()["reply"]
        self.assertIn("no missing ingredients", reply, reply)
        self.assertIn("1 recipe", reply, reply)

    def test_reply_names_short_in_fridge_ingredient(self):
        # Eggs: recipe needs 8, fridge has 6 -> short, not fully missing.
        generated = [
            _recipe(
                "Big Omelette",
                [
                    {"name": "Eggs", "quantity": 8, "unit": "items"},
                    {"name": "Butter", "quantity": 1, "unit": "tbsp"},
                ],
            )
        ]
        from app.api.v1 import recipe as recipe_api

        with patch.object(
            recipe_api.ai_service, "generate_recipes", return_value=generated
        ):
            response = self.http.post("/api/v1/recipes/generate", json={})
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        recipe = body["recipes"][0]
        self.assertFalse(recipe["can_make"])
        self.assertIn("Eggs", recipe["missing_ingredients"], body["reply"])
        self.assertIn("Butter", recipe["missing_ingredients"], body["reply"])
        self.assertIn("Eggs", body["reply"], body["reply"])

    def test_reply_is_one_or_two_sentences(self):
        generated = [
            _recipe(
                "Toast",
                [
                    {"name": "Eggs", "quantity": 1, "unit": "items"},
                    {"name": "Butter", "quantity": 1, "unit": "tbsp"},
                ],
            )
        ]
        from app.api.v1 import recipe as recipe_api

        with patch.object(
            recipe_api.ai_service, "generate_recipes", return_value=generated
        ):
            response = self.http.post("/api/v1/recipes/generate", json={})
        reply = response.json()["reply"]
        sentences = [s for s in re.split(r"(?<=[.!?])\s+", reply.strip()) if s]
        self.assertGreaterEqual(len(sentences), 1, reply)
        self.assertLessEqual(len(sentences), 2, reply)


if __name__ == "__main__":
    unittest.main()
