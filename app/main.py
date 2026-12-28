import time

from fastapi import FastAPI, Request
from sqlalchemy import text
from app.api.v1.router import v1_router
from app.core.database import Base, engine
from app.core.config import settings
from app.core.i18n import reset_language, set_language, t
from app.core.logger import setup_logging, get_logger

# Configure logging before anything else so every module's logger is ready
setup_logging()
logger = get_logger(__name__)

# Automatically create all SQL tables if they do not exist on app startup
Base.metadata.create_all(bind=engine)


def _run_schema_migrations() -> None:
    """Idempotently add new columns introduced after initial DB creation."""
    with engine.begin() as conn:
        cols = {row[1] for row in conn.execute(text("PRAGMA table_info(fridge_items)")).fetchall()}
        if "expiration_is_estimated" not in cols:
            conn.execute(
                text("ALTER TABLE fridge_items ADD COLUMN expiration_is_estimated BOOLEAN NOT NULL DEFAULT 0")
            )
            logger.info("Migrated fridge_items: added expiration_is_estimated column")
        if "icon_key" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN icon_key VARCHAR"))
            logger.info("Migrated fridge_items: added icon_key column")
        if "storage_location" not in cols:
            conn.execute(
                text(
                    "ALTER TABLE fridge_items ADD COLUMN storage_location VARCHAR NOT NULL DEFAULT 'fridge'"
                )
            )
            logger.info("Migrated fridge_items: added storage_location column")
        if "added_date" not in cols:
            # Deliberately nullable: old rows should ask the user for the date
            # instead of assuming created_at is the bought/stored date.
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN added_date VARCHAR"))
            logger.info("Migrated fridge_items: added added_date column")
        if "is_opened" not in cols:
            conn.execute(
                text(
                    "ALTER TABLE fridge_items ADD COLUMN is_opened BOOLEAN NOT NULL DEFAULT 0"
                )
            )
            logger.info("Migrated fridge_items: added is_opened column")
        if "foodkeeper_id" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN foodkeeper_id INTEGER"))
            logger.info("Migrated fridge_items: added foodkeeper_id column")
        if "foodkeeper_name" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN foodkeeper_name VARCHAR"))
            logger.info("Migrated fridge_items: added foodkeeper_name column")
        if "foodkeeper_match_method" not in cols:
            conn.execute(
                text("ALTER TABLE fridge_items ADD COLUMN foodkeeper_match_method VARCHAR")
            )
            logger.info("Migrated fridge_items: added foodkeeper_match_method column")
        if "storage_note" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN storage_note VARCHAR"))
            logger.info("Migrated fridge_items: added storage_note column")
        if "check_snoozed_date" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN check_snoozed_date VARCHAR"))
            logger.info("Migrated fridge_items: added check_snoozed_date column")
        if "package_size_quantity" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN package_size_quantity FLOAT"))
            logger.info("Migrated fridge_items: added package_size_quantity column")
        if "package_size_unit" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN package_size_unit VARCHAR"))
            logger.info("Migrated fridge_items: added package_size_unit column")
        if "name_en" not in cols:
            conn.execute(text("ALTER TABLE fridge_items ADD COLUMN name_en VARCHAR"))
            logger.info("Migrated fridge_items: added name_en column")

        recipe_cols = {row[1] for row in conn.execute(text("PRAGMA table_info(recipe_table)")).fetchall()}
        if "is_saved" not in recipe_cols:
            conn.execute(
                text("ALTER TABLE recipe_table ADD COLUMN is_saved BOOLEAN NOT NULL DEFAULT 0")
            )
            logger.info("Migrated recipe_table: added is_saved column")
        if "image_credit_url" not in recipe_cols:
            conn.execute(
                text("ALTER TABLE recipe_table ADD COLUMN image_credit_url VARCHAR")
            )
            logger.info("Migrated recipe_table: added image_credit_url column")


_run_schema_migrations()

app = FastAPI(title=settings.PROJECT_NAME, version=settings.VERSION)


@app.middleware("http")
async def log_requests(request: Request, call_next):
    """Log one line per request and provide the request language context."""
    language_header = request.headers.get("x-language") or request.headers.get("accept-language")
    token = set_language(language_header)
    start = time.perf_counter()
    try:
        response = await call_next(request)
    except Exception:
        # Unhandled error: record the traceback, then let FastAPI return a 500
        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        raise
    finally:
        reset_language(token)
    elapsed_ms = (time.perf_counter() - start) * 1000
    logger.info("%s %s -> %d (%.0f ms)", request.method, request.url.path, response.status_code, elapsed_ms)
    return response


# Include v1 API routers
app.include_router(v1_router)


@app.on_event("startup")
def _backfill_recipe_photos_on_startup() -> None:
    """Fetch a free Pixabay photo for existing recipes that have no photo."""
    try:
        from app.api.v1.recipe import backfill_missing_recipe_photos

        backfill_missing_recipe_photos()
    except Exception:
        logger.exception("Recipe photo backfill failed")


@app.get("/")
def root():
    return {"messages": t("Welcome to Fridge-Vision API")}
