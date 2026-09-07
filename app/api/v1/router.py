from fastapi import APIRouter
from app.api.v1 import fridge, scans

v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(fridge.router, tags=["Fridge Items"])
v1_router.include_router(scans.router, tags=["AI Scans"])