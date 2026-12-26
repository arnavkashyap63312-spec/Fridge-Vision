"""Empty-item blocking and removal-with-undo tests (isolated DB, mocked AI)."""
import os
import tempfile
import unittest
from pathlib import Path
from types import SimpleNamespace
from unittest.mock import patch

# Configure an isolated database before importing the FastAPI app modules.
_TMP_DIR = tempfile.mkdtemp(prefix="fv-empty-items-tests-")
_DB_PATH = Path(_TMP_DIR) / "test.db"
os.environ["DATABASE_URL"] = f"sqlite:///{_DB_PATH}"

from fastapi.testclient import TestClient  # noqa: E402

from app.main import app  # noqa: E402
from app.schemas.fridge import VisionScanResult, ScanType  # noqa: E402

_VALID_ITEM = {
    "item_name": "Test Milk",
    "category": "Dairy",
    "quantity": 2,
    "unit": "gallons",
}


def _scan_result(items):
    return VisionScanResult(
        scan_summary="summary",
        detected_items=[
            {**item, "expiration_is_estimated": False}
            for item in items
        ],
    )


class NoEmptyItemsTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.http = TestClient(app)
        cls.http.post("/api/v1/fridge-items", json=_VALID_ITEM)

    def _post_invalid(self, quantity):
        return self.http.post(
            "/api/v1/fridge-items",
            json={**_VALID_ITEM, "item_name": "Bad Item", "quantity": quantity},
        )

    def test_backend_rejects_zero_negative_and_blank_quantities(self):
        for bad in (0, -1, "", None, "abc"):
            response = self._post_invalid(bad)
            self.assertEqual(response.status_code, 422, f"{bad!r}: {response.text}")

    def test_valid_quantity_is_accepted(self):
        response = self._post_invalid(1.5)
        self.assertEqual(response.status_code, 201, response.text)
        self.assertEqual(response.json()["quantity"], 1.5)

    def test_scan_preview_drops_empty_items(self):
        items = [
            {"item_name": "Trick Cake", "category": "Bakery", "quantity": 0, "unit": "items"},
            {"item_name": "Cheese", "category": "Dairy", "quantity": 1, "unit": "block"},
            {"item_name": "Blank Unit", "category": "Pantry", "quantity": 2, "unit": ""},
        ]
        from app.api.v1 import scans as scans_api

        with patch.object(
            scans_api.ai_service,
            "process_scan",
            return_value=_scan_result(items),
        ):
            response = self.http.post(
                "/api/v1/scans/preview",
                data={"scan_type": ScanType.RECEIPT.value},
                files={"file": ("r.png", b"not-real", "image/png")},
            )
        self.assertEqual(response.status_code, 200, response.text)
        detected = response.json()["detected_items"]
        self.assertEqual([d["item_name"] for d in detected], ["Cheese"])

    def test_delete_returns_undo_snapshot_and_undo_restores(self):
        created = self.http.post(
            "/api/v1/fridge-items",
            json={**_VALID_ITEM, "item_name": "Doomed Yogurt", "quantity": 3, "unit": "cups"},
        ).json()

        removed = self.http.delete(f"/api/v1/fridge-items/{created['id']}")
        self.assertEqual(removed.status_code, 200, removed.text)
        body = removed.json()
        self.assertTrue(body["item"]["is_consumed"])
        self.assertEqual(body["undo"]["quantity_before"], 3)
        self.assertEqual(body["undo"]["item_id"], created["id"])

        listing = self.http.get("/api/v1/fridge-items").json()
        self.assertNotIn(created["id"], [item["id"] for item in listing])

        undone = self.http.post(
            f"/api/v1/fridge-items/{created['id']}/delete/undo", json=body["undo"]
        )
        self.assertEqual(undone.status_code, 200, undone.text)
        restored = undone.json()["item"]
        self.assertFalse(restored["is_consumed"])
        self.assertEqual(restored["quantity"], 3)

        listing = self.http.get("/api/v1/fridge-items").json()
        self.assertIn(created["id"], [item["id"] for item in listing])

    def test_consume_confirm_rejects_non_positive_amounts(self):
        created = self.http.post(
            "/api/v1/fridge-items",
            json={**_VALID_ITEM, "item_name": "Confirm Bread", "quantity": 2, "unit": "loaves"},
        ).json()
        response = self.http.post(
            "/api/v1/consume/confirm",
            json={"updates": [{"item_id": created["id"], "amount_consumed": 0}]},
        )
        self.assertEqual(response.status_code, 400, response.text)

    def test_update_rejects_zero_negative_and_blank_quantities(self):
        created = self.http.post(
            "/api/v1/fridge-items",
            json={**_VALID_ITEM, "item_name": "Updatable Milk", "quantity": 2, "unit": "gallons"},
        ).json()
        for bad in (0, -1, "", "abc", None):
            response = self.http.put(
                f"/api/v1/fridge-items/{created['id']}",
                json={**_VALID_ITEM, "item_name": "Updatable Milk", "quantity": bad, "unit": "gallons"},
            )
            self.assertEqual(response.status_code, 422, f"{bad!r}: {response.text}")

    def test_bulk_add_rejects_batch_containing_zero_quantity(self):
        response = self.http.post(
            "/api/v1/fridge-items/bulk",
            json=[
                {**_VALID_ITEM, "item_name": "Valid Bulk Milk", "quantity": 2, "unit": "liters"},
                {**_VALID_ITEM, "item_name": "Bad Bulk", "quantity": 0},
            ],
        )
        self.assertEqual(response.status_code, 422, response.text)
        # Atomic: the valid item in the batch was not created either.
        listing = self.http.get("/api/v1/fridge-items").json()
        self.assertNotIn(
            "Valid Bulk Milk", [item["item_name"] for item in listing]
        )

    def test_scan_save_drops_zero_quantity_items(self):
        from app.api.v1 import scans as scans_api

        with patch.object(
            scans_api.ai_service,
            "process_scan",
            return_value=_scan_result(
                [
                    {"item_name": "Zero Cake", "category": "Bakery", "quantity": 0, "unit": "items"},
                    {"item_name": "Saved Cheese", "category": "Dairy", "quantity": 1, "unit": "block"},
                ]
            ),
        ):
            response = self.http.post(
                "/api/v1/scans",
                data={"scan_type": ScanType.RECEIPT.value},
                files={"file": ("r.png", b"not-real", "image/png")},
            )
        self.assertEqual(response.status_code, 201, response.text)
        saved_names = [item["item_name"] for item in response.json()]
        self.assertEqual(saved_names, ["Saved Cheese"])


if __name__ == "__main__":
    unittest.main()
