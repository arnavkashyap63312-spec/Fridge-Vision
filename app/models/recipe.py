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
    item_name = Column(String, nullable=False)
    category = Column(String, nullable=False)
    quantity = Column(Float, nullable=False)
    unit = Column(String, nullable=False)
    image_url = Column(String, nullable=True)
    expiration_date = Column(String, nullable=True)

    # Soft delete flag
    is_consumed = Column(Boolean, default=False)

    # Timestamps
    created_at = Column(String, default=lambda: datetime.now().isoformat())
    updated_at = Column(String, default=lambda: datetime.now().isoformat())