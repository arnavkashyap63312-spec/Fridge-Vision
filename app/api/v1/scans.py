from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.core.gemini import (
    GeminiCallError,
    gemini_error_response,
    log_gemini_failure,
)
from app.models.fridge import FridgeItemModel
from app.schemas.fridge import ScanType, VisionScanResult, FridgeItemResponse, ScanPreviewResponse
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
):
    """Parse a fridge photo or receipt and return editable items without saving."""
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        logger.warning("Rejected scan preview %s: unsupported type %s", file.filename, file.content_type)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only JPEG, PNG, and WEBP images are allowed.",
        )

    image_bytes = await file.read()
    logger.info("Scan preview received: type=%s file=%s size=%d bytes", scan_type.value, file.filename, len(image_bytes))
    try:
        scan_result: VisionScanResult = ai_service.process_scan(
            image_bytes=image_bytes, mime_type=file.content_type, scan_type=scan_type
        )
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("scan preview", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    # Enforce expiration_is_estimated consistency before sending to UI.
    normalized_items = []
    for item in scan_result.detected_items:
        item.expiration_is_estimated = bool(item.expiration_date and item.expiration_is_estimated)
        normalized_items.append(item)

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
    db: Session = Depends(get_db),
):
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        logger.warning("rejected scan upload %s: unsupported type %s", file.filename, file.content_type)
        # LOG TODO 5: Log at WARNING that a file was rejected. Include file.filename and file.content_type.
        # Hint: logger.warning("Rejected scan upload %s: unsupported type %s", file.filename, file.content_type)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only JPEG, PNG, and WEBP images are allowed.",
        )
    # This checks if file content is jpeg, png, or webp and if it isn't it raises an HTTP exception of 400 saying bad request and sends back bad file type message.

    image_bytes = await file.read()

    # LOG TODO 6: Log at INFO that a scan was received. Include scan_type.value, file.filename and the size in bytes.
    # Hint: logger.info("Scan received: type=%s file=%s size=%d bytes", scan_type.value, file.filename, len(image_bytes))
    logger.info("Scan received: type=%s file=%s size=%d bytes", scan_type.value, file.filename, len(image_bytes))
    try:
        scan_result: VisionScanResult = ai_service.process_scan(
            image_bytes=image_bytes, mime_type=file.content_type, scan_type=scan_type
        )
    # Tells our AI to look at the photo and find the different food.
    # Then redefines everything and saves teh final list into scan result.
    except GeminiCallError as exc:
        raise HTTPException(status_code=exc.http_status, detail=exc.detail) from exc
    except Exception as exc:
        log_gemini_failure("scan processing", exc)
        error_status, detail = gemini_error_response(exc)
        raise HTTPException(status_code=error_status, detail=detail) from exc

    saved_db_items = []
    for item in scan_result.detected_items:
        db_item = FridgeItemModel(
            item_name=item.item_name,
            category=item.category,
            quantity=item.quantity,
            unit=item.unit,
            expiration_date=item.expiration_date,
            expiration_is_estimated=bool(item.expiration_date and item.expiration_is_estimated),
            icon_key=item.icon_key,
        )
        db.add(db_item)
        saved_db_items.append(db_item)

    db.commit()
    for db_item in saved_db_items:
        db.refresh(db_item)

    # LOG TODO 8: Log at INFO how many items were saved, plus the AI's one-line summary.
    # Hint: logger.info("Scan saved %d items: %s", len(saved_db_items), scan_result.scan_summary)
    logger.info("Scan saved %d items: %s", len(saved_db_items), scan_result.scan_summary)
    # Loops through all the items in the scan result and makes sure it is all in the right format and then adds to database and then commits to finalize change.
    return saved_db_items
