from fastapi import APIRouter
from app.api.v1 import fridge, scans, recipe, consume

v1_router = APIRouter(prefix="/api/v1")
v1_router.include_router(fridge.router, tags=["Fridge Items"])
v1_router.include_router(scans.router, tags=["AI Scans"])
v1_router.include_router(recipe.router, tags=["Recipes"])
v1_router.include_router(consume.router, tags=["Consume"])