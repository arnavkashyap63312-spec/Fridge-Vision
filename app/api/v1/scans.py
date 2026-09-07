from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from app.core.database import get_db
from app.models.fridge import FridgeItemModel
from app.schemas.fridge import ScanType, VisionScanResult, FridgeItemResponse
from app.services.ai_vision import AIVisionService

router = APIRouter()
ai_service = AIVisionService()


@router.post("/scans", response_model=List[FridgeItemResponse], status_code=status.HTTP_201_CREATED)
async def upload_and_process_scan(
    scan_type: ScanType = Form(..., description="Select scan mode: 'fridge_photo' or 'receipt'"),
    file: UploadFile = File(..., description="Image file (JPG/PNG/WEBP)"),
    db: Session = Depends(get_db)
):
    # TODO 5:
    if file.content_type not in ["image/jpeg", "image/png", "image/webp"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid file type. Only JPEG, PNG, and WEBP images are allowed."
        )
    # This checks if file content is jpeg, png, or webp and if it isn't it raises an HTTP exception of 400 saying bad request and sends back bad file type message.

    image_bytes = await file.read()

    try:
        # TODO 6:
        scan_result: VisionScanResult = ai_service.process_scan(
            image_bytes=image_bytes,
            mime_type=file.content_type,
            scan_type=scan_type
        )
    #Tells our AI to look at the photo and find the different food. 
    #Then redefines everything and saves teh final list into scan result.
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"GitHub Models Vision processing failed: {str(e)}"
        )

    # TODO 7:
    
    saved_db_items = []
    for item in scan_result.detected_items:
        db_item = FridgeItemModel(
            item_name=item.item_name,
            category=item.category,
            quantity=item.quantity,
            unit=item.unit,
            expiration_date=item.expiration_date
        )
        db.add(db_item)
        saved_db_items.append(db_item)
            
        db.commit()

    #Loops through all the items in the scan result and makes sure it is all in the right format and then adds to database and then commits to finalize change.
    return saved_db_items