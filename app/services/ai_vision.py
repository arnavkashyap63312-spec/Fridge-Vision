import json
from datetime import date
from google.genai import types
from app.core.gemini import create_gemini_client, generate_gemini_content
from app.schemas.fridge import (
    ALLOWED_CATEGORIES,
    FOOD_ICON_KEYS,
    ScanType,
    VisionScanResult,
)
from app.core.i18n import get_language, get_language_name, normalize_language
from app.core.logger import get_logger


logger = get_logger(__name__)

_CATEGORIES_STR = ", ".join(ALLOWED_CATEGORIES)
_SPECIFIC_ICON_KEYS = [k for k in FOOD_ICON_KEYS if not k.startswith("category_")]
_ICON_KEYS_STR = ", ".join(_SPECIFIC_ICON_KEYS)


def _build_fridge_prompt(language_name: str = "English") -> str:
    today = date.today().isoformat()
    return f"""
You are an expert computer vision assistant for a smart kitchen app.
Today's date is {today}.
Write `scan_summary` and every item's `item_name` in {language_name}.
For every detected item, ALSO always fill `name_en` with the canonical English food name
(e.g. name: "Leche entera", name_en: "Whole Milk") so fridge matching, unit conversion,
spoilage risk and allergy checks work in every language.
Analyze the provided photo of a fridge, pantry, or countertop.
Identify all distinct food and beverage items visible.
For each item:
- Normalize the name (e.g., 'Whole Milk' instead of 'milk carton').
- Categorize into one of: {_CATEGORIES_STR}. Use 'Other' if it does not fit the others.
- Estimate numeric quantity and appropriate unit.
- Package size (package_size_quantity and package_size_unit):
  - ONLY if the package contents are clearly printed and legible on the packaging (e.g. '12 LARGE EGGS' on a carton -> unit='carton', package_size_quantity=12, package_size_unit='eggs'; '1 GALLON' on a milk jug -> unit='bottle', package_size_quantity=1, package_size_unit='gallon'; '20 slices' on bread -> unit='loaf', package_size_quantity=20, package_size_unit='slices'; '4 sticks' on butter -> unit='box', package_size_quantity=4, package_size_unit='sticks').
  - Leave BOTH null if the package size is not clearly shown. NEVER guess or assume a default size.
- Expiration date:
  - ONLY if a best-by, sell-by, use-by, or expiration date is clearly printed and legible on the packaging, return that exact date in YYYY-MM-DD format and set expiration_is_estimated to false.
  - If no date is clearly visible, or it is blurry/partial, leave expiration_date null and expiration_is_estimated false. NEVER estimate, guess, or invent a shelf-life or expiration date. The app estimates dates separately from the USDA FoodKeeper dataset using the added date and storage settings.
- Choose icon_key from this exact list: {_ICON_KEYS_STR}.
  - Use null if no specific icon clearly represents the food item (never pick a misleading icon).
- Set confidence to an integer from 0 to 100 representing your own estimate of how sure you are about the item's name, quantity, and unit (lower if blurry, partially hidden, or abbreviated; null if you cannot score it).
"""


def _build_receipt_prompt(language_name: str = "English") -> str:
    today = date.today().isoformat()
    return f"""
You are an expert OCR receipt parser for a grocery management app.
Today's date is {today}.
Write `scan_summary` and every item's `item_name` in {language_name}.
For every extracted item, ALSO always fill `name_en` with the canonical English food name
(e.g. name: "Manzanas", name_en: "Apples") so fridge matching, unit conversion,
spoilage risk and allergy checks work in every language.
Analyze the provided image of a store receipt line by line.
Extract all purchased grocery items.
For each item:
- Ignore non-food store items (e.g., paper towels, cleaners).
- Expand shortened receipt abbreviations (e.g., 'HNY CRSP APPL' -> 'Honeycrisp Apples').
- Infer quantity and unit (default unit to 'items' if unspecified).
- Package size (package_size_quantity and package_size_unit):
  - ONLY if the receipt clearly shows the size/count per package (e.g. 'EGGS 12CT' -> unit='carton', package_size_quantity=12, package_size_unit='eggs'; 'MILK 1 GAL' -> unit='bottle', package_size_quantity=1, package_size_unit='gallon'; 'CHEDDAR 8OZ' -> unit='pack', package_size_quantity=8, package_size_unit='oz').
  - Leave BOTH null if not clearly shown. NEVER guess.
- Assign a category from: {_CATEGORIES_STR}. Use 'Other' if it does not fit the others.
- Expiration date: receipts do not give reliable expiration dates. Leave expiration_date null and expiration_is_estimated false unless a clear printed date is visible on the receipt for that specific item. NEVER estimate or invent a shelf-life date; the app estimates dates separately from USDA FoodKeeper using the added date and storage settings.
- Choose icon_key from this exact list: {_ICON_KEYS_STR}.
  - Use null if no specific icon clearly represents the food item (never pick a misleading icon).
- Set confidence to an integer from 0 to 100 representing your own estimate of how sure you are about the item's name, quantity, and unit (lower if blurry, partially hidden, or abbreviated; null if you cannot score it).
"""


class VisionStrategyFactory:
    @staticmethod
    def get_instruction(scan_type: ScanType, language_name: str = "English") -> str:
        if scan_type == ScanType.FRIDGE_PHOTO:
            return _build_fridge_prompt(language_name)
        elif scan_type == ScanType.RECEIPT:
            return _build_receipt_prompt(language_name)
        else:
            raise ValueError(f"Unsupported scan type: {scan_type}")


class AIVisionService:
    def __init__(self):
        self.client = None

    def _get_client(self):
        if self.client is None:
            self.client = create_gemini_client()
        return self.client

    def process_scan(
        self,
        image_bytes: bytes,
        mime_type: str,
        scan_type: ScanType,
        language=None,
    ) -> VisionScanResult:
        schema_dict = VisionScanResult.model_json_schema()
        schema_str = json.dumps(schema_dict, separators=(",", ":"))

        language_name = get_language_name(
            normalize_language(language) or get_language()
        )
        base_instruction = VisionStrategyFactory.get_instruction(scan_type, language_name)
        system_instruction = f"{base_instruction}\n\nOutput your response strictly as valid JSON matching this exact schema:\n{schema_str}"

        image_part = types.Part.from_bytes(data=image_bytes, mime_type=mime_type)

        response = generate_gemini_content(
            self._get_client(),
            operation="scan preview",
            contents=["Extract all grocery items from this scan.", image_part],
            config=types.GenerateContentConfig(
                system_instruction=system_instruction,
                response_mime_type="application/json",
                response_schema=VisionScanResult,
            ),
        )

        logger.info("AI response received for %s scan", scan_type.value)

        raw_text = response.text
        logger.debug("Raw LLM output:\n%s", raw_text)

        parsed_result = VisionScanResult.model_validate_json(raw_text)
        return parsed_result
