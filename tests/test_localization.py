"""Backend localization coverage: catalogs, responses, units, matching."""
import json
import os
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

_TMP_DIR = tempfile.mkdtemp(prefix="fv-i18n-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.core.i18n import SUPPORTED_LANGUAGES, normalize_language, t  # noqa: E402
from app.schemas.consume import ConsumeDishAIResult, ConsumeDishIngredientAI  # noqa: E402
from app.services import spoilage, units  # noqa: E402

LOCALES_DIR = Path(__file__).resolve().parent.parent / "app" / "core" / "locales"
PLACEHOLDER = re.compile(r"\{([a-zA-Z_][a-zA-Z0-9_]*)\}")


def _catalog(lang: str) -> dict:
    return json.loads((LOCALES_DIR / f"{lang}.json").read_text(encoding="utf-8"))


class BackendCatalogTests(unittest.TestCase):
    def test_every_translatable_string_has_all_language_entries(self):
        keys = set()
        for path in (Path(__file__).resolve().parent.parent / "app").rglob("*.py"):
            source = path.read_text(encoding="utf-8")
            for match in re.finditer(r'(?<![A-Za-z_])t\(\s*"((?:[^"\\]|\\.)*)"', source):
                keys.add(match.group(1))
            for match in re.finditer(r"(?<![A-Za-z_])t\(\s*'((?:[^'\\]|\\.)*)'", source):
                keys.add(match.group(1))
        # Keys routed through the Gemini error table.
        from app.core.gemini import _ERROR_MESSAGES

        keys |= set(_ERROR_MESSAGES.values())
        # Dynamic storage labels and FoodKeeper metric labels.
        keys |= {"Fridge", "Freezer", "Pantry", "Package use-by date", "When ripe", "Indefinitely", "Not recommended"}
        self.assertTrue(keys)
        for lang in SUPPORTED_LANGUAGES:
            if lang == "en":
                continue
            with self.subTest(language=lang):
                catalog = _catalog(lang)
                missing = sorted(key for key in keys if not catalog.get(key))
                self.assertEqual(missing, [], f"Missing {lang} translations: {missing[:10]}")
                for key, value in catalog.items():
                    self.assertEqual(
                        set(PLACEHOLDER.findall(key)),
                        set(PLACEHOLDER.findall(value)),
                        f"Placeholder mismatch for {lang}: {key!r}",
                    )

    def test_language_normalization_accepts_headers_and_names(self):
        self.assertEqual(normalize_language("es-MX,es;q=0.9"), "es")
        self.assertEqual(normalize_language("Français"), "fr")
        self.assertEqual(normalize_language("हिन्दी"), "hi")
        self.assertEqual(normalize_language("zh-CN"), "zh")
        self.assertEqual(normalize_language("English"), "en")
        self.assertIsNone(normalize_language("klingon"))


class BackendLocalizedResponseTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.client = TestClient(app)

    def test_default_remains_english(self):
        self.assertEqual(t("Item not found in the fridge"), "Item not found in the fridge")
        response = self.client.delete("/api/v1/fridge-items/does-not-exist")
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Item not found in the fridge")

    def test_x_language_header_localizes_errors_and_messages(self):
        response = self.client.delete(
            "/api/v1/fridge-items/does-not-exist",
            headers={"X-Language": "es"},
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Artículo no encontrado en la nevera")

        response = self.client.delete(
            "/api/v1/fridge-items/does-not-exist",
            headers={"Accept-Language": "fr-FR,fr;q=0.9"},
        )
        self.assertEqual(response.status_code, 404)
        self.assertEqual(response.json()["detail"], "Article introuvable dans le réfrigérateur")

        response = self.client.delete(
            "/api/v1/fridge-items/does-not-exist",
            headers={"X-Language": "hi"},
        )
        self.assertEqual(response.json()["detail"], "फ्रिज में वस्तु नहीं मिली")

        response = self.client.delete(
            "/api/v1/fridge-items/does-not-exist",
            headers={"X-Language": "zh"},
        )
        self.assertEqual(response.json()["detail"], "在冰箱中未找到该物品")

    def test_validation_messages_are_localized(self):
        response = self.client.post(
            "/api/v1/fridge-items",
            headers={"X-Language": "es"},
            json={"item_name": "Leche", "category": "Dairy", "quantity": 0, "unit": "galón"},
        )
        self.assertEqual(response.status_code, 422)
        text = response.text
        self.assertIn("La cantidad", text)

    def test_payload_language_localizes_recipe_reply(self):
        self.client.post(
            "/api/v1/fridge-items",
            json={"item_name": "Eggs", "name_en": "eggs", "category": "Dairy", "quantity": 2, "unit": "items"},
        )
        from app.api.v1 import recipe as recipe_api
        from app.schemas.recipe import GeneratedRecipe, RecipeIngredient

        generated = [
            GeneratedRecipe(
                title="Tortilla",
                steps=["Cook"],
                prep_minutes=5,
                meal_type="lunch",
                category="Test",
                ingredients=[RecipeIngredient(name="Huevos", name_en="eggs", quantity=2, unit="items")],
            )
        ]
        with patch.object(recipe_api.ai_service, "generate_recipes", return_value=generated):
            response = self.client.post(
                "/api/v1/recipes/generate",
                json={"language": "es"},
            )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertIn("receta", response.json()["reply"])

    def test_spoilage_messages_follow_language(self):
        response = self.client.post(
            "/api/v1/fridge-items",
            headers={"X-Language": "es"},
            json={
                "item_name": "Pollo",
                "name_en": "Chicken breast",
                "category": "Meat",
                "quantity": 1,
                "unit": "lb",
                "expiration_date": "2020-01-01",
            },
        )
        self.assertEqual(response.status_code, 201, response.text)
        body = response.json()
        self.assertTrue(body["is_high_risk"])
        self.assertEqual(body["risk_label"], "carne o aves")
        self.assertIn("Puede que se haya echado a perder", body["check_reason"])

        blocked = self.client.post(
            f"/api/v1/fridge-items/{body['id']}/check-actions",
            headers={"X-Language": "es"},
            json={"action": "keep_for_now"},
        )
        self.assertEqual(blocked.status_code, 409)
        self.assertIn("alto riesgo", blocked.json()["detail"])

    def test_multilingual_units_convert_and_localize_display(self):
        cases = [
            ("es", "2 tazas", "1 galón", "Leche"),
            ("fr", "2 tasses", "1 gallon", "Lait"),
            ("hi", "2 कप", "1 गैलन", "दूध"),
            ("zh", "2 杯", "1 加仑", "牛奶"),
        ]
        for lang, requested, stored, name in cases:
            with self.subTest(language=lang):
                res = units.convert_for_item(
                    requested_qty=2,
                    requested_unit=requested.split(" ", 1)[1],
                    item_qty=1,
                    item_unit=stored.split(" ", 1)[1],
                    item_name=name,
                )
                self.assertEqual(res.status, units.ConversionStatus.OK)
                # Localized density handling makes cups -> gallons work for milk.
                self.assertIsNotNone(res.quantity_after_item)

    def test_localized_unit_conversion_message(self):
        with self.client:
            # Contextvar is set via the app middleware only in requests, so use t().
            from app.core.i18n import reset_language, set_language

            token = set_language("es")
            try:
                res = units.convert_for_item(
                    requested_qty=2,
                    requested_unit="rebanadas",
                    item_qty=1,
                    item_unit="kg",
                    item_name="Queso",
                )
                self.assertEqual(res.status, units.ConversionStatus.NEEDS_CONVERSION)
                self.assertIn("No puedo convertir", res.message)
            finally:
                reset_language(token)

    def test_dish_estimate_matches_fridge_via_name_en_in_spanish(self):
        self.client.post(
            "/api/v1/fridge-items",
            json={
                "item_name": "Leche entera",
                "name_en": "Whole milk",
                "category": "Dairy",
                "quantity": 1,
                "unit": "galón",
            },
        )
        ai_result = ConsumeDishAIResult(
            dish_name="Tortitas",
            servings=1,
            ingredients=[
                ConsumeDishIngredientAI(
                    name="leche", name_en="milk", quantity=1, unit="taza"
                )
            ],
            summary="Estimado",
        )
        from app.api.v1 import consume as consume_api

        with patch.object(consume_api.ai_service, "estimate_dish", return_value=ai_result):
            response = self.client.post(
                "/api/v1/consume/estimate-dish",
                json={"text": "Tortitas", "language": "es"},
            )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        row = body["ingredients"][0]
        self.assertIsNotNone(row["matched_item_id"], body)
        self.assertEqual(row["name_en"], "milk")
        self.assertIn("estimado", body["reply"])


if __name__ == "__main__":
    unittest.main()
