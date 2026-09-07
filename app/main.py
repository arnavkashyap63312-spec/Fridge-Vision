from fastapi import FastAPI
from app.api.v1.router import v1_router
from app.core.database import Base, engine
from app.core.config import settings

# Automatically create all SQL tables if they do not exist on app startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION)

# Include v1 API routers
app.include_router(v1_router)

@app.get("/")
def root():
    return {"messages": "Welcome to Fridge-Vision API"}

