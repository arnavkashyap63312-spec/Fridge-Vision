import time

from fastapi import FastAPI, Request
from app.api.v1.router import v1_router
from app.core.database import Base, engine
from app.core.config import settings
from app.core.logger import setup_logging, get_logger

# Configure logging before anything else so every module's logger is ready
setup_logging()
logger = get_logger(__name__)

# Automatically create all SQL tables if they do not exist on app startup
Base.metadata.create_all(bind=engine)

app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log one line per request: method, path, status code and duration."""
    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        # Unhandled error: record the traceback, then let FastAPI return a 500
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        raise
    elapsed_ms = (time.perf_counter() - start) * 1000
    logger.info("%s %s -> %d (%.0f ms)", request.method, request.url.path, response.status_code, elapsed_ms)
    return response


# Include v1 API routers
app.include_router(v1_router)

@app.get("/")
def root():
    return {"messages": "Welcome to Fridge-Vision API"}
