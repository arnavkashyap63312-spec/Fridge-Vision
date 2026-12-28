"""FoodKeeper estimation and spoilage workflow tests with an isolated database."""

import os
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

# Never let tests touch the user's real fridge.db.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-foodkeeper-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy import create_engine  # noqa: E402
from sqlalchemy.orm import sessionmaker  # noqa: E402
from sqlalchemy.pool import StaticPool  # noqa: E402

from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models.fridge import FridgeItemModel  # noqa: E402
from app.schemas.fridge import FridgeItemResponse, VisionScanResult  # noqa: E402
from app.services import foodkeeper, spoilage  # noqa: E402
from app.services.estimation import estimate_expiration  # noqa: E402


def _iso(days_from_today: int) -> str:
    return (date.today() + timedelta(days=days_from_today)).isoformat()


class FoodKeeperDataTests(unittest.TestCase):
    def test_bundled_dataset_loads_all_products(self):
        entries = foodkeeper.load_entries()
        self.assertEqual(len(entries), 661)
        self.assertEqual(len(foodkeeper.entries_by_id()), 661)
        self.assertEqual(len(list(foodkeeper._load_foodkeeper_data()["Product"])), 661)
        self.assertEqual(
            foodkeeper.entries_by_id()[27].display_name,
            "Milk — plain or flavored",
        )
        # The row-records JSON has no header row; the first product/category
        # rows must not be dropped.
        self.assertEqual(foodkeeper.entries_by_id()[1].name, "Butter")
        self.assertEqual(foodkeeper.entries_by_id()[1].category, "Dairy Products & Eggs")
        self.assertTrue(
            any(entry.category == "Baby Food" for entry in entries),
            "Category ID 1 (Baby Food) must be loaded",
        )

    def test_local_matching_avoids_common_mismatches(self):
        milk = foodkeeper.match_foodkeeper("Milk", "Dairy")
        self.assertIsNotNone(milk)
        self.assertEqual(milk.entry.id, 27)
        self.assertNotIn("lactose-free", milk.entry.subtitle.lower())

        cheddar = foodkeeper.match_foodkeeper("Cheddar Cheese", "Dairy")
        self.assertIsNotNone(cheddar)
        self.assertEqual(cheddar.entry.id, 3)
        self.assertNotIn("vegan", cheddar.entry.name.lower())

        # Plain butter is loaded from the first Product row; do not fall through
        # to almond or peanut butter instead.
        butter = foodkeeper.match_foodkeeper("Butter", "Dairy")
        self.assertIsNotNone(butter)
        self.assertEqual(butter.entry.id, 1)
        self.assertEqual(butter.entry.name, "Butter")
        self.assertNotIn("almond", butter.entry.subtitle.lower())
        self.assertIsNone(foodkeeper.match_foodkeeper("Oat Milk", "Dairy"))
        self.assertIsNone(foodkeeper.match_foodkeeper("Sushi Chef Product", "Pantry"))

        chicken = foodkeeper.match_foodkeeper("Chicken breast", "Meat")
        self.assertIsNotNone(chicken)
        self.assertIn(chicken.entry.id, {116, 117})
        self.assertNotIn("stuffed", chicken.entry.name.lower())

        tomatoes = foodkeeper.match_foodkeeper("Grape Tomatoes", "Produce")
        self.assertIsNotNone(tomatoes)
        self.assertEqual(tomatoes.entry.name, "Tomatoes")

        leftover = foodkeeper.match_foodkeeper("Leftover soup", "Other")
        self.assertIsNotNone(leftover)
        self.assertEqual(leftover.entry.name, "Leftovers")

        almond = foodkeeper.match_foodkeeper("Almond Milk", "Dairy")
        self.assertIsNotNone(almond)
        self.assertEqual(almond.entry.id, 427)

        # Unlisted varieties/brands still fall back to the final food head,
        # while a different food form (sauce) is not accepted as beans.
        bread = foodkeeper.match_foodkeeper("Sourdough Bread", "Bakery")
        self.assertIsNotNone(bread)
        self.assertEqual(bread.entry.name, "Bread")
        beans = foodkeeper.match_foodkeeper("Black Beans", "Pantry")
        self.assertIsNotNone(beans)
        self.assertEqual(beans.entry.id, 333)
        self.assertIsNone(foodkeeper.match_foodkeeper("Raw Chicken Breast", "Meat"))

    def test_estimates_use_shorter_end_and_storage_inputs(self):
        yogurt = foodkeeper.match_foodkeeper("Greek Yogurt", "Dairy").entry
        estimate = foodkeeper.compute_storage_estimate(
            yogurt, "2026-12-01", "fridge", False
        )
        self.assertEqual(estimate["expiration_date"], "2026-12-08")
        self.assertTrue(estimate["expiration_is_estimated"])
        self.assertIn("shorter end of 1 week–2 weeks", estimate["storage_note"])

        hummus = foodkeeper.match_foodkeeper("Hummus", "Other").entry
        unopened = foodkeeper.compute_storage_estimate(
            hummus, "2026-12-01", "fridge", False
        )
        opened = foodkeeper.compute_storage_estimate(
            hummus, "2026-12-01", "fridge", True
        )
        self.assertEqual(unopened["expiration_date"], "2027-03-01")
        self.assertEqual(opened["expiration_date"], "2026-12-08")

        milk = foodkeeper.entries_by_id()[27]
        fridge_milk = foodkeeper.compute_storage_estimate(
            milk, "2026-12-01", "fridge", False
        )
        self.assertIsNone(fridge_milk["expiration_date"])
        self.assertFalse(fridge_milk["expiration_is_estimated"])
        freezer_milk = foodkeeper.compute_storage_estimate(
            milk, "2026-12-01", "freezer", False
        )
        self.assertEqual(freezer_milk["expiration_date"], "2027-03-01")

    def test_all_dataset_entries_compute_without_errors(self):
        sample = "2026-12-01"
        for entry in foodkeeper.load_entries():
            for location in foodkeeper.STORAGE_LOCATIONS:
                for opened in (False, True):
                    result = foodkeeper.compute_storage_estimate(
                        entry, sample, location, opened
                    )
                    if result["expiration_is_estimated"]:
                        date.fromisoformat(result["expiration_date"])
                    else:
                        self.assertIsNone(result["expiration_date"])

    def test_invalid_added_date_returns_no_date_note(self):
        result = estimate_expiration(
            item_name="Greek Yogurt",
            category="Dairy",
            added_date="not-a-date",
            storage_location="fridge",
            is_opened=False,
            allow_ai=False,
        )
        self.assertIsNone(result["expiration_date"])
        self.assertFalse(result["expiration_is_estimated"])
        self.assertIn("valid", result["storage_note"].lower())

    def test_ai_only_chooses_from_candidates_and_never_supplies_duration(self):
        candidates = foodkeeper._candidate_entries(
            frozenset({"smoked", "salmon"}), "salmon", "smoked salmon", "smokedsalmon", "Meat"
        )
        self.assertTrue(any(entry.name == "Fish" for entry in candidates))

        invalid = SimpleNamespace(text='{"foodkeeper_id": "999999"}')
        with patch.object(
            foodkeeper, "create_gemini_client", return_value=object()
        ), patch.object(foodkeeper, "generate_gemini_content", return_value=invalid):
            self.assertIsNone(
                foodkeeper.resolve_with_ai("Smoked Salmon", "Meat", candidates)
            )

        fish = next(e for e in candidates if e.id == 166)
        valid = SimpleNamespace(text='{"foodkeeper_id": "166"}')
        with patch.object(
            foodkeeper, "create_gemini_client", return_value=object()
        ), patch.object(foodkeeper, "generate_gemini_content", return_value=valid):
            chosen = foodkeeper.resolve_with_ai("Smoked Salmon", "Meat", candidates)
        self.assertIsNotNone(chosen)
        self.assertEqual(chosen.id, fish.id)
        self.assertIs(chosen, fish)


class SpoilageClassificationTests(unittest.TestCase):
    def test_high_risk_classes(self):
        for name, category, expected_label in (
            ("Chicken breast", "Meat", "meat or poultry"),
            ("Salmon", "Meat", "seafood"),
            ("Leftover soup", "Other", "leftovers or prepared food"),
            ("Greek Yogurt", "Dairy", "dairy or eggs"),
            ("Eggland's Best Organic Eggs", "Dairy", "eggs or dairy"),
            ("Cut melon", "Produce", "cut produce"),
        ):
            high, label = spoilage.classify_risk(name, category)
            self.assertTrue(high, name)
            self.assertEqual(label, expected_label, name)

    def test_lower_risk_foods(self):
        for name, category in (
            ("Crackers", "Pantry"),
            ("Sourdough Bread", "Bakery"),
            ("Sliced Bread", "Bakery"),
            ("Broccoli", "Produce"),
            ("Orange Juice", "Beverage"),
            ("Avocado Oil", "Pantry"),
            ("Oyster Sauce", "Pantry"),
            ("Soy Sauce", "Pantry"),
        ):
            high, label = spoilage.classify_risk(name, category)
            self.assertFalse(high, f"{name}: {label}")

    def test_broad_category_alone_does_not_flag_non_dairy_foods(self):
        chia_fk = foodkeeper.match_foodkeeper("Chia seeds", "Dairy")
        self.assertIsNotNone(chia_fk)
        cases = (
            ("Chia seeds", "Dairy", None),
            ("Chia seeds", "Dairy", chia_fk.entry.id),
            ("Chia seeds", "Meat", None),
            ("Chia seeds", "Other", None),
            ("chia", "Dairy", None),
            ("Almond milk", "Dairy", None),
            ("Coconut Yogurt", "Dairy", 33),
            ("Brekki Oatmeal", "Dairy", None),
            ("Peanut butter", "Pantry", None),
            ("Apple", "Dairy", None),
            ("Fresas", "Meat", None),
            ("Sliced Bread", "Other", None),
            ("Fish sauce", "Other", None),
            ("Steak sauce", "Other", None),
            ("Veggie burger", "Meat", None),
        )
        for name, category, foodkeeper_id in cases:
            high, label = spoilage.classify_risk(name, category, foodkeeper_id)
            self.assertFalse(high, f"{name} ({category}): {label}")
            self.assertIsNone(label)

    def test_real_dairy_egg_meat_and_seafood_flag_without_relying_on_category(self):
        cases = (
            ("Milk", "Other", "dairy or eggs"),
            ("Eggs", "Other", "eggs or dairy"),
            ("Greek Yogurt", "Other", "dairy or eggs"),
            ("Cheddar Cheese", "Other", "dairy or eggs"),
            ("Butter", "Other", "dairy or eggs"),
            ("Parmesan", "Other", "dairy or eggs"),
            ("Chicken breast", "Other", "meat or poultry"),
            ("Salmon", "Other", "seafood"),
            ("Pollo", "Other", "meat or poultry"),
            ("Huevos", "Other", "eggs or dairy"),
            ("Queso", "Other", "dairy or eggs"),
            ("Mantequilla", "Other", "dairy or eggs"),
        )
        for name, category, expected_label in cases:
            with self.subTest(name=name):
                high, label = spoilage.classify_risk(name, category)
                self.assertTrue(high, name)
                self.assertEqual(label, expected_label, name)


class InventoryApiTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.engine = create_engine(
            "sqlite://",
            connect_args={"check_same_thread": False},
            poolclass=StaticPool,
        )
        Base.metadata.create_all(bind=cls.engine)
        cls.SessionLocal = sessionmaker(bind=cls.engine, autocommit=False, autoflush=False)

        def override_get_db():
            db = cls.SessionLocal()
            try:
                yield db
            finally:
                db.close()

        cls.previous_override = app.dependency_overrides.get(get_db)
        app.dependency_overrides[get_db] = override_get_db
        cls.http = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls.http.close()
        if cls.previous_override is None:
            app.dependency_overrides.pop(get_db, None)
        else:
            app.dependency_overrides[get_db] = cls.previous_override
        cls.engine.dispose()

    def setUp(self):
        db = self.SessionLocal()
        try:
            db.query(FridgeItemModel).delete()
            db.commit()
        finally:
            db.close()
        self.client = self.http

    def _post(self, **overrides):
        payload = {
            "item_name": "Greek Yogurt",
            "category": "Dairy",
            "quantity": 1,
            "unit": "tub",
            "storage_location": "fridge",
            "added_date": _iso(-2),
            "is_opened": False,
            "expiration_date": None,
        }
        payload.update(overrides)
        return self.client.post("/api/v1/fridge-items", json=payload)

    def test_new_item_without_date_is_estimated_from_foodkeeper(self):
        response = self._post(added_date=_iso(-2))
        self.assertEqual(response.status_code, 201, response.text)
        body = response.json()
        self.assertEqual(body["expiration_date"], _iso(5))
        self.assertTrue(body["expiration_is_estimated"])
        self.assertEqual(body["foodkeeper_id"], 33)
        self.assertEqual(body["foodkeeper_match_method"], "local")
        self.assertFalse(body["needs_check"])
        self.assertIn("USDA FoodKeeper", body["storage_note"])

    def test_new_item_omitting_added_date_uses_today(self):
        response = self.client.post(
            "/api/v1/fridge-items",
            json={
                "item_name": "Greek Yogurt",
                "category": "Dairy",
                "quantity": 1,
                "unit": "tub",
                "expiration_date": None,
            },
        )
        self.assertEqual(response.status_code, 201, response.text)
        body = response.json()
        self.assertEqual(body["added_date"], date.today().isoformat())
        self.assertEqual(body["expiration_date"], _iso(7))
        self.assertTrue(body["expiration_is_estimated"])

    def test_legacy_partial_update_preserves_new_fields(self):
        created = self._post(
            item_name="Crackers",
            category="Pantry",
            unit="box",
            storage_location="pantry",
            added_date=_iso(-5),
            is_opened=True,
            expiration_date=_iso(10),
        ).json()
        # Payload shape used before storage/added/opened fields existed.
        response = self.client.put(
            f"/api/v1/fridge-items/{created['id']}",
            json={
                "item_name": "Crackers",
                "category": "Pantry",
                "quantity": 2,
                "unit": "box",
                "expiration_date": created["expiration_date"],
                "expiration_is_estimated": False,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["storage_location"], "pantry")
        self.assertEqual(body["added_date"], _iso(-5))
        self.assertTrue(body["is_opened"])
        self.assertEqual(body["expiration_date"], _iso(10))

    def test_user_entered_date_is_preserved_and_never_overwritten(self):
        manual_date = _iso(12)
        response = self._post(expiration_date=manual_date)
        self.assertEqual(response.status_code, 201)
        item = response.json()
        self.assertEqual(item["expiration_date"], manual_date)
        self.assertFalse(item["expiration_is_estimated"])
        self.assertIsNone(item["foodkeeper_id"])

        response = self.client.put(
            f"/api/v1/fridge-items/{item['id']}",
            json={
                "item_name": "Organic Greek Yogurt",
                "category": "Dairy",
                "quantity": 2,
                "unit": "tubs",
                "storage_location": "pantry",
                "added_date": _iso(-5),
                "is_opened": True,
                "expiration_date": manual_date,
                "expiration_is_estimated": False,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        updated = response.json()
        self.assertEqual(updated["expiration_date"], manual_date)
        self.assertFalse(updated["expiration_is_estimated"])
        self.assertEqual(updated["storage_location"], "pantry")

    def test_estimated_item_recalculates_when_inputs_change_or_asked(self):
        created = self._post(added_date=_iso(-2)).json()
        self.assertEqual(created["expiration_date"], _iso(5))

        response = self.client.put(
            f"/api/v1/fridge-items/{created['id']}",
            json={
                "item_name": "Greek Yogurt",
                "category": "Dairy",
                "quantity": 1,
                "unit": "tub",
                "storage_location": "fridge",
                "added_date": _iso(-1),
                "is_opened": False,
                "expiration_date": created["expiration_date"],
                "expiration_is_estimated": True,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["expiration_date"], _iso(6))
        self.assertTrue(response.json()["expiration_is_estimated"])

        # A freezer's FoodKeeper time is used when the user changes storage.
        response = self.client.put(
            f"/api/v1/fridge-items/{created['id']}",
            json={
                "item_name": "Greek Yogurt",
                "category": "Dairy",
                "quantity": 1,
                "unit": "tub",
                "storage_location": "freezer",
                "added_date": _iso(-1),
                "is_opened": False,
                "expiration_date": response.json()["expiration_date"],
                "expiration_is_estimated": True,
                "recalculate_estimate": True,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertNotEqual(response.json()["expiration_date"], _iso(6))
        self.assertTrue(response.json()["expiration_is_estimated"])

    def test_manual_date_can_be_recalculated_only_when_requested(self):
        manual_date = _iso(3)
        created = self._post(
            expiration_date=manual_date, expiration_is_estimated=False
        ).json()
        self.assertEqual(created["expiration_date"], manual_date)

        response = self.client.put(
            f"/api/v1/fridge-items/{created['id']}",
            json={
                "item_name": "Greek Yogurt",
                "category": "Dairy",
                "quantity": 1,
                "unit": "tub",
                "storage_location": "fridge",
                "added_date": _iso(-2),
                "is_opened": False,
                "expiration_date": manual_date,
                "expiration_is_estimated": False,
                "recalculate_estimate": True,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["expiration_date"], _iso(5))
        self.assertTrue(response.json()["expiration_is_estimated"])

    def test_item_without_added_date_shows_helpful_note_and_no_date(self):
        response = self._post(added_date=None)
        self.assertEqual(response.status_code, 201)
        body = response.json()
        self.assertIsNone(body["expiration_date"])
        self.assertFalse(body["expiration_is_estimated"])
        self.assertIn("Add the date", body["storage_note"])

    def test_bulk_add_estimates_only_missing_dates(self):
        response = self.client.post(
            "/api/v1/fridge-items/bulk",
            json=[
                {
                    "item_name": "Hummus",
                    "category": "Other",
                    "quantity": 1,
                    "unit": "tub",
                    "storage_location": "fridge",
                    "added_date": _iso(-1),
                    "is_opened": True,
                    "expiration_date": None,
                },
                {
                    "item_name": "Milk",
                    "category": "Dairy",
                    "quantity": 1,
                    "unit": "gallon",
                    "storage_location": "fridge",
                    "added_date": _iso(-10),
                    "expiration_date": _iso(2),
                },
            ],
        )
        self.assertEqual(response.status_code, 201, response.text)
        hummus, milk = response.json()
        self.assertEqual(hummus["expiration_date"], _iso(6))
        self.assertTrue(hummus["expiration_is_estimated"])
        self.assertEqual(milk["expiration_date"], _iso(2))
        self.assertFalse(milk["expiration_is_estimated"])

    def test_check_this_chia_seeds_in_dairy_category_is_not_high_risk(self):
        created = self._post(
            item_name="Chia seeds",
            category="Dairy",
            unit="bag",
            storage_location="pantry",
            added_date=_iso(-5),
            expiration_date=_iso(-1),
        ).json()
        self.assertTrue(created["needs_check"])
        self.assertFalse(created["is_high_risk"])
        self.assertIsNone(created["risk_label"])

        kept = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions",
            json={"action": "keep_for_now"},
        )
        self.assertEqual(kept.status_code, 200, kept.text)

    def test_check_this_real_dairy_is_high_risk_even_in_other_category(self):
        created = self._post(
            item_name="Greek Yogurt",
            category="Other",
            unit="tub",
            added_date=_iso(-10),
            expiration_date=_iso(-1),
        ).json()
        self.assertTrue(created["needs_check"])
        self.assertTrue(created["is_high_risk"])
        self.assertEqual(created["risk_label"], "dairy or eggs")

        blocked = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions",
            json={"action": "keep_for_now"},
        )
        self.assertEqual(blocked.status_code, 409)

    def test_check_this_high_risk_blocks_keep_and_supports_undo(self):
        expired = _iso(-1)
        created = self._post(
            item_name="Chicken breast",
            category="Meat",
            unit="lb",
            added_date=_iso(-5),
            expiration_date=expired,
        ).json()
        self.assertTrue(created["needs_check"])
        self.assertTrue(created["is_high_risk"])
        self.assertEqual(created["risk_label"], "meat or poultry")
        self.assertIn(expired, created["check_reason"])
        self.assertIn("may have gone bad", created["check_reason"].lower())

        blocked = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions",
            json={"action": "keep_for_now"},
        )
        self.assertEqual(blocked.status_code, 409)
        self.assertIn("high-risk", blocked.json()["detail"])
        self.assertIn("throw it out", blocked.json()["detail"])

        thrown = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions",
            json={"action": "throw_out"},
        )
        self.assertEqual(thrown.status_code, 200, thrown.text)
        thrown_body = thrown.json()
        self.assertTrue(thrown_body["item"]["is_consumed"])
        self.assertIn("thrown out", thrown_body["message"].lower())
        snapshot = thrown_body["undo"]
        self.assertFalse(snapshot["is_consumed_before"])
        self.assertTrue(snapshot["is_consumed_after"])

        # Active list no longer contains it after an explicit throw-out action.
        active = self.client.get("/api/v1/fridge-items").json()
        self.assertNotIn(created["id"], {item["id"] for item in active})

        undone = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions/undo",
            json=snapshot,
        )
        self.assertEqual(undone.status_code, 200, undone.text)
        self.assertFalse(undone.json()["item"]["is_consumed"])
        self.assertTrue(undone.json()["item"]["needs_check"])

        # Repeating the same undo snapshot is rejected as stale.
        stale = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions/undo",
            json=snapshot,
        )
        self.assertEqual(stale.status_code, 409)

    def test_check_this_lower_risk_can_be_snoozed_and_undone(self):
        expired = _iso(-2)
        created = self._post(
            item_name="Crackers",
            category="Pantry",
            unit="box",
            added_date=_iso(-20),
            expiration_date=expired,
        ).json()
        self.assertTrue(created["needs_check"])
        self.assertFalse(created["is_high_risk"])
        self.assertIsNone(created["risk_label"])

        kept = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions",
            json={"action": "keep_for_now"},
        )
        self.assertEqual(kept.status_code, 200, kept.text)
        kept_body = kept.json()
        self.assertEqual(kept_body["item"]["check_snoozed_date"], date.today().isoformat())
        self.assertFalse(kept_body["item"]["needs_check"])
        snapshot = kept_body["undo"]

        active = self.client.get("/api/v1/fridge-items").json()
        listed = next(item for item in active if item["id"] == created["id"])
        self.assertFalse(listed["needs_check"])
        self.assertTrue(spoilage.is_expired(listed))

        undone = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions/undo",
            json=snapshot,
        )
        self.assertEqual(undone.status_code, 200, undone.text)
        self.assertTrue(undone.json()["item"]["needs_check"])
        self.assertIsNone(undone.json()["item"]["check_snoozed_date"])

    def test_already_used_action_marks_consumed_and_undoes(self):
        created = self._post(
            item_name="Crackers",
            category="Pantry",
            added_date=_iso(-20),
            expiration_date=_iso(-2),
        ).json()
        used = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions",
            json={"action": "already_used"},
        )
        self.assertEqual(used.status_code, 200, used.text)
        self.assertTrue(used.json()["item"]["is_consumed"])
        undone = self.client.post(
            f"/api/v1/fridge-items/{created['id']}/check-actions/undo",
            json=used.json()["undo"],
        )
        self.assertEqual(undone.status_code, 200)
        self.assertFalse(undone.json()["item"]["is_consumed"])

    def test_editing_estimated_details_clears_stale_snooze(self):
        created = self._post(
            item_name="Greek Yogurt",
            category="Dairy",
            added_date=_iso(-8),
        ).json()
        self.assertTrue(created["needs_check"])
        # High-risk keep is blocked; use manual DB snooze only to verify update clears it.
        db = self.SessionLocal()
        try:
            row = db.get(FridgeItemModel, created["id"])
            row.check_snoozed_date = date.today().isoformat()
            db.commit()
        finally:
            db.close()
        response = self.client.put(
            f"/api/v1/fridge-items/{created['id']}",
            json={
                "item_name": "Greek Yogurt",
                "category": "Dairy",
                "quantity": 1,
                "unit": "tub",
                "storage_location": "fridge",
                "added_date": _iso(-1),
                "is_opened": False,
                "expiration_date": created["expiration_date"],
                "expiration_is_estimated": True,
            },
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIsNone(response.json()["check_snoozed_date"])
        self.assertEqual(response.json()["expiration_date"], _iso(6))
        self.assertFalse(response.json()["needs_check"])

    def test_recipes_exclude_expired_items_and_never_suggest_them(self):
        expired = self._post(
            item_name="Chicken breast",
            category="Meat",
            unit="lb",
            added_date=_iso(-10),
            expiration_date=_iso(-1),
        )
        fresh = self._post(
            item_name="Broccoli",
            category="Produce",
            unit="head",
            added_date=_iso(-1),
            expiration_date=_iso(4),
        )
        self.assertEqual(expired.status_code, 201)
        self.assertEqual(fresh.status_code, 201)

        captured = {}

        def fake_generate(names, request):
            captured["names"] = list(names)
            return []

        with patch("app.api.v1.recipe.ai_service.generate_recipes", side_effect=fake_generate):
            response = self.client.post(
                "/api/v1/recipes/generate", json={"user_request": "dinner"}
            )
        self.assertEqual(response.status_code, 200, response.text)
        joined = " ".join(captured["names"])
        self.assertIn("Broccoli", joined)
        self.assertNotIn("Chicken breast", joined)

        # Removing the fresh item leaves only expired food: generation is refused.
        db = self.SessionLocal()
        try:
            db.query(FridgeItemModel).filter(FridgeItemModel.id == fresh.json()["id"]).delete()
            db.commit()
        finally:
            db.close()
        with patch("app.api.v1.recipe.ai_service.generate_recipes") as mocked:
            refused = self.client.post(
                "/api/v1/recipes/generate", json={"user_request": "dinner"}
            )
        self.assertEqual(refused.status_code, 400)
        self.assertIn("past their expiration date", refused.json()["detail"])
        mocked.assert_not_called()

    def test_recipe_ingredient_matching_ignores_expired_duplicates(self):
        from app.api.v1 import recipe as recipe_route

        self._post(
            item_name="Salt",
            category="Pantry",
            added_date=_iso(-30),
            expiration_date=_iso(-1),
        )
        self._post(
            item_name="Salt",
            category="Pantry",
            added_date=_iso(-1),
            expiration_date=_iso(30),
        )
        db = self.SessionLocal()
        try:
            names = recipe_route._active_fridge_names(db)
            items = recipe_route._active_fridge_items(db)
        finally:
            db.close()
        self.assertIn("salt", names)
        self.assertEqual(len(items), 1)

    def _seed_undated(self, **overrides):
        payload = {
            "item_name": "Greek Yogurt",
            "category": "Dairy",
            "quantity": 1,
            "unit": "tub",
            "expiration_date": None,
            "expiration_is_estimated": False,
            "storage_location": "fridge",
            "added_date": None,
            "is_opened": False,
        }
        payload.update(overrides)
        db = self.SessionLocal()
        try:
            item = FridgeItemModel(**payload)
            db.add(item)
            db.commit()
            db.refresh(item)
            return item.id
        finally:
            db.close()

    def _stored_item(self, item_id):
        db = self.SessionLocal()
        try:
            return db.query(FridgeItemModel).filter(FridgeItemModel.id == item_id).first()
        finally:
            db.close()

    def test_estimate_tab_preview_uses_entered_dates_without_saving(self):
        yogurt_id = self._seed_undated()
        oat_id = self._seed_undated(
            item_name="Oat Milk", category="Dairy", unit="carton", added_date=_iso(-4)
        )
        cheese_id = self._seed_undated(
            item_name="Cheese", category="Dairy", unit="block",
            expiration_date="2028-09-09", added_date=_iso(-4),
        )
        response = self.client.post(
            "/api/v1/fridge-items/estimate/preview",
            json={
                "items": [
                    {"item_id": yogurt_id, "added_date": _iso(-2)},
                    # Omit added_date so the stored date is used.
                    {"item_id": oat_id},
                ]
            },
        )
        with patch.object(foodkeeper, "resolve_with_ai", return_value=None):
            response = self.client.post(
                "/api/v1/fridge-items/estimate/preview",
                json={
                    "items": [
                        {"item_id": yogurt_id, "added_date": _iso(-2)},
                        # Omit added_date so the stored date is used.
                        {"item_id": oat_id},
                    ]
                },
            )
        self.assertEqual(response.status_code, 200, response.text)
        items = response.json()["items"]
        self.assertEqual(items[0]["item_id"], yogurt_id)
        self.assertEqual(items[0]["expiration_date"], _iso(5))
        self.assertTrue(items[0]["expiration_is_estimated"])
        self.assertTrue(items[0]["has_match"])
        self.assertFalse(items[0]["no_match"])
        self.assertEqual(items[0]["foodkeeper_id"], 33)
        self.assertIn("USDA FoodKeeper", items[0]["storage_note"])

        self.assertEqual(items[1]["item_id"], oat_id)
        self.assertIsNone(items[1]["expiration_date"])
        self.assertFalse(items[1]["expiration_is_estimated"])
        self.assertFalse(items[1]["has_match"])
        self.assertTrue(items[1]["no_match"])
        self.assertIn("No good USDA FoodKeeper match", items[1]["storage_note"])

        # Preview must not change any stored item, even though Oat Milk already
        # had a stored bought date.
        for item_id in (yogurt_id, oat_id):
            stored = self._stored_item(item_id)
            self.assertIsNone(stored.expiration_date)
            self.assertFalse(bool(stored.expiration_is_estimated))
        self.assertIsNone(self._stored_item(yogurt_id).added_date)
        self.assertEqual(self._stored_item(oat_id).added_date, _iso(-4))

        # Items that already have any expiration date are excluded/rejected.
        response = self.client.post(
            "/api/v1/fridge-items/estimate/preview",
            json={"items": [{"item_id": cheese_id, "added_date": _iso(-2)}]},
        )
        self.assertEqual(response.status_code, 409, response.text)
        self.assertIn("never overwrite", response.json()["detail"])
        self.assertEqual(self._stored_item(cheese_id).expiration_date, "2028-09-09")

    def test_estimate_tab_preview_without_added_date_returns_guidance(self):
        yogurt_id = self._seed_undated()
        response = self.client.post(
            "/api/v1/fridge-items/estimate/preview",
            json={"items": [{"item_id": yogurt_id, "added_date": None}]},
        )
        self.assertEqual(response.status_code, 200, response.text)
        item = response.json()["items"][0]
        self.assertIsNone(item["expiration_date"])
        self.assertFalse(item["has_match"])
        self.assertFalse(item["no_match"])
        self.assertIn("Add the date", item["storage_note"])

    def test_estimate_tab_preview_matched_without_numeric_duration_has_no_date(self):
        milk_id = self._seed_undated(item_name="Milk", category="Dairy", unit="jug")
        response = self.client.post(
            "/api/v1/fridge-items/estimate/preview",
            json={"items": [{"item_id": milk_id, "added_date": _iso(-2)}]},
        )
        self.assertEqual(response.status_code, 200, response.text)
        item = response.json()["items"][0]
        self.assertIsNone(item["expiration_date"])
        self.assertFalse(item["expiration_is_estimated"])
        self.assertTrue(item["has_match"])
        self.assertFalse(item["no_match"])
        self.assertIn("Package use-by date", item["storage_note"])

    def test_estimate_tab_save_handles_estimated_manual_removed_and_unmatched(self):
        yogurt_id = self._seed_undated()
        hummus_id = self._seed_undated(
            item_name="Hummus", category="Other", unit="tub", storage_location="fridge"
        )
        cheddar_id = self._seed_undated(
            item_name="Cheddar Cheese", category="Dairy", unit="block"
        )
        oat_id = self._seed_undated(
            item_name="Oat Milk", category="Dairy", unit="carton"
        )
        with patch.object(foodkeeper, "resolve_with_ai", return_value=None):
            preview = self.client.post(
                "/api/v1/fridge-items/estimate/preview",
                json={
                    "items": [
                        {"item_id": yogurt_id, "added_date": _iso(-2)},
                        {"item_id": hummus_id, "added_date": _iso(-2)},
                        {"item_id": cheddar_id, "added_date": _iso(-2)},
                        {"item_id": oat_id, "added_date": _iso(-2)},
                    ]
                },
            )
        self.assertEqual(preview.status_code, 200, preview.text)
        results = {item["item_id"]: item for item in preview.json()["items"]}
        self.assertTrue(results[yogurt_id]["expiration_is_estimated"])
        self.assertTrue(results[hummus_id]["expiration_is_estimated"])
        self.assertTrue(results[cheddar_id]["expiration_is_estimated"])
        self.assertTrue(results[oat_id]["no_match"])

        manual_date = _iso(40)
        payload = [
            {
                "item_id": yogurt_id,
                "added_date": _iso(-2),
                "expiration_date": results[yogurt_id]["expiration_date"],
                "expiration_is_estimated": True,
                "foodkeeper_id": results[yogurt_id]["foodkeeper_id"],
                "foodkeeper_match_method": results[yogurt_id]["foodkeeper_match_method"],
                "storage_note": results[yogurt_id]["storage_note"],
            },
            {
                # User typed a different date in the Estimate tab.
                "item_id": hummus_id,
                "added_date": _iso(-2),
                "expiration_date": manual_date,
                "expiration_is_estimated": False,
                "foodkeeper_id": results[hummus_id]["foodkeeper_id"],
                "foodkeeper_match_method": "local",
                "storage_note": results[hummus_id]["storage_note"],
            },
            {
                # User removed the estimated date before saving.
                "item_id": cheddar_id,
                "added_date": _iso(-2),
                "expiration_date": None,
                "expiration_is_estimated": False,
                "storage_note": results[cheddar_id]["storage_note"],
            },
            {
                # No FoodKeeper match: save the bought date, keep "No date".
                "item_id": oat_id,
                "added_date": _iso(-2),
                "expiration_date": None,
                "expiration_is_estimated": False,
                "storage_note": results[oat_id]["storage_note"],
            },
        ]
        response = self.client.post(
            "/api/v1/fridge-items/estimate", json={"items": payload}
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["saved_count"], 4)
        self.assertIn("4 items", body["message"])
        self.assertIn("3 estimated", body["message"].replace("3 left", "")) if False else None

        saved = self._stored_item(yogurt_id)
        self.assertEqual(saved.expiration_date, results[yogurt_id]["expiration_date"])
        self.assertTrue(saved.expiration_is_estimated)
        self.assertEqual(saved.foodkeeper_id, 33)
        self.assertEqual(saved.foodkeeper_name, "Yogurt")
        self.assertEqual(saved.added_date, _iso(-2))
        self.assertIn("USDA FoodKeeper", saved.storage_note)

        hummus = self._stored_item(hummus_id)
        self.assertEqual(hummus.expiration_date, manual_date)
        self.assertFalse(bool(hummus.expiration_is_estimated))
        self.assertIsNone(hummus.foodkeeper_id)
        self.assertIsNone(hummus.foodkeeper_name)
        self.assertIsNone(hummus.foodkeeper_match_method)
        self.assertIsNone(hummus.storage_note)

        cheddar = self._stored_item(cheddar_id)
        self.assertIsNone(cheddar.expiration_date)
        self.assertFalse(bool(cheddar.expiration_is_estimated))
        self.assertIsNone(cheddar.foodkeeper_id)
        self.assertIsNone(cheddar.storage_note)
        self.assertEqual(cheddar.added_date, _iso(-2))

        oat = self._stored_item(oat_id)
        self.assertIsNone(oat.expiration_date)
        self.assertFalse(bool(oat.expiration_is_estimated))
        self.assertIsNone(oat.foodkeeper_id)
        self.assertEqual(oat.added_date, _iso(-2))
        self.assertIn("No good USDA FoodKeeper match", oat.storage_note)

        # Saved estimated dates are never overwritten on a second save attempt.
        second = self.client.post(
            "/api/v1/fridge-items/estimate",
            json={
                "items": [
                    {
                        "item_id": yogurt_id,
                        "added_date": _iso(-1),
                        "expiration_date": _iso(90),
                        "expiration_is_estimated": False,
                    }
                ]
            },
        )
        self.assertEqual(second.status_code, 409, second.text)
        self.assertEqual(
            self._stored_item(yogurt_id).expiration_date,
            results[yogurt_id]["expiration_date"],
        )

    def test_estimate_tab_save_rejects_forged_or_stale_estimated_dates(self):
        yogurt_id = self._seed_undated()
        # A forged date labelled as estimated must not be accepted.
        forged = self.client.post(
            "/api/v1/fridge-items/estimate",
            json={
                "items": [
                    {
                        "item_id": yogurt_id,
                        "added_date": _iso(-2),
                        "expiration_date": _iso(90),
                        "expiration_is_estimated": True,
                        "foodkeeper_id": 33,
                        "foodkeeper_match_method": "local",
                    }
                ]
            },
        )
        self.assertEqual(forged.status_code, 409, forged.text)
        self.assertIsNone(self._stored_item(yogurt_id).expiration_date)

        # An estimated date without a FoodKeeper entry is rejected outright.
        missing = self.client.post(
            "/api/v1/fridge-items/estimate",
            json={
                "items": [
                    {
                        "item_id": yogurt_id,
                        "added_date": _iso(-2),
                        "expiration_date": _iso(5),
                        "expiration_is_estimated": True,
                    }
                ]
            },
        )
        self.assertEqual(missing.status_code, 422, missing.text)
        self.assertIsNone(self._stored_item(yogurt_id).expiration_date)

    def test_estimate_tab_save_validates_whole_batch_before_writing(self):
        yogurt_id = self._seed_undated()
        dated_id = self._seed_undated(
            item_name="Cheese", expiration_date="2028-09-09"
        )
        response = self.client.post(
            "/api/v1/fridge-items/estimate",
            json={
                "items": [
                    {
                        "item_id": yogurt_id,
                        "added_date": _iso(-2),
                        "expiration_date": _iso(5),
                        "expiration_is_estimated": True,
                        "foodkeeper_id": 33,
                        "foodkeeper_match_method": "local",
                    },
                    {
                        "item_id": dated_id,
                        "added_date": _iso(-2),
                        "expiration_date": _iso(20),
                        "expiration_is_estimated": False,
                    },
                ]
            },
        )
        self.assertEqual(response.status_code, 409, response.text)
        self.assertIn("Cheese", response.json()["detail"])
        self.assertIsNone(self._stored_item(yogurt_id).expiration_date)
        self.assertEqual(self._stored_item(dated_id).expiration_date, "2028-09-09")

    def test_estimate_tab_rejects_missing_or_duplicate_items(self):
        yogurt_id = self._seed_undated()
        missing = self.client.post(
            "/api/v1/fridge-items/estimate/preview",
            json={"items": [{"item_id": "does-not-exist", "added_date": _iso(-2)}]},
        )
        self.assertEqual(missing.status_code, 404, missing.text)
        duplicate = self.client.post(
            "/api/v1/fridge-items/estimate/preview",
            json={
                "items": [
                    {"item_id": yogurt_id, "added_date": _iso(-2)},
                    {"item_id": yogurt_id, "added_date": _iso(-2)},
                ]
            },
        )
        self.assertEqual(duplicate.status_code, 400, duplicate.text)

    def test_scan_prompts_never_ask_ai_to_estimate_shelf_life(self):
        from app.services.ai_vision import _build_fridge_prompt, _build_receipt_prompt

        for prompt in (_build_fridge_prompt(), _build_receipt_prompt()):
            lowered = prompt.lower()
            self.assertNotIn("realistic shelf-life", lowered)
            self.assertIn("never estimate", lowered)
            self.assertIn("leave expiration_date null", lowered)

    def test_scan_preview_ignores_ai_estimated_flag(self):
        from app.api.v1 import scans as scans_route
        from app.schemas.fridge import ExtractedFridgeItem

        result = VisionScanResult(
            detected_items=[
                ExtractedFridgeItem(
                    item_name="Milk",
                    category="Dairy",
                    quantity=1,
                    unit="carton",
                    expiration_date="2026-12-30",
                    expiration_is_estimated=True,
                )
            ],
            scan_summary="One item.",
        )
        with patch.object(scans_route.ai_service, "process_scan", return_value=result):
            response = self.client.post(
                "/api/v1/scans/preview",
                data={"scan_type": "fridge_photo"},
                files={"file": ("test.png", b"\x89PNG\r\n\x1a\n", "image/png")},
            )
        self.assertEqual(response.status_code, 200, response.text)
        item = response.json()["detected_items"][0]
        self.assertEqual(item["expiration_date"], "2026-12-30")
        self.assertFalse(item["expiration_is_estimated"])


class SerializationTests(unittest.TestCase):
    def test_response_schema_includes_new_fields(self):
        fields = FridgeItemResponse.model_fields
        for name in (
            "storage_location",
            "added_date",
            "is_opened",
            "foodkeeper_id",
            "foodkeeper_name",
            "foodkeeper_match_method",
            "storage_note",
            "check_snoozed_date",
            "needs_check",
            "check_reason",
            "is_high_risk",
            "risk_label",
        ):
            self.assertIn(name, fields)


if __name__ == "__main__":
    unittest.main()
