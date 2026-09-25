"""
Application logging setup (Python standard library, no extra dependencies).

How to use in any module:

    from app.core.logger import get_logger
    logger = get_logger(__name__)          # name shows up in every line, e.g. app.api.v1.fridge

    logger.debug("Raw payload: %s", data)  # noisy detail, only shown when LOG_LEVEL=DEBUG
    logger.info("Added item %s", name)     # normal operations
    logger.warning("Item %s not found", item_id)   # something odd but handled
    logger.error("Vision failed", exc_info=True)   # inside an `except`: includes the traceback

Rules of thumb:
- Pass values as arguments (`%s`) instead of f-strings; formatting is skipped when the level is off.
- Set the level with the LOG_LEVEL env var (DEBUG, INFO, WARNING, ERROR). Default is INFO.
"""

import logging

from app.core.config import settings

FORMAT = "%(asctime)s %(levelname)-8s %(name)s: %(message)s"


def setup_logging() -> None:
    """Configure the root logger once at startup. Called from app/main.py."""
    logging.basicConfig(
        level=logging.WARNING, format=FORMAT, datefmt="%Y-%m-%d %H:%M:%S"
    )
    logging.getLogger("app").setLevel(settings.LOG_LEVEL.upper())
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    """Return a logger for the given module name. Use `get_logger(__name__)`."""
    return logging.getLogger(name)
