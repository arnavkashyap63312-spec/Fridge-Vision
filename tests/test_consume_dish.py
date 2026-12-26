"""Dish consumption tests (isolated DB, mocked Gemini)."""
import os
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

# Configure an isolated database before importing the FastAPI app modules.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-dish-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.models.recipe import RecipeModel  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.schemas.consume import ConsumeDishAIResult, ConsumeDishIngredientAI  # noqa: E402


def _gemini_estimate():
    return ConsumeDishAIResult(
        dish_name="ramen",
        servings=None,
        ingredients=[
            ConsumeDishIngredientAI(name="Eggs", quantity=2, unit="items"),
            ConsumeDishIngredientAI(name="Bread", quantity=1, unit="slices", optional=True),
        ],
        summary="typical bowl",
    )


class ConsumeDishTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = TestClient(app)
        cls.eggs = cls.http.post(
            "/api/v1/fridge-items",
            json={"item_name": "Eggs", "category": "Dairy", "quantity": 6, "unit": "items"},
        ).json()
        cls.bread = cls.http.post(
            "/api/v1/fridge-items",
            json={"item_name": "Bread", "category": "Bakery", "quantity": 1, "unit": "loaves"},
        ).json()
        db = SessionLocal()
        try:
            db.add(
                RecipeModel(
                    title="Homemade Pizza",
                    meal_type="dinner",
                    category="Comfort",
                    ingredients=[
                        {"name": "Eggs", "quantity": 2, "unit": "items", "optional": False},
                        {"name": "Bread", "quantity": 1, "unit": "loaves", "optional": False},
                        {"name": "Mozzarella", "quantity": 100, "unit": "g", "optional": False},
                    ],
                    steps=["Mix.", "Bake."],
                    prep_minutes=30,
                    is_saved=True,
                )
            )
            db.commit()
        finally:
            db.close()

    def _quantity(self, item_id: str) -> float:
        listing = self.http.get("/api/v1/fridge-items").json()
        return float(next(item["quantity"] for item in listing if item["id"] == item_id))

    def test_saved_recipe_is_used_and_scaled_without_changing_inventory(self):
        response = self.http.post(
            "/api/v1/consume/estimate-dish", json={"text": "I ate 2 slices of pizza"}
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["source"], "saved_recipe")
        self.assertEqual(body["servings"], 2)
        self.assertIn("Homemade Pizza", body["reply"], body["reply"])
        by_name = {row["name"]: row for row in body["ingredients"]}
        self.assertEqual(by_name["Eggs"]["requested_quantity"], 4)
        self.assertEqual(by_name["Bread"]["requested_quantity"], 2)
        self.assertEqual(by_name["Mozzarella"]["availability_status"], "missing")
        self.assertEqual(by_name["Eggs"]["availability_status"], "enough")
        self.assertIsNotNone(by_name["Eggs"]["amount_consumed"])
        # Read-only: nothing applied before confirmation.
        self.assertEqual(self._quantity(self.eggs["id"]), 6)
        self.assertEqual(self._quantity(self.bread["id"]), 1)

    def test_gemini_estimate_used_when_no_recipe_matches(self):
        with patch.object(
            __import__(
                "app.api.v1.consume", fromlist=["ai_service"]
            ).ai_service,
            "estimate_dish",
            return_value=_gemini_estimate(),
        ) as fake_estimate:
            response = self.http.post(
                "/api/v1/consume/estimate-dish", json={"text": "a bowl of ramen"}
            )
        self.assertEqual(fake_estimate.call_count, 1)
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["source"], "gemini_estimate")
        self.assertEqual(body["dish_name"], "ramen")
        self.assertIn("Gemini estimate", body["reply"], body["reply"])
        rows = {row["name"]: row for row in body["ingredients"]}
        self.assertEqual(rows["Eggs"]["requested_quantity"], 2)
        self.assertEqual(rows["Eggs"]["matched_item_id"], self.eggs["id"])
        self.assertEqual(rows["Bread"]["matched_item_id"], self.bread["id"])

    def test_dish_rows_confirm_then_undo_restores_inventory(self):
        with patch.object(
            __import__(
                "app.api.v1.consume", fromlist=["ai_service"]
            ).ai_service,
            "estimate_dish",
            return_value=_gemini_estimate(),
        ):
            estimate = self.http.post(
                "/api/v1/consume/estimate-dish", json={"text": "2 bowls of ramen"}
            ).json()
        updates = [
            {
                "item_id": row["matched_item_id"],
                "amount_consumed": row["amount_consumed"],
            }
            for row in estimate["ingredients"]
            if row["matched_item_id"] and row["amount_consumed"]
        ]
        self.assertTrue(updates)
        confirmed = self.http.post("/api/v1/consume/confirm", json={"updates": updates})
        self.assertEqual(confirmed.status_code, 200, confirmed.text)
        snapshots = confirmed.json()["undo"]
        self.assertEqual(self._quantity(self.eggs["id"]), 2)  # 6 - 2 servings * 2 eggs
        undone = self.http.post("/api/v1/consume/undo", json={"snapshots": snapshots})
        self.assertEqual(undone.status_code, 200, undone.text)
        self.assertEqual(self._quantity(self.eggs["id"]), 6)

    def test_estimate_dish_origin_fridge_warns_when_missing(self):
        # Homemade Pizza needs Mozzarella, which is not in the fridge.
        response = self.http.post(
            "/api/v1/consume/estimate-dish",
            json={"text": "I ate 2 slices of pizza", "origin": "fridge"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["origin"], "fridge")
        self.assertIn("only from your fridge", body["reply"], body["reply"])
        # Still read-only before confirmation.
        self.assertEqual(self._quantity(self.eggs["id"]), 6)

    def test_estimate_dish_origin_elsewhere_notes_assumed(self):
        response = self.http.post(
            "/api/v1/consume/estimate-dish",
            json={"text": "I ate 2 slices of pizza", "origin": "elsewhere"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["origin"], "elsewhere")
        self.assertIn("assumed from elsewhere", body["reply"], body["reply"])

    def test_estimate_dish_rejects_unknown_origin(self):
        response = self.http.post(
            "/api/v1/consume/estimate-dish",
            json={"text": "I ate 2 slices of pizza", "origin": "sometimes"},
        )
        self.assertEqual(response.status_code, 422, response.text)

    def test_estimate_dish_default_origin_omits_fridge_warning(self):
        response = self.http.post(
            "/api/v1/consume/estimate-dish",
            json={"text": "I ate 2 slices of pizza"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertIsNone(body["origin"])
        self.assertNotIn("only from your fridge", body["reply"], body["reply"])


if __name__ == "__main__":
    unittest.main()
