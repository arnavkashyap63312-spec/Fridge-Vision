from sqlalchemy import Column, String, Float, Boolean
from datetime import datetime
import uuid
from app.core.database import Base


class RecipeModel(Base):
    __tablename__ = "recipe_table"

    # Primary key stored as string UUID
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # User ownership foreign key representation
    user_id = Column(String, default="user-123")

    # Item details
    title = Column(String, nullable=False)
    category = Column(String, nullable=False)
    ingredients = Column(List, nullable=False)
    quantity = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    image_url = Column(String, nullable=False)
    expiration_date = Column(String, nullable=False)
    optional_ingredients = Column(String, nullable=True)
    missing_ingredients = Column(String, nullable=True)
    user_request = Column(String, nullable=True)
    meal_type = Column(String, nullable=True)
    dietary_filters = Column(String, nullable=True)

    # Timestamps
    created_at = Column(String, default=lambda: datetime.now().isoformat())
    updated_at = Column(String, default=lambda: datetime.now().isoformat())