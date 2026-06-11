import uuid
from datetime import datetime
from sqlalchemy import Column, String, ForeignKey, Boolean, DateTime, Float, Text
from sqlalchemy.orm import relationship
from app.models.database import Base

class QuantityGoal(Base):
    __tablename__ = "quantity_goals"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    target_quantity = Column(Float, nullable=False)
    unit = Column(String(50), nullable=False)
    is_completed = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="quantity_goals")
    progress_logs = relationship("GoalProgressLog", back_populates="goal", cascade="all, delete-orphan")
    completed_records = relationship("CompletedGoal", back_populates="goal", cascade="all, delete-orphan")

class GoalProgressLog(Base):
    __tablename__ = "goal_progress_logs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    goal_id = Column(String(36), ForeignKey("quantity_goals.id", ondelete="CASCADE"), nullable=False)
    increment = Column(Float, nullable=False)
    timestamp = Column(DateTime, default=datetime.utcnow)
    notes = Column(Text, nullable=True)

    # Relationships
    goal = relationship("QuantityGoal", back_populates="progress_logs")

class CompletedGoal(Base):
    __tablename__ = "completed_goals"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    goal_id = Column(String(36), ForeignKey("quantity_goals.id", ondelete="CASCADE"), nullable=False)
    completed_at = Column(DateTime, default=datetime.utcnow)
    resolution_action = Column(String(50), nullable=False)  # 'continued', 'lifetime', 'archived'

    # Relationships
    goal = relationship("QuantityGoal", back_populates="completed_records")
