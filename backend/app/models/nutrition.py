import uuid
from datetime import datetime
from sqlalchemy import Column, String, ForeignKey, DateTime, Float, Text, Date
from sqlalchemy.orm import relationship
from app.models.database import Base

class NutritionLog(Base):
    __tablename__ = "nutrition_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    log_text = Column(Text, nullable=False)
    estimated_protein = Column(Float, nullable=False)
    estimated_calories = Column(Float, nullable=False)
    logged_date = Column(Date, nullable=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="nutrition_logs")

class ProteinTarget(Base):
    __tablename__ = "protein_targets"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    target_protein_g = Column(Float, nullable=False, default=150.0)
    target_calories = Column(Float, nullable=False, default=2000.0)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="protein_targets")
