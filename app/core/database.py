from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.core.config import settings

# connect_args is needed only for SQLite to allow multi-threaded requests
engine = create_engine(settings.DATABASE_URL, connect_args={"check_same_thread": False})

# Each request will open a new database session from this factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# All database model classes will inherit from this Base
Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
