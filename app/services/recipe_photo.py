import json
import threading
import time
import uuid
from pathlib import Path
from typing import Any, Dict, List, Optional, Tuple
from urllib.error import HTTPError, URLError
from urllib.parse import urlencode
from urllib.request import Request, urlopen

from app.core.config import settings
from app.core.i18n import t
from app.core.logger import get_logger

logger = get_logger(__name__)

RECIPE_IMAGES_DIR = Path(__file__).resolve().parents[2] / "data" / "recipe_images"
RECIPE_IMAGES_DIR.mkdir(parents=True, exist_ok=True)

PIXABAY_API_URL = "https://pixabay.com/api/"
PIXABAY_SITE_URL = "https://pixabay.com/"
PIXABAY_CACHE_TTL_SECONDS = 24 * 60 * 60
MAX_QUERY_LENGTH = 99  # Keep search queries strictly under 100 characters.
PER_PAGE = 6
REQUEST_TIMEOUT_SECONDS = 15
DOWNLOAD_TIMEOUT_SECONDS = 20
MAX_IMAGE_BYTES = 20 * 1024 * 1024


class PixabayError(RuntimeError):
    """Raised when a Pixabay request or image download fails."""


class PixabayNotConfiguredError(PixabayError):
    """Raised when PIXABAY_API_KEY is missing from the backend environment."""


def _safe_recipe_id(recipe_id: str) -> str:
    safe = "".join(ch for ch in recipe_id if ch.isalnum() or ch in ("-", "_"))
    return safe or "recipe"


def _detect_image_extension(data: bytes, content_type: Optional[str] = None) -> Optional[str]:
    if data[:3] == b"\xff\xd8\xff":
        return ".jpg"
    if data[:8] == b"\x89PNG\r\n\x1a\n":
        return ".png"
    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return ".webp"
    if data[:6] in (b"GIF87a", b"GIF89a"):
        return ".gif"

    normalized = (content_type or "").split(";")[0].strip().lower()
    if normalized == "image/jpeg":
        return ".jpg"
    if normalized == "image/png":
        return ".png"
    if normalized == "image/webp":
        return ".webp"
    if normalized == "image/gif":
        return ".gif"
    return None


def _clip_query(text: str) -> str:
    query = " ".join((text or "").split()).strip()
    if len(query) <= MAX_QUERY_LENGTH:
        return query
    clipped = query[:MAX_QUERY_LENGTH]
    if " " in clipped:
        clipped = clipped.rsplit(" ", 1)[0]
    return clipped.strip(" ,-")


class PixabayPhotoService:
    """Searches Pixabay for recipe photos and stores selected photos locally."""

    def __init__(self) -> None:
        self._cache_lock = threading.Lock()
        self._search_cache: Dict[str, Tuple[float, List[Dict[str, Any]]]] = {}

    def _api_key(self) -> str:
        key = (settings.PIXABAY_API_KEY or "").strip()
        if not key:
            raise PixabayNotConfiguredError(
                t("PIXABAY_API_KEY is missing from the backend environment.")
            )
        return key

    def _request_json(self, params: Dict[str, str]) -> Dict[str, Any]:
        # Never log the request URL: it contains the API key.
        query_params = {**params, "key": self._api_key()}
        url = f"{PIXABAY_API_URL}?{urlencode(query_params)}"
        req = Request(
            url,
            headers={
                "User-Agent": "Fridge-Vision/1.0",
                "Accept": "application/json",
            },
        )
        try:
            with urlopen(req, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                payload = response.read()
        except HTTPError as exc:
            logger.warning("Pixabay API returned HTTP %s", exc.code)
            raise PixabayError(t("Pixabay search failed.")) from exc
        except (URLError, TimeoutError) as exc:
            logger.warning("Pixabay API request failed")
            raise PixabayError(t("Pixabay search failed.")) from exc

        try:
            data = json.loads(payload.decode("utf-8"))
        except (UnicodeDecodeError, json.JSONDecodeError) as exc:
            logger.warning("Pixabay API returned invalid JSON")
            raise PixabayError(t("Pixabay search failed.")) from exc
        if not isinstance(data, dict):
            raise PixabayError(t("Pixabay search failed."))
        return data

    def search_food_photos(self, query: str, per_page: int = PER_PAGE) -> List[Dict[str, Any]]:
        cleaned = _clip_query(query)
        if not cleaned:
            return []

        cache_key = f"{cleaned.lower()}|{per_page}"
        now = time.time()
        with self._cache_lock:
            cached = self._search_cache.get(cache_key)
            if cached and now - cached[0] < PIXABAY_CACHE_TTL_SECONDS:
                return list(cached[1])

        data = self._request_json(
            {
                "q": cleaned,
                "category": "food",
                "image_type": "photo",
                "orientation": "horizontal",
                "safesearch": "true",
                "per_page": str(per_page),
                "page": "1",
            }
        )
        raw_hits = data.get("hits")
        hits = [hit for hit in raw_hits if isinstance(hit, dict)] if isinstance(raw_hits, list) else []

        with self._cache_lock:
            self._search_cache[cache_key] = (time.time(), hits)
        return list(hits)

    def search_for_recipe(
        self,
        title: str,
        ingredient_names: List[str],
        per_page: int = PER_PAGE,
    ) -> Tuple[Optional[str], List[Dict[str, Any]]]:
        ingredients = [name.strip() for name in ingredient_names if name and name.strip()]
        queries: List[str] = []

        title_query = _clip_query(title)
        if title_query:
            queries.append(title_query)
        if len(ingredients) >= 2:
            two_query = _clip_query(" ".join(ingredients[:2]))
            if two_query:
                queries.append(two_query)
        if ingredients:
            main_query = _clip_query(ingredients[0])
            if main_query:
                queries.append(main_query)

        seen: set = set()
        for query in queries:
            normalized = query.lower()
            if normalized in seen:
                continue
            seen.add(normalized)
            hits = self.search_food_photos(query, per_page=per_page)
            if hits:
                return query, hits
        return None, []

    def find_best_photo(
        self,
        title: str,
        ingredient_names: List[str],
    ) -> Optional[Dict[str, Any]]:
        _, hits = self.search_for_recipe(title, ingredient_names, per_page=PER_PAGE)
        return hits[0] if hits else None

    def get_photo_by_id(self, photo_id: int) -> Optional[Dict[str, Any]]:
        data = self._request_json({"id": str(photo_id)})
        raw_hits = data.get("hits")
        if not isinstance(raw_hits, list):
            return None
        for hit in raw_hits:
            if isinstance(hit, dict) and str(hit.get("id")) == str(photo_id):
                return hit
        return None

    @staticmethod
    def to_option(hit: Dict[str, Any]) -> Dict[str, Any]:
        photo_id = hit.get("id")
        page_url = hit.get("pageURL") or PIXABAY_SITE_URL
        return {
            "id": int(photo_id) if photo_id is not None else 0,
            "preview_url": hit.get("webformatURL") or hit.get("previewURL") or "",
            "page_url": page_url,
            "tags": hit.get("tags") or "",
            "photographer": hit.get("user") or "",
        }

    @staticmethod
    def page_url_for_hit(hit: Dict[str, Any]) -> str:
        return hit.get("pageURL") or PIXABAY_SITE_URL

    def _download_bytes(self, url: str) -> Tuple[bytes, str]:
        req = Request(
            url,
            headers={
                "User-Agent": "Fridge-Vision/1.0",
                "Accept": "image/*,*/*;q=0.8",
            },
        )
        try:
            with urlopen(req, timeout=DOWNLOAD_TIMEOUT_SECONDS) as response:
                content_type = response.headers.get("Content-Type", "")
                data = response.read(MAX_IMAGE_BYTES + 1)
        except HTTPError as exc:
            logger.warning("Pixabay image download returned HTTP %s", exc.code)
            raise PixabayError(t("Could not download the selected photo.")) from exc
        except (URLError, TimeoutError) as exc:
            logger.warning("Pixabay image download failed")
            raise PixabayError(t("Could not download the selected photo.")) from exc

        if len(data) > MAX_IMAGE_BYTES:
            raise PixabayError(t("The selected photo is too large."))
        if not data:
            raise PixabayError(t("Pixabay returned an empty photo."))
        return data, content_type

    def download_photo(
        self,
        recipe_id: str,
        hit: Dict[str, Any],
    ) -> Tuple[str, str]:
        image_url = (
            hit.get("largeImageURL")
            or hit.get("webformatURL")
            or hit.get("previewURL")
        )
        if not image_url:
            raise PixabayError(t("The selected photo has no downloadable image."))

        data, content_type = self._download_bytes(str(image_url))
        ext = _detect_image_extension(data, content_type)
        if not ext:
            raise PixabayError(t("Pixabay did not return a valid image."))

        photo_id = str(hit.get("id") or "photo")
        filename = f"{_safe_recipe_id(recipe_id)}-pixabay-{photo_id}{ext}"
        dest = RECIPE_IMAGES_DIR / filename
        try:
            dest.write_bytes(data)
        except OSError as exc:
            logger.error("Could not save recipe photo to %s", dest)
            raise PixabayError(t("Could not save the selected photo.")) from exc

        logger.info("Saved Pixabay photo for recipe %s to %s", recipe_id, filename)
        return f"/api/v1/recipe-images/{filename}", filename

    def save_uploaded_photo(
        self,
        recipe_id: str,
        data: bytes,
        content_type: Optional[str] = None,
    ) -> Tuple[str, str]:
        if not data:
            raise ValueError(t("Please choose an image file to upload."))
        if len(data) > MAX_IMAGE_BYTES:
            raise ValueError(t("That image is too large. Please choose one under 20 MB."))
        ext = _detect_image_extension(data, content_type)
        if not ext:
            raise ValueError(t("Please upload a JPG, PNG, WEBP, or GIF image."))

        filename = f"{_safe_recipe_id(recipe_id)}-upload-{uuid.uuid4().hex[:10]}{ext}"
        dest = RECIPE_IMAGES_DIR / filename
        try:
            dest.write_bytes(data)
        except OSError as exc:
            logger.error("Could not save uploaded recipe photo to %s", dest)
            raise ValueError(t("Could not save that image. Please try again.")) from exc

        logger.info("Saved uploaded photo for recipe %s to %s", recipe_id, filename)
        return f"/api/v1/recipe-images/{filename}", filename


def remove_local_recipe_image(image_url: Optional[str]) -> None:
    """Delete a previously stored recipe image if it lives in our image folder."""
    if not image_url or not image_url.startswith("/api/v1/recipe-images/"):
        return
    filename = Path(image_url).name
    if filename != image_url.rsplit("/", 1)[-1] or ".." in filename:
        return
    path = (RECIPE_IMAGES_DIR / filename).resolve()
    if path.parent != RECIPE_IMAGES_DIR.resolve() or not path.is_file():
        return
    try:
        path.unlink()
    except OSError:
        logger.warning("Failed to remove old recipe image %s", path)


photo_service = PixabayPhotoService()
