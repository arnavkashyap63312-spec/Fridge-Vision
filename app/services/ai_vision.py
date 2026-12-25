import os
import json
from datetime import date
from google import genai
from google.genai import types
from tenacity import retry, retry_if_exception, wait_exponential, stop_after_attempt
from app.core.config import settings
from app.core.gemini import is_retryable_gemini_error, log_gemini_retry
from app.schemas.fridge import (
    ALLOWED_CATEGORIES,
    FOOD_ICON_KEYS,
    ScanType,
    VisionScanResult,
)
from app.core.logger import get_logger


logger = get_logger(__name__)

_CATEGORIES_STR = ", ".join(ALLOWED_CATEGORIES)
_SPECIFIC_ICON_KEYS = [k for k in FOOD_ICON_KEYS if not k.startswith("category_")]
_ICON_KEYS_STR = ", ".join(_SPECIFIC_ICON_KEYS)


def _build_fridge_prompt() -> str:
    today = date.today().isoformat()
    return f"""
You are an expert computer vision assistant for a smart kitchen app.
Today's date is {today}.
Analyze the provided photo of a fridge, pantry, or countertop.
Identify all distinct food and beverage items visible.
For each item:
- Normalize the name (e.g., 'Whole Milk' instead of 'milk carton').
- Categorize into one of: {_CATEGORIES_STR}. Use 'Other' if it does not fit the others.
- Estimate numeric quantity and appropriate unit.
- Expiration date:
  - If a best-by, sell-by, or expiration date is clearly printed on the packaging, return that exact YYYY-MM-DD date and set expiration_is_estimated to false.
  - Otherwise, estimate a realistic shelf-life YYYY-MM-DD date relative to {today} (err on the short side for perishables like produce, meat, seafood, dairy, and bakery) and set expiration_is_estimated to true.
  - Only leave expiration_date null (with expiration_is_estimated false) for essentially indefinite non-perishables (e.g., salt, pure honey).
- Choose icon_key from this exact list: {_ICON_KEYS_STR}.
  - Use null if no specific icon clearly represents the food item (never pick a misleading icon).
"""


def _build_receipt_prompt() -> str:
    today = date.today().isoformat()
    return f"""
You are an expert OCR receipt parser for a grocery management app.
Today's date is {today}.
Analyze the provided image of a store receipt line by line.
Extract all purchased grocery items.
For each item:
- Ignore non-food store items (e.g., paper towels, cleaners).
- Expand shortened receipt abbreviations (e.g., 'HNY CRSP APPL' -> 'Honeycrisp Apples').
- Infer quantity and unit (default unit to 'items' if unspecified).
- Assign a category from: {_CATEGORIES_STR}. Use 'Other' if it does not fit the others.
- Expiration date: receipts do not print expiration dates, so estimate a realistic shelf-life YYYY-MM-DD date relative to {today} (err on the short side for perishables like produce, meat, seafood, dairy, and bakery) and set expiration_is_estimated to true.
  - Only leave expiration_date null (with expiration_is_estimated false) for essentially indefinite non-perishables (e.g., salt, pure honey).
- Choose icon_key from this exact list: {_ICON_KEYS_STR}.
  - Use null if no specific icon clearly represents the food item (never pick a misleading icon).
"""


class VisionStrategyFactory:
    @staticmethod
    def get_instruction(scan_type: ScanType) -> str:
        if scan_type == ScanType.FRIDGE_PHOTO:
            return _build_fridge_prompt()
        elif scan_type == ScanType.RECEIPT:
            return _build_receipt_prompt()
        else:
            raise ValueError(f"Unsupported scan type: {scan_type}")


class AIVisionService:
    def __init__(self):
        gemini_api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        if not gemini_api_key:
            raise RuntimeError("GEMINI_API_KEY environment variable is missing in .env")
        self.client = genai.Client(api_key=gemini_api_key)

    @retry(
        retry=retry_if_exception(is_retryable_gemini_error),
        wait=wait_exponential(multiplier=1, min=2, max=10),
        stop=stop_after_attempt(4),
        before_sleep=log_gemini_retry,
    )
    def _call_gemini_with_retry(self, image_part, system_instruction):
        return self.client.models.generate_content(
            model=settings.GEMINI_MODEL,
            contents=["Extract all grocery items from this scan.", image_part],
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=VisionScanResult,
            ),
        )

    def process_scan(
        self, image_bytes: bytes, mime_type: str, scan_type: ScanType
    ) -> VisionScanResult:
        schema_dict = VisionScanResult.model_json_schema()
        schema_str = json.dumps(schema_dict, indent=2)

        base_instruction = VisionStrategyFactory.get_instruction(scan_type)
        system_instruction = f"{base_instruction}\n\nOutput your response strictly as valid JSON matching this exact schema:\n{schema_str}"

        image_part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)

        response = self._call_gemini_with_retry(image_part, system_instruction)

        logger.info("AI response received for %s scan", scan_type.value)

        raw_text = response.text
        logger.debug("Raw LLM output:\n%s", raw_text)

        parsed_result = VisionScanResult.model_validate_json(raw_text)
        return parsed_result
