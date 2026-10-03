import os
import json
from google import genai
from google.genai import types
import re
from tenacity import retry, wait_exponential, stop_after_attempt
from app.core.config import settings
from app.schemas.fridge import ScanType, VisionScanResult
from app.core.logger import get_logger
import logging
from tenacity import before_sleep_log
@retry(before_sleep=before_sleep_log(logger, logging.WARNING))

logger = get_logger(__name__)

FRIDGE_PROMPT = f"""
You are an expert computer vision assistant for a smart kitchen app.
Analyze the provided photo of a fridge, pantry, or countertop.
Identify all distinct food and beverage items visible.
For each item:
- Normalize the name (e.g., 'Whole Milk' instead of 'milk carton').
- Categorize into Dairy, Produce, Meat, Bakery, Pantry, or Beverage.
- Estimate numeric quantity and appropriate unit.
"""

RECEIPT_PROMPT = f"""
You are an expert OCR receipt parser for a grocery management app.
Analyze the provided image of a store receipt line by line.
Extract all purchased grocery items.
For each item:
- Ignore non-food store items (e.g., paper towels, cleaners).
- Expand shortened receipt abbreviations (e.g., 'HNY CRSP APPL' -> 'Honeycrisp Apples').
- Infer quantity and unit (default unit to 'items' if unspecified).
- Assign an appropriate food category.
"""


class VisionStrategyFactory:
    @staticmethod
    def get_instruction(scan_type: ScanType) -> str:
        if scan_type == ScanType.FRIDGE_PHOTO:
            return FRIDGE_PROMPT
        elif scan_type == ScanType.RECEIPT:
            return RECEIPT_PROMPT
        else:
            raise ValueError(f"Unsupported scan type: {scan_type}")


class AIVisionService:
    def __init__(self):
        gemini_api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        if not gemini_api_key:
            raise RuntimeError("GEMINI_API_KEY environment variable is missing in .env")
        self.client = genai.Client(api_key=gemini_api_key)
        # Creates a connection to the grok server ai using our private key.

    # LOG TODO 9: Log a WARNING each time Gemini is retried, so flaky API calls are visible.
    # tenacity has a built-in helper for this. Add these imports at the top of the file:
    #     import logging
    #     from tenacity import before_sleep_log
    # then add this argument to the @retry(...) decorator below:
    #     before_sleep=before_sleep_log(logger, logging.WARNING)
    @retry(
        wait=wait_exponential(multiplier=1, min=2, max=10), stop=stop_after_attempt(4)
    )
    def _call_gemini_with_retry(self, image_part, system_instruction):
        return self.client.models.generate_content(
            model="gemini-3.7-flash",  # Or whichever model variant is active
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
        # Translate the image content into a base64 byte format with a label so that the ai we send it to can read it.

        response = self._call_gemini_with_retry(image_part, system_instruction)
        # Chooses the qwen model to use and and gives the ai the prompt and makes sure the ai responds in the pre-chosen format.

        # Worked example of the logger replacing print(): INFO for the event, DEBUG for the noisy payload.
        logger.info("AI response received for %s scan", scan_type.value)

        raw_text = response.text
        logger.debug(
            "Raw LLM output:\n%s", raw_text
        )

        parsed_result = VisionScanResult.model_validate_json(raw_text)

        # Returns the condensed info and the result of what the AI told us after prompting it.
        return parsed_result
