"""Smart unit conversion tests for Consume and Recipes using an isolated database.

Covers eggs, milk, butter, bread, and cheese without ever touching the real fridge.db.
"""

import os
import tempfile
import unittest
from pathlib import Path

# Never let tests touch the user's real fridge.db.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-units-tests-")
_DB_PATH = Path(_TMP_DIR) / "test_units.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.schemas.consume import ConsumeAIEntry, ConsumeAIResult, ConsumeStatus  # noqa: E402
from app.schemas.fridge import FridgeItemResponse  # noqa: E402
from app.services import units  # noqa: E402
from app.services.ai_consume import build_consume_preview  # noqa: E402


class UnitEngineTests(unittest.TestCase):
    def test_eggs_carton_12_eat_2(self):
        res = units.convert_for_item(
            requested_qty=2,
            requested_unit="eggs",
            item_qty=1,
            item_unit="carton",
            item_name="Large Eggs",
            package_size_qty=12,
            package_size_unit="eggs",
        )
        self.assertEqual(res.status, units.ConversionStatus.OK)
        self.assertEqual(res.display_before, "12 eggs")
        self.assertEqual(res.display_amount, "2 eggs")
        self.assertEqual(res.display_after, "10 eggs")
        primary, secondary = units.format_inventory_display(
            res.quantity_after_item, "carton", 12, "eggs"
        )
        self.assertEqual(primary, "10 eggs left")
        self.assertIsNotNone(secondary)

    def test_eggs_dozen_conversion(self):
        res = units.convert_for_item(
            requested_qty=0.5,
            requested_unit="dozen",
            item_qty=1,
            item_unit="carton",
            item_name="Eggs",
            package_size_qty=12,
            package_size_unit="eggs",
        )
        self.assertEqual(res.status, units.ConversionStatus.OK)
        self.assertEqual(res.display_after, "0.5 dozen")
        self.assertAlmostEqual(res.quantity_after_item, 0.5, places=5)

    def test_eggs_unknown_carton_asks_once(self):
        res = units.convert_for_item(
            requested_qty=2,
            requested_unit="eggs",
            item_qty=1,
            item_unit="carton",
            item_name="Eggs",
            package_size_qty=None,
            package_size_unit=None,
        )
        self.assertEqual(res.status, units.ConversionStatus.NEEDS_PACKAGE_SIZE)
        self.assertEqual(res.suggested_package_unit, "eggs")

    def test_milk_2_cups_from_1_gallon(self):
        res = units.convert_for_item(
            requested_qty=2,
            requested_unit="cups",
            item_qty=1,
            item_unit="gallon",
            item_name="Whole Milk",
        )
        self.assertEqual(res.status, units.ConversionStatus.OK)
        self.assertEqual(res.display_before, "16 cups")
        self.assertEqual(res.display_amount, "2 cups")
        self.assertEqual(res.display_after, "14 cups")
        self.assertAlmostEqual(res.quantity_after_item, 0.875, places=5)

    def test_milk_bottle_with_package_size_gallon(self):
        res = units.convert_for_item(
            requested_qty=2,
            requested_unit="cups",
            item_qty=1,
            item_unit="bottle",
            item_name="Whole Milk",
            package_size_qty=1,
            package_size_unit="gallon",
        )
        self.assertEqual(res.status, units.ConversionStatus.OK)
        self.assertEqual(res.display_before, "16 cups")
        self.assertEqual(res.display_after, "14 cups")

    def test_milk_volume_matrix(self):
        # 1 qt from 1 gal -> 3 qt
        r1 = units.convert_for_item(
            requested_qty=1, requested_unit="quart",
            item_qty=1, item_unit="gallon", item_name="Milk",
        )
        self.assertEqual(r1.display_after, "3 quarts")
        # 1 pt from 1 qt -> 1 pt
        r2 = units.convert_for_item(
            requested_qty=1, requested_unit="pint",
            item_qty=1, item_unit="quart", item_name="Milk",
        )
        self.assertEqual(r2.display_after, "1 pint")
        # 8 fl oz from 1 cup -> 0 fl oz
        r3 = units.convert_for_item(
            requested_qty=8, requested_unit="fl oz",
            item_qty=1, item_unit="cup", item_name="Milk",
        )
        self.assertEqual(r3.display_after, "0 fl oz")
        # 500 ml from 1 L -> 500 ml
        r4 = units.convert_for_item(
            requested_qty=500, requested_unit="ml",
            item_qty=1, item_unit="L", item_name="Milk",
        )
        self.assertEqual(r4.display_after, "500 ml")
        # Exceeds stock: 20 cups from 1 gal
        r5 = units.convert_for_item(
            requested_qty=20, requested_unit="cups",
            item_qty=1, item_unit="gallon", item_name="Milk",
        )
        self.assertEqual(r5.status, units.ConversionStatus.EXCEEDS_STOCK)
        self.assertIn("16 cups", r5.message)

    def test_butter_conversions(self):
        # 2 tbsp from 1 stick -> 6 tbsp
        r1 = units.convert_for_item(
            requested_qty=2, requested_unit="tbsp",
            item_qty=1, item_unit="stick", item_name="Salted Butter",
        )
        self.assertEqual(r1.status, units.ConversionStatus.OK)
        self.assertEqual(r1.display_before, "8 tbsp")
        self.assertEqual(r1.display_after, "6 tbsp")

        # 1 stick from 1 lb -> 3 sticks
        r2 = units.convert_for_item(
            requested_qty=1, requested_unit="stick",
            item_qty=1, item_unit="lb", item_name="Unsalted Butter",
        )
        self.assertEqual(r2.status, units.ConversionStatus.OK)
        self.assertEqual(r2.display_before, "4 sticks")
        self.assertEqual(r2.display_after, "3 sticks")

        # 3 tsp from 1 tbsp -> 0 tsp
        r3 = units.convert_for_item(
            requested_qty=3, requested_unit="tsp",
            item_qty=1, item_unit="tbsp", item_name="Butter",
        )
        self.assertEqual(r3.display_after, "0 tsp")

        # Peanut butter must NOT use dairy butter density/stick equivalence
        r4 = units.convert_for_item(
            requested_qty=1, requested_unit="cup",
            item_qty=500, item_unit="g", item_name="Peanut Butter",
        )
        self.assertEqual(r4.status, units.ConversionStatus.NEEDS_CONVERSION)

    def test_bread_loaf_slices(self):
        # Unknown loaf asks once
        r_unknown = units.convert_for_item(
            requested_qty=2, requested_unit="slices",
            item_qty=1, item_unit="loaf", item_name="Sourdough Bread",
        )
        self.assertEqual(r_unknown.status, units.ConversionStatus.NEEDS_PACKAGE_SIZE)
        self.assertEqual(r_unknown.suggested_package_unit, "slices")

        # Known 20-slice loaf leaves 18 slices
        r_known = units.convert_for_item(
            requested_qty=2, requested_unit="slices",
            item_qty=1, item_unit="loaf", item_name="Sourdough Bread",
            package_size_qty=20, package_size_unit="slices",
        )
        self.assertEqual(r_known.status, units.ConversionStatus.OK)
        self.assertEqual(r_known.display_before, "20 slices")
        self.assertEqual(r_known.display_after, "18 slices")

    def test_cheese_weight_and_no_blind_volume_conversion(self):
        # 2 oz from 1 lb -> 14 oz
        r1 = units.convert_for_item(
            requested_qty=2, requested_unit="oz",
            item_qty=1, item_unit="lb", item_name="Cheddar Cheese",
        )
        self.assertEqual(r1.status, units.ConversionStatus.OK)
        self.assertEqual(r1.display_before, "16 oz")
        self.assertEqual(r1.display_after, "14 oz")

        # 250 g from 1 kg -> 750 g
        r2 = units.convert_for_item(
            requested_qty=250, requested_unit="g",
            item_qty=1, item_unit="kg", item_name="Mozzarella Cheese",
        )
        self.assertEqual(r2.status, units.ConversionStatus.OK)
        self.assertEqual(r2.display_after, "750 g")

        # Weight <-> volume for cheese MUST ask instead of guessing
        r3 = units.convert_for_item(
            requested_qty=1, requested_unit="cup",
            item_qty=200, item_unit="g", item_name="Cheddar Cheese",
        )
        self.assertEqual(r3.status, units.ConversionStatus.NEEDS_CONVERSION)

        # Slices of cheese stored by weight MUST ask instead of guessing
        r4 = units.convert_for_item(
            requested_qty=2, requested_unit="slices",
            item_qty=8, item_unit="oz", item_name="Swiss Cheese",
        )
        self.assertEqual(r4.status, units.ConversionStatus.NEEDS_CONVERSION)


class ConsumeAndRecipeApiTests(unittest.TestCase):
    def setUp(self):
        self.engine = create_engine(
            "sqlite:///:memory:",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=self.engine)
        self.SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=self.engine)

        def override_get_db():
            db = self.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        app.dependency_overrides[get_db] = override_get_db
        self.client = TestClient(app)

    def tearDown(self):
        app.dependency_overrides.clear()
        Base.metadata.drop_all(bind=self.engine)
        self.engine.dispose()

    def _add(self, **kwargs):
        res = self.client.post("/api/v1/fridge-items", json=kwargs)
        self.assertEqual(res.status_code, 201, res.text)
        return res.json()

    def test_end_to_end_consume_package_size_save_confirm_undo(self):
        # Add eggs with unknown carton size
        eggs = self._add(
            item_name="Large Eggs",
            category="Dairy",
            quantity=1,
            unit="carton",
        )
        # Try calculating 2 eggs -> asks for package size
        calc1 = self.client.post(
            "/api/v1/consume/calculate",
            json={"item_id": eggs["id"], "requested_quantity": 2, "requested_unit": "eggs"},
        )
        self.assertEqual(calc1.status_code, 200)
        self.assertEqual(calc1.json()["status"], "needs_package_size")
        self.assertTrue(calc1.json()["needs_package_size"])

        # Save package size once: 1 carton = 12 eggs
        pkg = self.client.patch(
            f"/api/v1/fridge-items/{eggs['id']}/package-size",
            json={"package_size_quantity": 12, "package_size_unit": "eggs"},
        )
        self.assertEqual(pkg.status_code, 200)
        self.assertEqual(pkg.json()["package_size_quantity"], 12)
        self.assertEqual(pkg.json()["package_size_unit"], "eggs")

        # Recalculate -> 12 eggs -> 10 eggs left
        calc2 = self.client.post(
            "/api/v1/consume/calculate",
            json={"item_id": eggs["id"], "requested_quantity": 2, "requested_unit": "eggs"},
        )
        self.assertEqual(calc2.status_code, 200)
        data = calc2.json()
        self.assertEqual(data["status"], "ready")
        self.assertEqual(data["display_before"], "12 eggs")
        self.assertEqual(data["display_after"], "10 eggs")

        # Confirm consume
        confirm = self.client.post(
            "/api/v1/consume/confirm",
            json={"updates": [{"item_id": eggs["id"], "amount_consumed": data["amount_consumed"]}]},
        )
        self.assertEqual(confirm.status_code, 200)
        undo_snaps = confirm.json()["undo"]
        after_qty = confirm.json()["updated_items"][0]["quantity"]
        primary, _ = units.format_inventory_display(after_qty, "carton", 12, "eggs")
        self.assertEqual(primary, "10 eggs left")

        # Undo restores full 1 carton
        undo = self.client.post("/api/v1/consume/undo", json={"snapshots": undo_snaps})
        self.assertEqual(undo.status_code, 200)
        self.assertAlmostEqual(undo.json()["updated_items"][0]["quantity"], 1.0, places=5)

    def test_consume_ai_preview_uses_code_math_only(self):
        milk = self._add(
            item_name="Whole Milk",
            category="Dairy",
            quantity=1,
            unit="gallon",
        )
        bread = self._add(
            item_name="Bread",
            category="Bakery",
            quantity=1,
            unit="loaf",
            package_size_quantity=20,
            package_size_unit="slices",
        )
        cheese = self._add(
            item_name="Cheddar Cheese",
            category="Dairy",
            quantity=200,
            unit="g",
        )
        inventory = [
            FridgeItemResponse.model_validate(milk),
            FridgeItemResponse.model_validate(bread),
            FridgeItemResponse.model_validate(cheese),
        ]
        # AI only extracts spoken quantity & unit — zero math!
        raw = ConsumeAIResult(
            entries=[
                ConsumeAIEntry(
                    spoken_text="2 cups of milk",
                    matched_item_id=milk["id"],
                    consumed_quantity=2,
                    consumed_unit="cups",
                ),
                ConsumeAIEntry(
                    spoken_text="2 slices of bread",
                    matched_item_id=bread["id"],
                    consumed_quantity=2,
                    consumed_unit="slices",
                ),
                ConsumeAIEntry(
                    spoken_text="1 cup of cheese",
                    matched_item_id=cheese["id"],
                    consumed_quantity=1,
                    consumed_unit="cups",
                ),
            ]
        )
        preview = build_consume_preview(raw, inventory)
        by_name = {e.item_name: e for e in preview}

        self.assertEqual(by_name["Whole Milk"].status, ConsumeStatus.READY)
        self.assertEqual(by_name["Whole Milk"].display_before, "16 cups")
        self.assertEqual(by_name["Whole Milk"].display_after, "14 cups")

        self.assertEqual(by_name["Bread"].status, ConsumeStatus.READY)
        self.assertEqual(by_name["Bread"].display_before, "20 slices")
        self.assertEqual(by_name["Bread"].display_after, "18 slices")

        self.assertEqual(by_name["Cheddar Cheese"].status, ConsumeStatus.NEEDS_CLARIFICATION)
        self.assertTrue(by_name["Cheddar Cheese"].needs_conversion)

    def test_recipe_availability_and_confirm_cook_with_undo(self):
        eggs = self._add(
            item_name="Large Eggs",
            category="Dairy",
            quantity=1,
            unit="carton",
            package_size_quantity=12,
            package_size_unit="eggs",
        )
        milk = self._add(
            item_name="Whole Milk",
            category="Dairy",
            quantity=1,
            unit="gallon",
        )
        butter = self._add(
            item_name="Butter",
            category="Dairy",
            quantity=1,
            unit="stick",
        )
        recipe = self.client.post(
            "/api/v1/recipes",
            json={
                "title": "French Toast Base",
                "steps": ["Whisk eggs and milk.", "Melt butter."],
                "ingredients": [
                    {"name": "Large Eggs", "quantity": 2, "unit": "eggs"},
                    {"name": "Whole Milk", "quantity": 2, "unit": "cups"},
                    {"name": "Butter", "quantity": 2, "unit": "tbsp"},
                    {"name": "Cheddar Cheese", "quantity": 4, "unit": "oz"},
                ],
            },
        ).json()

        # Viewing recipe checks availability WITHOUT subtracting
        fetched = self.client.get(f"/api/v1/recipes/{recipe['id']}").json()
        self.assertFalse(fetched["can_make"])  # Missing Cheddar Cheese
        ing_map = {i["name"]: i for i in fetched["ingredients"]}
        self.assertEqual(ing_map["Large Eggs"]["availability_status"], "enough")
        self.assertEqual(ing_map["Large Eggs"]["after_display"], "10 eggs")
        self.assertEqual(ing_map["Whole Milk"]["availability_status"], "enough")
        self.assertEqual(ing_map["Whole Milk"]["after_display"], "14 cups")
        self.assertEqual(ing_map["Butter"]["availability_status"], "enough")
        self.assertEqual(ing_map["Butter"]["after_display"], "6 tbsp")
        self.assertEqual(ing_map["Cheddar Cheese"]["availability_status"], "missing")

        # Verify inventory unchanged after GET
        inv_before = {i["id"]: i["quantity"] for i in self.client.get("/api/v1/fridge-items").json()}
        self.assertEqual(inv_before[eggs["id"]], 1.0)
        self.assertEqual(inv_before[milk["id"]], 1.0)
        self.assertEqual(inv_before[butter["id"]], 1.0)

        # Confirm cooking subtracts all deductible items
        updates = [
            {"item_id": ing_map[n]["matched_item_id"], "amount_consumed": ing_map[n]["amount_to_deduct"]}
            for n in ("Large Eggs", "Whole Milk", "Butter")
        ]
        cooked = self.client.post(f"/api/v1/recipes/{recipe['id']}/cook", json={"updates": updates})
        self.assertEqual(cooked.status_code, 200)
        inv_after = {i["id"]: i["quantity"] for i in self.client.get("/api/v1/fridge-items").json()}
        self.assertAlmostEqual(inv_after[milk["id"]], 0.875, places=5)
        self.assertAlmostEqual(inv_after[butter["id"]], 0.75, places=5)
        egg_primary, _ = units.format_inventory_display(inv_after[eggs["id"]], "carton", 12, "eggs")
        self.assertEqual(egg_primary, "10 eggs left")

        # Undo restores all three
        undo = self.client.post("/api/v1/consume/undo", json={"snapshots": cooked.json()["undo"]})
        self.assertEqual(undo.status_code, 200)
        inv_restored = {i["id"]: i["quantity"] for i in self.client.get("/api/v1/fridge-items").json()}
        self.assertAlmostEqual(inv_restored[eggs["id"]], 1.0, places=5)
        self.assertAlmostEqual(inv_restored[milk["id"]], 1.0, places=5)
        self.assertAlmostEqual(inv_restored[butter["id"]], 1.0, places=5)


if __name__ == "__main__":
    unittest.main()
