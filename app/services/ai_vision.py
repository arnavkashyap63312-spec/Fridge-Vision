import os
import base64
from openai import OpenAI
from app.core.config import settings
from app.schemas.fridge import ScanType, VisionScanResult

JSON_INSTRUCTION = """
You must output your response strictly as a valid JSON object matching this schema:
{
  "items": [
    {
      "item_name": "string",
      "category": "string (Dairy, Produce, Meat, Bakery, Pantry, or Beverage)",
      "quantity": 1.0,
      "unit": "string or null",
      "expiration_date": "YYYY-MM-DD or null"
    }
  ]
}
"""

FRIDGE_PROMPT = f"""
You are an expert computer vision assistant for a smart kitchen app.
Analyze the provided photo of a fridge, pantry, or countertop.
Identify all distinct food and beverage items visible.
For each item:
- Normalize the name (e.g., 'Whole Milk' instead of 'milk carton').
- Categorize into Dairy, Produce, Meat, Bakery, Pantry, or Beverage.
- Estimate numeric quantity and appropriate unit.

{JSON_INSTRUCTION}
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

{JSON_INSTRUCTION}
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
        groq_api_key = settings.GROQ_API_KEY or os.getenv("GROQ_API_KEY")
        if not groq_api_key:
            raise RuntimeError("GROQ_API_KEY environment variable is missing in .env")
       #TODO 1:
        self.client = OpenAI(
            base_url="https://api.groq.com/openai/v1",
            api_key=groq_api_key
        )
        # Creates a connection to the grok server ai using our private key.

    def process_scan(self, image_bytes: bytes, mime_type: str, scan_type: ScanType) -> VisionScanResult:
        system_instruction = VisionStrategyFactory.get_instruction(scan_type)

        # print("successfully retrieved instruction")

        # TODO 2:
        base64_image = base64.b64encode(image_bytes).decode('utf-8')
        data_url = f"data:{mime_type};base64,{base64_image}"
        #Translate the image content into a base64 byte format with a label so that the ai we send it to can read it.
        
        # print("Translated image to base64")

        # TODO 3: 
        response = self.client.chat.completions.create(
            model="qwen/qwen3.6-27b",
            messages=[
                {"role": "system", "content": system_instruction},
                {
                    "role": "user",
                    "content": [
                        {
                            "type": "text", 
                            "text": "Extract all grocery items from this scan into the specified JSON format"
                        },
                        {
                            "type": "image_url",
                            "image_url": {"url": data_url}
                        }
                    ]
                }
            ],
            response_format={"type": "json_object"}
        )
        #Chooses the qwen model to use and and gives the ai the prompt and makes sure the ai responds in the pre-chosen format.
        
        print("AI response received")

        raw_json = response.choices[0].message.content
        parsed_result = VisionScanResult.model_validate_json(raw_json)

        # TODO 4:
        return parsed_result
        #Returns the condensed info and the result of what the AI told us after prompting it.