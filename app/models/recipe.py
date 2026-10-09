from sqlalchemy import Column, String, Integer, JSON
from datetime import datetime
import uuid
from app.core.database import Base


class RecipeModel(Base):
    __tablename__ = "recipe_table"

    # Primary key stored as string UUID
    id = Column(String, primary_key=True, default=lambda: str(uuid.uuid4()))
    
    # User ownership foreign key representation
    user_id = Column(String, default="user-123")

    title = Column(String, nullable=False)
    meal_type = Column(String, nullable=True)
    category = Column(String, nullable=True)
    ingredients = Column(JSON, nullable=False)
    # ingredient name, ingredient quantity, ingredient unit, ingredient optional, ingredient missing
    steps = Column(JSON, nullable=False)
    prep_minutes = Column(Integer, nullable=True)
    image_url = Column(String, nullable=True)

    # Timestamps
    created_at = Column(String, default=lambda: datetime.now().isoformat())
    updated_at = Column(String, default=lambda: datetime.now().isoformat())