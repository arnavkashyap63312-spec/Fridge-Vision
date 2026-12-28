"""Dietary/allergy filtering tests: pure checker + API wiring (mocked AI)."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

# Isolated DB before importing the app.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-dietary-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.models.recipe import RecipeModel  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.schemas.recipe import GeneratedRecipe, RecipeIngredient  # noqa: E402
from app.services import dietary  # noqa: E402


def _recipe(title: str, ingredients) -> GeneratedRecipe:
    return GeneratedRecipe(
        title=title,
        steps=["Step"],
        prep_minutes=10,
        meal_type="dinner",
        category="Test",
        ingredients=[RecipeIngredient(**i) for i in ingredients],
    )


def _filters_conflicts_for(ingredients, filters, custom_exclude=None):
    return dietary.check_ingredients(ingredients, filters, custom_exclude)


class DietaryCheckerTests(unittest.TestCase):
    def test_vegan_flags_dairy_eggs_and_meat_not_fruit(self):
        conflicts = _filters_conflicts_for(
            [
                {"name": "Milk", "optional": False},
                {"name": "Eggs", "optional": False},
                {"name": "Chicken", "optional": False},
                {"name": "Apple", "optional": False},
            ],
            ["vegan"],
        )
        flagged = {c["ingredient"] for c in conflicts}
        self.assertTrue({"Milk", "Eggs", "Chicken"}.issubset(flagged))
        self.assertNotIn("Apple", flagged)
        self.assertTrue(all(c["filter"] == "vegan" for c in conflicts))

    def test_vegetarian_allows_dairy_and_eggs_but_not_meat(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Cheese", "optional": False}, {"name": "Eggs", "optional": False},
             {"name": "Beef", "optional": False}],
            ["vegetarian"],
        )
        flagged = {c["ingredient"] for c in conflicts}
        self.assertEqual(flagged, {"Beef"})

    def test_gluten_free_flags_bread_and_pasta_not_rice(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Bread", "optional": False}, {"name": "Pasta", "optional": False},
             {"name": "Rice", "optional": False}],
            ["gluten-free"],
        )
        self.assertEqual({c["ingredient"] for c in conflicts}, {"Bread", "Pasta"})

    def test_dairy_free_flags_milk_not_eggs(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Milk", "optional": False}, {"name": "Eggs", "optional": False}],
            ["dairy-free"],
        )
        self.assertEqual({c["ingredient"] for c in conflicts}, {"Milk"})

    def test_nut_flags_almond_and_peanut_but_not_nutmeg(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Almond", "optional": False}, {"name": "Peanut butter", "optional": False},
             {"name": "Nutmeg", "optional": False}],
            ["nut"],
        )
        self.assertEqual({c["ingredient"] for c in conflicts}, {"Almond", "Peanut butter"})

    def test_shellfish_flags_shrimp_not_fish(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Shrimp", "optional": False}, {"name": "Fish", "optional": False}],
            ["shellfish"],
        )
        self.assertEqual({c["ingredient"] for c in conflicts}, {"Shrimp"})

    def test_soy_flags_tofu(self):
        conflicts = _filters_conflicts_for([{"name": "Tofu", "optional": False}], ["soy"])
        self.assertEqual({c["ingredient"] for c in conflicts}, {"Tofu"})

    def test_custom_exclude_terms_flag_matching_ingredient(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Celery", "optional": False}, {"name": "Salt", "optional": False}],
            [],
            custom_exclude=["celery"],
        )
        self.assertEqual(len(conflicts), 1)
        self.assertEqual(conflicts[0]["ingredient"], "Celery")
        self.assertEqual(conflicts[0]["filter"], "celery")

    def test_name_en_flags_allergy_for_non_english_ingredient(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Leche", "name_en": "milk", "optional": False}],
            ["dairy-free"],
        )
        self.assertEqual({c["ingredient"] for c in conflicts}, {"Leche"})

    def test_optional_ingredients_are_reported_as_optional(self):
        conflicts = _filters_conflicts_for(
            [{"name": "Butter", "optional": True}], ["dairy-free"]
        )
        self.assertEqual(len(conflicts), 1)
        self.assertTrue(conflicts[0]["optional"])

    def test_multilingual_ingredient_names_are_checked_without_name_en(self):
        cases = [
            ("Leche", "dairy-free"),
            ("Beurre", "dairy-free"),
            ("दूध", "dairy-free"),
            ("牛奶", "dairy-free"),
            ("Cacahuete", "nut"),
            ("花生", "nut"),
        ]
        for name, filter_key in cases:
            with self.subTest(name=name, filter_key=filter_key):
                conflicts = _filters_conflicts_for(
                    [{"name": name, "optional": False}], [filter_key]
                )
                self.assertEqual(len(conflicts), 1)
                self.assertEqual(conflicts[0]["filter"], filter_key)


class DietaryApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = TestClient(app)
        cls.http.post(
            "/api/v1/fridge-items",
            json={"item_name": "Eggs", "category": "Dairy", "quantity": 6, "unit": "items"},
        )
        db = SessionLocal()
        try:
            db.add(RecipeModel(
                title="Vegan Oops",
                ingredients=[{"name": "Milk", "optional": False}, {"name": "Apple", "optional": False}],
                steps=["s"], is_saved=True,
            ))
            db.add(RecipeModel(
                title="Vegan Good",
                ingredients=[{"name": "Rice", "optional": False}, {"name": "Broccoli", "optional": False}],
                steps=["s"], is_saved=True,
            ))
            db.commit()
        finally:
            db.close()

    def test_generate_response_flags_conflicting_recipe(self):
        generated = [_recipe("Creamy Soup", [{"name": "Milk", "optional": False}])]
        from app.api.v1 import recipe as recipe_api

        with patch.object(recipe_api.ai_service, "generate_recipes", return_value=generated):
            response = self.http.post(
                "/api/v1/recipes/generate",
                json={"dietary_filters": ["vegan"]},
            )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        conflicts = body["recipes"][0]["dietary_conflicts"]
        self.assertTrue(any(c["ingredient"] == "Milk" and c["filter"] == "vegan" for c in conflicts))
        # Reply stays intact (and is 1-2 sentences) even when conflicts exist.
        sentences = [s for s in __import__("re").split(r"(?<=[.!?])\s+", body["reply"].strip()) if s]
        self.assertLessEqual(len(sentences), 2, body["reply"])

    def test_conflicts_endpoint_flags_only_matching_saved_recipes(self):
        response = self.http.post(
            "/api/v1/recipes/conflicts", json={"dietary_filters": ["vegan"]}
        )
        self.assertEqual(response.status_code, 200, response.text)
        flagged = {c["title"] for c in response.json()["conflicts"]}
        self.assertIn("Vegan Oops", flagged)
        self.assertNotIn("Vegan Good", flagged)

    def test_check_ingredients_endpoint_flags_directly(self):
        response = self.http.post(
            "/api/v1/recipes/check-ingredients",
            json={
                "ingredients": [{"name": "Butter", "optional": False}],
                "dietary_filters": ["dairy-free"],
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        conflicts = response.json()["conflicts"]
        self.assertTrue(any(c["ingredient"] == "Butter" and c["filter"] == "dairy-free" for c in conflicts))

    def test_conflicts_endpoint_honours_custom_exclude(self):
        db = SessionLocal()
        try:
            from app.models.recipe import RecipeModel as RM
            db.add(RM(
                title="Custom Oops",
                ingredients=[{"name": "Celery", "optional": False}],
                steps=["s"], is_saved=True,
            ))
            db.commit()
        finally:
            db.close()
        response = self.http.post(
            "/api/v1/recipes/conflicts",
            json={"dietary_filters": [], "custom_exclude": ["celery"]},
        )
        self.assertEqual(response.status_code, 200, response.text)
        flagged = {c["title"] for c in response.json()["conflicts"]}
        self.assertIn("Custom Oops", flagged)


if __name__ == "__main__":
    unittest.main()