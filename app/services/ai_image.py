import mimetypes
import os
from pathlib import Path
from typing import List, Optional, Tuple

from google import genai
from google.genai import types

from app.core.config import settings
from app.core.logger import get_logger

logger = get_logger(__name__)

# Single explicitly approved image generation model (paid model).
IMAGE_MODEL = "gemini-3.1-flash-lite-image"

RECIPE_IMAGES_DIR = Path(__file__).resolve().parents[2] / "data" / "recipe_images"
RECIPE_IMAGES_DIR.mkdir(parents=True, exist_ok=True)


class RecipeImageService:
    """Generates and stores one food photo per library recipe using Gemini."""

    def __init__(self) -> None:
        gemini_api_key = settings.GEMINI_API_KEY or os.getenv("GEMINI_API_KEY")
        if not gemini_api_key:
            raise RuntimeError("GEMINI_API_KEY environment variable is missing in .env")
        self.client = genai.Client(api_key=gemini_api_key)

    def _build_prompt(self, title: str, ingredients: List[str], meal_type: Optional[str]) -> str:
        ing_preview = ", ".join(ingredients[:8]) if ingredients else ""
        meal_clause = f" ({meal_type})" if meal_type else ""
        parts = [
            f"Editorial overhead food photography of {title}{meal_clause}.",
            f"Key ingredients: {ing_preview}." if ing_preview else "",
            "Served in simple stoneware on a warm light linen or wooden kitchen table.",
            "Soft natural morning window light, warm calm muted tones, shallow depth of field.",
            "No text, no labels, no watermarks, no hands, no utensils blocking the dish.",
        ]
        return " ".join(p for p in parts if p)

    def generate_and_save(
        self,
        recipe_id: str,
        title: str,
        ingredients: List[str],
        meal_type: Optional[str] = None,
    ) -> Tuple[str, str]:
        """Generate a single image (NO automatic retry) and persist it on disk.

        Returns (relative_api_url, filename).
        """
        prompt = self._build_prompt(title, ingredients, meal_type)
        logger.info("Generating recipe image for %s (%s) via %s", recipe_id, title, IMAGE_MODEL)

        # Single attempt only — paid model, do NOT auto-retry on failure.
        response = self.client.models.generate_content(
            model=IMAGE_MODEL,
            contents=[prompt],
            config=types.GenerateContentConfig(
                response_modalities=["IMAGE"],
            ),
        )

        image_bytes = None
        mime_type = "image/png"
        for candidate in getattr(response, "candidates", None) or []:
            content = getattr(candidate, "content", None)
            for part in getattr(content, "parts", None) or []:
                inline = getattr(part, "inline_data", None)
                if inline and getattr(inline, "data", None):
                    image_bytes = inline.data
                    mime_type = getattr(inline, "mime_type", None) or "image/png"
                    break
            if image_bytes:
                break

        if not image_bytes:
            raise RuntimeError("Gemini did not return image data for this recipe.")

        ext = mimetypes.guess_extension(mime_type) or ".png"
        if ext == ".jpe":
            ext = ".jpg"

        safe_id = "".join(ch for ch in recipe_id if ch.isalnum() or ch in ("-", "_"))
        filename = f"{safe_id}{ext}"
        dest = RECIPE_IMAGES_DIR / filename
        dest.write_bytes(image_bytes)

        logger.info("Saved recipe image to %s (%d bytes)", dest, len(image_bytes))
        return f"/api/v1/recipe-images/{filename}", filename
