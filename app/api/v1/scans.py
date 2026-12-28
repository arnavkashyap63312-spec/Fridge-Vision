from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import date

from app.core.database import get_db
from app.core.i18n import get_language, normalize_language, t
from app.core.gemini import (
    GeminiCallError,
    gemini_error_response,
    log_gemini_failure,
)
from app.models.fridge import FridgeItemModel
from app.schemas.fridge import (
    ScanType,
    VisionScanResult,
    FridgeItemResponse,
    ScanPreviewResponse,
    STORAGE_LOCATIONS,
    is_valid_quantity,
)
from app.services import estimation
from app.services.ai_vision import AIVisionService
from app.core.logger import get_logger

router = APIRouter()
logger = get_logger(__name__)
ai_service = AIVisionService()


@router.post("/scans/preview", response_model=ScanPreviewResponse)
async def preview_scan(
    scan_type: ScanType = Form(
        ..., description="Select scan mode: 'fridge_photo' or 'receipt'"
    ),
    file: UploadFile = File(..., description="Image file (JPG/PNG/WEBP)"),
    language: Optional[str] = Form(None, description="Reply language code (en/es/fr/hi/zh)"),
):
    """Parse a fridge photo or receipt and return editable items without saving."""
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        logger.warning("Rejected scan preview %s: unsupported type %s", file.filename, file.content_type)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Invalid file type. Only JPEG, PNG, and WEBP images are allowed."),
        )

    image_bytes = await file.read()
    logger.info("Scan preview received: type=%s file=%s size=%d bytes", scan_type.value, file.filename, len(image_bytes))
    try:
        scan_result: VisionScanResult = ai_service.process_scan(
            image_bytes=image_bytes,
            mime_type=file.content_type,
            scan_type=scan_type,
            language=normalize_language(language) or get_language(),
        )
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("scan preview", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    # Scans only provide printed dates. Never trust AI to estimate shelf lives.
    # Empty items are blocked: keep only rows with a real name, unit, and positive quantity.
    normalized_items = []
    dropped_items = 0
    for item in scan_result.detected_items:
        item.expiration_is_estimated = False
        has_name = bool(str(item.item_name or "").strip())
        has_unit = bool(str(item.unit or "").strip())
        if not (has_name and has_unit and is_valid_quantity(item.quantity)):
            dropped_items += 1
            continue
        normalized_items.append(item)

    if dropped_items:
        logger.warning(
            "Scan preview dropped %d item(s) with a blank name/unit or a zero/invalid quantity",
            dropped_items,
        )
    logger.info("Scan preview found %d items: %s", len(normalized_items), scan_result.scan_summary)
    return ScanPreviewResponse(
        scan_summary=scan_result.scan_summary,
        detected_items=normalized_items,
    )


@router.post(
    "/scans",
    response_model=List[FridgeItemResponse],
    status_code=status.HTTP_201_CREATED,
)
async def upload_and_process_scan(
    scan_type: ScanType = Form(
        ..., description="Select scan mode: 'fridge_photo' or 'receipt'"
    ),
    file: UploadFile = File(..., description="Image file (JPG/PNG/WEBP)"),
    language: Optional[str] = Form(None, description="Reply language code (en/es/fr/hi/zh)"),
    added_date: Optional[str] = Form(
        None, description="Date bought/stored in YYYY-MM-DD; defaults to today"
    ),
    storage_location: str = Form(
        "fridge", description="Where items are stored: fridge, freezer, or pantry"
    ),
    is_opened: bool = Form(False, description="Whether the scanned items are opened"),
    db: Session = Depends(get_db),
):
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        logger.warning("rejected scan upload %s: unsupported type %s", file.filename, file.content_type)
        # LOG TODO 5: Log at WARNING that a file was rejected. Include file.filename and file.content_type.
        # Hint: logger.warning("Rejected scan upload %s: unsupported type %s", file.filename, file.content_type)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("Invalid file type. Only JPEG, PNG, and WEBP images are allowed."),
        )
    # This checks if file content is jpeg, png, or webp and if it isn't it raises an HTTP exception of 400 saying bad request and sends back bad file type message.

    image_bytes = await file.read()

    # LOG TODO 6: Log at INFO that a scan was received. Include scan_type.value, file.filename and the size in bytes.
    # Hint: logger.info("Scan received: type=%s file=%s size=%d bytes", scan_type.value, file.filename, len(image_bytes))
    logger.info("Scan received: type=%s file=%s size=%d bytes", scan_type.value, file.filename, len(image_bytes))
    try:
        scan_result: VisionScanResult = ai_service.process_scan(
            image_bytes=image_bytes,
            mime_type=file.content_type,
            scan_type=scan_type,
            language=normalize_language(language) or get_language(),
        )
    # Tells our AI to look at the photo and find the different food.
    # Then redefines everything and saves teh final list into scan result.
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("scan processing", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    clean_location = (storage_location or "fridge").strip().lower()
    if clean_location not in STORAGE_LOCATIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=t("storage_location must be one of fridge, freezer, pantry."),
        )
    if added_date:
        try:
            clean_added_date = date.fromisoformat(added_date.strip()).isoformat()
        except ValueError as exc:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=t("added_date must be in YYYY-MM-DD format."),
            ) from exc
    else:
        clean_added_date = date.today().isoformat()

    saved_db_items = []
    dropped_items = 0
    for item in scan_result.detected_items:
        has_name = bool(str(item.item_name or "").strip())
        has_unit = bool(str(item.unit or "").strip())
        if not (has_name and has_unit and is_valid_quantity(item.quantity)):
            # Never save empty items ("trick cake, 0 items").
            dropped_items += 1
            continue
        db_item = FridgeItemModel(
            item_name=item.item_name,
            name_en=item.name_en,
            category=item.category,
            quantity=item.quantity,
            unit=item.unit,
            package_size_quantity=item.package_size_quantity,
            package_size_unit=item.package_size_unit,
            expiration_date=item.expiration_date,
            expiration_is_estimated=bool(
                item.expiration_date and item.expiration_is_estimated
            ),
            icon_key=item.icon_key,
            storage_location=clean_location,
            added_date=clean_added_date,
            is_opened=bool(is_opened),
        )
        db.add(db_item)
        # Printed dates are preserved; only missing dates are estimated.
        if not db_item.expiration_date:
            estimation.apply_estimate_fields(db_item, allow_ai=False)
        saved_db_items.append(db_item)

    db.commit()
    for db_item in saved_db_items:
        db.refresh(db_item)

    # LOG TODO 8: Log at INFO how many items were saved, plus the AI's one-line summary.
    # Hint: logger.info("Scan saved %d items: %s", len(saved_db_items), scan_result.scan_summary)
    if dropped_items:
        logger.warning(
            "Scan upload dropped %d item(s) with a blank name/unit or a zero/invalid quantity",
            dropped_items,
        )
    logger.info("Scan saved %d items: %s", len(saved_db_items), scan_result.scan_summary)
    # Loops through all the items in the scan result and makes sure it is all in the right format and then adds to database and then commits to finalize change.
    return saved_db_items
