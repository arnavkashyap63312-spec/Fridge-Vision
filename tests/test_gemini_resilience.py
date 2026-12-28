"""Simulated Gemini resilience tests. No real Gemini requests are made."""

import os
import tempfile
import threading
import time
import unittest
from contextlib import contextmanager
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

# Configure an isolated database before importing the FastAPI app modules.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-ai-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402
from google.genai import types  # noqa: E402

from app.core import gemini  # noqa: E402
from app.core.config import settings, _parse_models  # noqa: E402
from app.schemas.consume import (  # noqa: E402
    ConsumeAIEntry,
    ConsumeAIResult,
)
from app.schemas.fridge import (  # noqa: E402
    FridgeItemResponse,
    ScanType,
    VisionScanResult,
)
from app.schemas.recipe import (  # noqa: E402
    GeneratedRecipeList,
    RecipeRequest,
)
from app.services.ai_consume import AIConsumeService  # noqa: E402
from app.services.ai_recipe import AIRecipeService  # noqa: E402
from app.services.ai_vision import AIVisionService  # noqa: E402
from app.services import estimation, foodkeeper  # noqa: E402
from app.core.database import SessionLocal  # noqa: E402
from app.models.fridge import FridgeItemModel  # noqa: E402
from app.schemas.fridge import ExtractedFridgeItem  # noqa: E402

PRIMARY = "gemini-3.8-flash"
BACKUP = "gemini-3.5-flash-lite"
THIRD = "gemini-3.8-flash-lite"
FAKE_KEY = "test-fake-key-not-a-real-secret"


class FakeGeminiError(Exception):
    def __init__(self, code: int, message: str):
        self.code = code
        self.message = message
        super().__init__(message)


class FakeModels:
    def __init__(self, script):
        self.script = list(script)
        self.calls = []

    def generate_content(self, *, model, contents, config):
        self.calls.append({"model": model, "contents": contents, "config": config})
        action = self.script.pop(0)
        if callable(action):
            return action(model)
        if isinstance(action, BaseException):
            raise action
        return action


class FakeClient:
    def __init__(self, script):
        self.models = FakeModels(script)

    @property
    def calls(self):
        return self.models.calls


def ok_response(text: str = '{"ok": true}'):
    return SimpleNamespace(text=text)


@contextmanager
def capture_gemini_logs():
    messages = []

    def capture(msg, *args, **kwargs):
        try:
            rendered = msg % args if args else str(msg)
        except Exception:
            rendered = f"{msg} {args}"
        messages.append(rendered)

    with patch.object(gemini.logger, "info", side_effect=capture), patch.object(
        gemini.logger, "warning", side_effect=capture
    ), patch.object(gemini.logger, "error", side_effect=capture):
        yield messages


@contextmanager
def call_gemini(client, operation: str = "test operation"):
    yield gemini.generate_gemini_content(
        client,
        operation=operation,
        contents="hello",
        config=types.GenerateContentConfig(system_instruction="be helpful"),
    )


class GeminiResilienceTests(unittest.TestCase):
    def setUp(self):
        self.original = {
            "GEMINI_API_KEY": settings.GEMINI_API_KEY,
            "GEMINI_MODELS": settings.GEMINI_MODELS,
            "GEMINI_REQUEST_TIMEOUT_SECONDS": settings.GEMINI_REQUEST_TIMEOUT_SECONDS,
            "GEMINI_TOTAL_TIMEOUT_SECONDS": settings.GEMINI_TOTAL_TIMEOUT_SECONDS,
            "GEMINI_MAX_RETRIES": settings.GEMINI_MAX_RETRIES,
            "GEMINI_RETRY_WAIT_SECONDS": settings.GEMINI_RETRY_WAIT_SECONDS,
        }
        settings.GEMINI_API_KEY = FAKE_KEY
        settings.GEMINI_MODELS = (PRIMARY, BACKUP)
        settings.GEMINI_REQUEST_TIMEOUT_SECONDS = 5.0
        settings.GEMINI_TOTAL_TIMEOUT_SECONDS = 20.0
        settings.GEMINI_MAX_RETRIES = 1
        settings.GEMINI_RETRY_WAIT_SECONDS = 0.0
        self.client_guard = patch.object(
            gemini.genai,
            "Client",
            side_effect=AssertionError("Tests must not construct a real Gemini client"),
        )
        self.client_guard.start()

    def tearDown(self):
        self.client_guard.stop()
        for key, value in self.original.items():
            setattr(settings, key, value)

    def test_configurable_model_list_defaults_to_requested_order(self):
        # The shipped default is lightest-first (lite before flash).
        self.assertEqual(_parse_models(""), (BACKUP, PRIMARY))
        # Explicitly ordered lists are preserved (and de-duplicated).
        self.assertEqual(
            _parse_models(f" {BACKUP}, {PRIMARY}, {BACKUP} "),
            (BACKUP, PRIMARY),
        )

    def test_transient_503_retries_same_model_then_recovers(self):
        client = FakeClient([FakeGeminiError(503, "high demand"), ok_response()])
        with capture_gemini_logs() as logs, call_gemini(client) as response:
            self.assertEqual(response.text, '{"ok": true}')

        self.assertEqual([c["model"] for c in client.calls], [PRIMARY, PRIMARY])
        for call in client.calls:
            http_options = call["config"].http_options
            self.assertGreater(http_options.timeout, 0)
            self.assertEqual(http_options.retry_options.attempts, 1)
        self.assertTrue(any("status=503" in line for line in logs))

    def test_transient_503_retries_then_falls_back_to_backup(self):
        client = FakeClient(
            [
                FakeGeminiError(503, "high demand"),
                FakeGeminiError(503, "high demand"),
                ok_response(),
            ]
        )
        with capture_gemini_logs() as logs, call_gemini(client) as response:
            self.assertEqual(response.text, '{"ok": true}')

        self.assertEqual(
            [c["model"] for c in client.calls],
            [PRIMARY, PRIMARY, BACKUP],
        )
        self.assertTrue(any("switching model" in line for line in logs))

    def test_all_503_returns_friendly_temporary_error(self):
        client = FakeClient([FakeGeminiError(503, "high demand")] * 4)
        with capture_gemini_logs() as logs:
            with self.assertRaises(gemini.GeminiCallError) as ctx:
                with call_gemini(client):
                    pass

        err = ctx.exception
        self.assertEqual(err.http_status, 503)
        self.assertEqual(err.reason, "temporary")
        self.assertIn("temporarily unavailable", err.detail)
        self.assertEqual(
            [c["model"] for c in client.calls],
            [PRIMARY, PRIMARY, BACKUP, BACKUP],
        )
        self.assertTrue(any("status=503" in line for line in logs))

    def test_429_skips_same_model_retry_and_uses_backup_once(self):
        client = FakeClient([FakeGeminiError(429, "quota exceeded"), ok_response()])
        with capture_gemini_logs():
            with call_gemini(client) as response:
                self.assertEqual(response.text, '{"ok": true}')

        self.assertEqual(
            [c["model"] for c in client.calls],
            [PRIMARY, BACKUP],
        )

    def test_429_on_primary_and_backup_reports_ai_limit_reached(self):
        client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                FakeGeminiError(429, "quota exceeded"),
            ]
        )
        with capture_gemini_logs() as logs:
            with self.assertRaises(gemini.GeminiCallError) as ctx:
                with call_gemini(client):
                    pass

        err = ctx.exception
        self.assertEqual(err.http_status, 429)
        self.assertEqual(err.reason, "quota")
        self.assertIn("AI limit has been reached", err.detail)
        self.assertEqual([c["model"] for c in client.calls], [PRIMARY, BACKUP])
        self.assertTrue(any("status=429" in line for line in logs))

    def test_429_backup_gets_one_attempt_even_if_it_fails_temporarily(self):
        client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                FakeGeminiError(503, "high demand"),
            ]
        )
        with capture_gemini_logs() as logs, self.assertRaises(
            gemini.GeminiCallError
        ) as ctx:
            with call_gemini(client):
                pass

        err = ctx.exception
        self.assertEqual(err.http_status, 429)
        self.assertIn("AI limit has been reached", err.detail)
        self.assertEqual([c["model"] for c in client.calls], [PRIMARY, BACKUP])
        self.assertTrue(any("status=503" in line for line in logs))

    def test_429_tries_every_model_before_reporting_quota(self):
        settings.GEMINI_MODELS = (PRIMARY, BACKUP, THIRD)
        client = FakeClient([FakeGeminiError(429, "quota exceeded")] * 3)
        with capture_gemini_logs():
            with self.assertRaises(gemini.GeminiCallError) as ctx:
                with call_gemini(client):
                    pass

        err = ctx.exception
        self.assertEqual(err.http_status, 429)
        self.assertEqual(err.reason, "quota")
        self.assertEqual(
            [c["model"] for c in client.calls],
            [PRIMARY, BACKUP, THIRD],
        )

    def test_429_falls_through_to_later_model_after_transient_backup(self):
        settings.GEMINI_MODELS = (PRIMARY, BACKUP, THIRD)
        client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                FakeGeminiError(503, "high demand"),
                ok_response(),
            ]
        )
        with capture_gemini_logs():
            with call_gemini(client) as response:
                self.assertEqual(response.text, '{"ok": true}')

        # The 429 is never retried; the transient 503 on the backup is not
        # retried either (post-quota), but the third model is still tried.
        self.assertEqual(
            [c["model"] for c in client.calls],
            [PRIMARY, BACKUP, THIRD],
        )

    def test_transient_503_retries_a_few_times_then_falls_back(self):
        settings.GEMINI_MAX_RETRIES = 2
        client = FakeClient(
            [
                FakeGeminiError(503, "high demand"),
                FakeGeminiError(503, "high demand"),
                FakeGeminiError(503, "high demand"),
                ok_response(),
            ]
        )
        with capture_gemini_logs():
            with call_gemini(client) as response:
                self.assertEqual(response.text, '{"ok": true}')

        # Two retries on the primary, then fall back to the backup.
        self.assertEqual(
            [c["model"] for c in client.calls],
            [PRIMARY, PRIMARY, PRIMARY, BACKUP],
        )

    def test_bad_key_does_not_retry_or_switch_and_key_is_redacted(self):
        os.environ["GEMINI_API_KEY"] = FAKE_KEY
        leaked_query_key = "AQ.fakeTokenShouldBeRedacted"
        raw_message = (
            f"API key not valid: {FAKE_KEY} key={leaked_query_key} "
            f"header x-goog-api-key: {FAKE_KEY}"
        )
        client = FakeClient([FakeGeminiError(400, raw_message)])
        with patch.dict(os.environ, {"GEMINI_API_KEY": FAKE_KEY}, clear=False):
            with capture_gemini_logs() as logs:
                with self.assertRaises(gemini.GeminiCallError) as ctx:
                    with call_gemini(client):
                        pass

        err = ctx.exception
        self.assertEqual(err.http_status, 502)
        self.assertEqual(err.reason, "auth")
        self.assertEqual(len(client.calls), 1)
        self.assertEqual(client.calls[0]["model"], PRIMARY)
        joined = "\n".join(logs) + "\n" + str(err) + "\n" + err.message
        self.assertNotIn(FAKE_KEY, joined)
        self.assertNotIn(leaked_query_key, joined)
        self.assertIn("[REDACTED]", joined)
        self.assertTrue(any("status=400" in line for line in logs))
        self.assertTrue(any("API key not valid" in line for line in logs))
        self.assertIsNone(err.__cause__)

    def test_bad_request_does_not_retry_or_switch(self):
        client = FakeClient([FakeGeminiError(400, "invalid argument: bad request")])
        with capture_gemini_logs():
            with self.assertRaises(gemini.GeminiCallError) as ctx:
                with call_gemini(client):
                    pass

        err = ctx.exception
        self.assertEqual(err.http_status, 502)
        self.assertEqual(err.reason, "bad_request")
        self.assertEqual(len(client.calls), 1)
        self.assertEqual(client.calls[0]["model"], PRIMARY)

    def test_timeout_is_bounded_and_returns_friendly_timeout_error(self):
        settings.GEMINI_REQUEST_TIMEOUT_SECONDS = 0.05
        settings.GEMINI_TOTAL_TIMEOUT_SECONDS = 0.3
        settings.GEMINI_MAX_RETRIES = 1

        def slow_call(_model):
            time.sleep(0.5)
            return ok_response()

        client = FakeClient([slow_call] * 10)
        started = time.monotonic()
        with capture_gemini_logs():
            with self.assertRaises(gemini.GeminiCallError) as ctx:
                with call_gemini(client):
                    pass

        elapsed = time.monotonic() - started
        err = ctx.exception
        self.assertEqual(err.http_status, 504)
        self.assertEqual(err.reason, "timeout")
        self.assertIn("took too long", err.detail)
        self.assertLess(elapsed, 0.8)
        self.assertLessEqual(len(client.calls), 4)

    def test_missing_key_is_reported_without_constructing_client(self):
        settings.GEMINI_API_KEY = ""
        with patch.dict(os.environ, {"GEMINI_API_KEY": ""}, clear=False):
            with self.assertRaises(gemini.GeminiCallError) as ctx:
                gemini.create_gemini_client()
        self.assertEqual(ctx.exception.reason, "auth")
        self.assertIn("not configured", ctx.exception.detail)

    def test_each_feature_uses_shared_fallback_for_429(self):
        inventory_item = FridgeItemResponse(
            id="item-1",
            user_id="test-user",
            item_name="Milk",
            category="Dairy",
            quantity=1,
            unit="gallon",
            is_consumed=False,
            created_at="2026-01-01T00:00:00",
            updated_at="2026-01-01T00:00:00",
        )

        scan_service = AIVisionService()
        scan_service.client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                ok_response(
                    VisionScanResult(
                        detected_items=[], scan_summary="No items found."
                    ).model_dump_json()
                ),
            ]
        )
        scan_result = scan_service.process_scan(
            b"fake-image", "image/png", ScanType.FRIDGE_PHOTO
        )
        self.assertEqual(scan_result.scan_summary, "No items found.")
        self.assertEqual(
            [c["model"] for c in scan_service.client.calls], [PRIMARY, BACKUP]
        )

        recipe_service = AIRecipeService()
        recipe_service.client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                ok_response(GeneratedRecipeList(recipes=[]).model_dump_json()),
            ]
        )
        recipes = recipe_service.generate_recipes(
            ["Milk (1 gallon)"], RecipeRequest(user_request="quick dinner")
        )
        self.assertEqual(recipes, [])
        self.assertEqual(
            [c["model"] for c in recipe_service.client.calls], [PRIMARY, BACKUP]
        )

        consume_service = AIConsumeService()
        consume_service.client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                ok_response(
                    ConsumeAIResult(
                        entries=[
                            ConsumeAIEntry(
                                spoken_text="1 gallon of milk",
                                matched_item_id="item-1",
                                amount_consumed=1,
                                amount_remaining=0,
                                unsure=False,
                                clarification=None,
                            )
                        ],
                        summary="You finished the milk.",
                    ).model_dump_json()
                ),
            ]
        )
        consume_result = consume_service.analyze(
            "I drank 1 gallon of milk", [inventory_item]
        )
        self.assertEqual(consume_result.entries[0].matched_item_id, "item-1")
        self.assertEqual(
            [c["model"] for c in consume_service.client.calls], [PRIMARY, BACKUP]
        )


class AIEndpointSimulationTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from app.main import app

        cls.app = app
        cls.http = TestClient(app)
        response = cls.http.post(
            "/api/v1/fridge-items",
            json={
                "item_name": "Test Milk",
                "category": "Dairy",
                "quantity": 2,
                "unit": "gallons",
            },
        )
        assert response.status_code == 201, response.text
        cls.item_id = response.json()["id"]

    @classmethod
    def tearDownClass(cls):
        cls.http.close()

    def setUp(self):
        self.original = {
            "GEMINI_API_KEY": settings.GEMINI_API_KEY,
            "GEMINI_MODELS": settings.GEMINI_MODELS,
            "GEMINI_REQUEST_TIMEOUT_SECONDS": settings.GEMINI_REQUEST_TIMEOUT_SECONDS,
            "GEMINI_TOTAL_TIMEOUT_SECONDS": settings.GEMINI_TOTAL_TIMEOUT_SECONDS,
            "GEMINI_MAX_RETRIES": settings.GEMINI_MAX_RETRIES,
            "GEMINI_RETRY_WAIT_SECONDS": settings.GEMINI_RETRY_WAIT_SECONDS,
        }
        settings.GEMINI_API_KEY = FAKE_KEY
        settings.GEMINI_MODELS = (PRIMARY, BACKUP)
        settings.GEMINI_REQUEST_TIMEOUT_SECONDS = 5.0
        settings.GEMINI_TOTAL_TIMEOUT_SECONDS = 20.0
        settings.GEMINI_MAX_RETRIES = 1
        settings.GEMINI_RETRY_WAIT_SECONDS = 0.0

        from app.api.v1 import consume as consume_route
        from app.api.v1 import recipe as recipe_route
        from app.api.v1 import scans as scans_route

        self.scans_route = scans_route
        self.recipe_route = recipe_route
        self.consume_route = consume_route
        self.original_clients = (
            scans_route.ai_service.client,
            recipe_route.ai_service.client,
            consume_route.ai_service.client,
        )
        self.client_guard = patch.object(
            gemini.genai,
            "Client",
            side_effect=AssertionError("Tests must not construct a real Gemini client"),
        )
        self.client_guard.start()

    def tearDown(self):
        self.scans_route.ai_service.client = self.original_clients[0]
        self.recipe_route.ai_service.client = self.original_clients[1]
        self.consume_route.ai_service.client = self.original_clients[2]
        self.client_guard.stop()
        for key, value in self.original.items():
            setattr(settings, key, value)

    def _set_clients(self, script):
        clients = {
            "scan": FakeClient(list(script)),
            "recipe": FakeClient(list(script)),
            "consume": FakeClient(list(script)),
        }
        self.scans_route.ai_service.client = clients["scan"]
        self.recipe_route.ai_service.client = clients["recipe"]
        self.consume_route.ai_service.client = clients["consume"]
        return clients

    def _scan(self):
        return self.http.post(
            "/api/v1/scans/preview",
            data={"scan_type": "fridge_photo"},
            files={"file": ("test.png", b"\x89PNG\r\n\x1a\n", "image/png")},
        )

    def _recipes(self):
        return self.http.post(
            "/api/v1/recipes/generate", json={"user_request": "quick dinner"}
        )

    def _consume(self):
        return self.http.post(
            "/api/v1/consume/preview", json={"text": "I drank one gallon of milk"}
        )

    def test_all_features_simulated_503_return_friendly_error(self):
        clients = self._set_clients([FakeGeminiError(503, "high demand")] * 4)
        for name, request in (
            ("scan", self._scan),
            ("recipe", self._recipes),
            ("consume", self._consume),
        ):
            with self.subTest(feature=name):
                response = request()
                self.assertEqual(response.status_code, 503, response.text)
                self.assertIn(
                    "temporarily unavailable", response.json()["detail"]
                )

        self.assertEqual([c["model"] for c in clients["scan"].calls], [PRIMARY, PRIMARY, BACKUP, BACKUP])
        self.assertEqual([c["model"] for c in clients["recipe"].calls], [PRIMARY, PRIMARY, BACKUP, BACKUP])
        self.assertEqual([c["model"] for c in clients["consume"].calls], [PRIMARY, PRIMARY, BACKUP, BACKUP])

    def test_all_features_simulated_429_return_limit_error(self):
        clients = self._set_clients(
            [FakeGeminiError(429, "quota exceeded"), FakeGeminiError(429, "quota exceeded")]
        )
        for name, request in (
            ("scan", self._scan),
            ("recipe", self._recipes),
            ("consume", self._consume),
        ):
            with self.subTest(feature=name):
                response = request()
                self.assertEqual(response.status_code, 429, response.text)
                self.assertIn(
                    "AI limit has been reached", response.json()["detail"]
                )

        for client in clients.values():
            self.assertEqual(
                [c["model"] for c in client.calls], [PRIMARY, BACKUP]
            )

    def test_all_features_fall_back_to_backup_and_succeed(self):
        scan_success = VisionScanResult(
            detected_items=[], scan_summary="No items found."
        ).model_dump_json()
        recipe_success = GeneratedRecipeList(recipes=[]).model_dump_json()
        consume_success = ConsumeAIResult(entries=[], summary="No matches.").model_dump_json()

        scan_client = FakeClient(
            [FakeGeminiError(503, "high demand"), ok_response(scan_success)]
        )
        recipe_client = FakeClient(
            [
                FakeGeminiError(429, "quota exceeded"),
                ok_response(recipe_success),
            ]
        )
        consume_client = FakeClient(
            [
                FakeGeminiError(503, "high demand"),
                FakeGeminiError(503, "high demand"),
                ok_response(consume_success),
            ]
        )
        self.scans_route.ai_service.client = scan_client
        self.recipe_route.ai_service.client = recipe_client
        self.consume_route.ai_service.client = consume_client

        scan_response = self._scan()
        self.assertEqual(scan_response.status_code, 200, scan_response.text)
        self.assertEqual(scan_response.json()["scan_summary"], "No items found.")
        self.assertEqual([c["model"] for c in scan_client.calls], [PRIMARY, PRIMARY])

        recipe_response = self._recipes()
        self.assertEqual(recipe_response.status_code, 200, recipe_response.text)
        recipe_body = recipe_response.json()
        self.assertEqual(recipe_body["recipes"], [])
        self.assertTrue(recipe_body["reply"])
        self.assertEqual([c["model"] for c in recipe_client.calls], [PRIMARY, BACKUP])

        consume_response = self._consume()
        self.assertEqual(consume_response.status_code, 200, consume_response.text)
        self.assertEqual(consume_response.json()["entries"], [])
        self.assertEqual(
            [c["model"] for c in consume_client.calls], [PRIMARY, PRIMARY, BACKUP]
        )

    def test_manual_add_still_works_without_ai(self):
        response = self.http.post(
            "/api/v1/fridge-items",
            json={
                "item_name": "Manual Apples",
                "category": "Produce",
                "quantity": 3,
                "unit": "items",
            },
        )
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()["item_name"], "Manual Apples")


class ManualOperationsSkipAIMockTests(unittest.TestCase):
    """Manual add/update/estimate-save/scan-save must never call Gemini matching.

    `resolve_with_ai` is the only Gemini call these paths could make (AI
    FoodKeeper name matching). With allow_ai=False they must not call it at
    all, so manual features work offline and don't burn quota.
    """

    @classmethod
    def setUpClass(cls):
        from app.main import app

        cls.http = TestClient(app)

    @classmethod
    def tearDownClass(cls):
        cls.http.close()

    def _patch_ai(self):
        return patch.object(
            foodkeeper, "resolve_with_ai", wraps=foodkeeper.resolve_with_ai
        )

    def test_manual_add_unmatched_item_makes_no_gemini_call(self):
        with self._patch_ai() as resolve:
            response = self.http.post(
                "/api/v1/fridge-items",
                json={
                    "item_name": "Zzqxw Jetstream",
                    "category": "Other",
                    "quantity": 1,
                    "unit": "items",
                },
            )
        self.assertEqual(response.status_code, 201, response.text)
        resolve.assert_not_called()

    def _seed_undated(self, name: str, category: str) -> str:
        db = SessionLocal()
        try:
            item = FridgeItemModel(
                item_name=name,
                category=category,
                quantity=1,
                unit="items",
                expiration_date=None,
                expiration_is_estimated=False,
                storage_location="fridge",
                added_date="2026-01-01",
                is_opened=False,
            )
            db.add(item)
            db.commit()
            db.refresh(item)
            return item.id
        finally:
            db.close()

    def test_manual_update_makes_no_gemini_call(self):
        created = self.http.post(
            "/api/v1/fridge-items",
            json={
                "item_name": "Local Milk",
                "category": "Dairy",
                "quantity": 1,
                "unit": "gallon",
            },
        )
        self.assertEqual(created.status_code, 201, created.text)
        item_id = created.json()["id"]
        with self._patch_ai() as resolve:
            response = self.http.put(
                f"/api/v1/fridge-items/{item_id}",
                json={
                    "item_name": "Local Milk",
                    "category": "Dairy",
                    "quantity": 1,
                    "unit": "gallon",
                    "recalculate_estimate": True,
                },
            )
        self.assertEqual(response.status_code, 200, response.text)
        resolve.assert_not_called()

    def test_estimate_save_makes_no_gemini_call(self):
        # Seed an undated, locally-matched item directly (add auto-dates, so we
        # bypass it) to exercise the estimate SAVE path without Gemini.
        item_id = self._seed_undated("Seeded Yogurt", "Dairy")
        with self._patch_ai() as resolve:
            preview = self.http.post(
                "/api/v1/fridge-items/estimate/preview",
                json={"items": [{"item_id": item_id, "added_date": "2026-01-01"}]},
            )
            self.assertEqual(preview.status_code, 200, preview.text)
            result = preview.json()["items"][0]
            self.assertTrue(result["has_match"])
            saved = self.http.post(
                "/api/v1/fridge-items/estimate",
                json={
                    "items": [
                        {
                            "item_id": item_id,
                            "added_date": "2026-01-01",
                            "expiration_date": result["expiration_date"],
                            "expiration_is_estimated": True,
                            "foodkeeper_id": result["foodkeeper_id"],
                            "foodkeeper_match_method": result["foodkeeper_match_method"],
                            "storage_note": result["storage_note"],
                        }
                    ]
                },
            )
        self.assertEqual(saved.status_code, 200, saved.text)
        resolve.assert_not_called()

    def test_scan_save_makes_no_gemini_call(self):
        canned = VisionScanResult(
            scan_summary="1 item",
            detected_items=[
                ExtractedFridgeItem(
                    item_name="Scan Milk",
                    category="Dairy",
                    quantity=1,
                    unit="gallon",
                )
            ],
        )
        with patch.object(
            AIVisionService, "process_scan", return_value=canned
        ), self._patch_ai() as resolve:
            response = self.http.post(
                "/api/v1/scans",
                data={"scan_type": "fridge_photo"},
                files={"file": ("scan.png", b"fake-image-bytes", "image/png")},
            )
        self.assertIn(response.status_code, (200, 201), response.text)
        resolve.assert_not_called()


class GeminiPerformanceTests(unittest.TestCase):
    """Regression tests for avoidable latency in the Gemini call paths."""

    def test_shared_client_is_reused_across_calls(self):
        original_key = settings.GEMINI_API_KEY
        settings.GEMINI_API_KEY = FAKE_KEY
        gemini.reset_gemini_client()
        built = []
        try:
            def build(**kwargs):
                client = object()
                built.append((client, kwargs))
                return client

            with patch.object(gemini.genai, "Client", side_effect=build):
                first = gemini.create_gemini_client()
                second = gemini.create_gemini_client()
            self.assertIs(first, second)
            self.assertEqual(len(built), 1)
        finally:
            gemini.reset_gemini_client()
            settings.GEMINI_API_KEY = original_key

    def test_translated_foodkeeper_lookup_uses_one_ai_call(self):
        calls = []

        def fake_generate(_client, **kwargs):
            calls.append(kwargs.get("contents"))
            return SimpleNamespace(text='{"foodkeeper_id": null}')

        with patch.object(
            foodkeeper, "create_gemini_client", return_value=object()
        ), patch.object(
            foodkeeper, "generate_gemini_content", side_effect=fake_generate
        ):
            foodkeeper.match_foodkeeper(
                "Leche de Avena",
                "Other",
                allow_ai=True,
                name_en="Oat Milk",
            )
        self.assertEqual(len(calls), 1)

    def test_estimate_preview_runs_item_lookups_concurrently(self):
        from app.main import app

        db = SessionLocal()
        ids = []
        try:
            for name in ("Perf Oat Milk", "Perf Smoked Salmon"):
                item = FridgeItemModel(
                    item_name=name,
                    category="Other",
                    quantity=1,
                    unit="items",
                    expiration_date=None,
                    expiration_is_estimated=False,
                    storage_location="fridge",
                    added_date="2026-01-01",
                    is_opened=False,
                )
                db.add(item)
                db.commit()
                db.refresh(item)
                ids.append(item.id)
        finally:
            db.close()

        barrier = threading.Barrier(2)
        original = estimation.estimate_expiration

        def concurrent_estimate(**kwargs):
            barrier.wait(timeout=2)
            return original(**{**kwargs, "allow_ai": False})

        http = TestClient(app)
        try:
            with patch.object(
                estimation, "estimate_expiration", side_effect=concurrent_estimate
            ):
                response = http.post(
                    "/api/v1/fridge-items/estimate/preview",
                    json={
                        "items": [
                            {"item_id": item_id, "added_date": "2026-01-01"}
                            for item_id in ids
                        ]
                    },
                )
        finally:
            http.close()
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(
            [item["item_id"] for item in response.json()["items"]], ids
        )


if __name__ == "__main__":
    unittest.main()
