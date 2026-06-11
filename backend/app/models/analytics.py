import uuid
from datetime import datetime
from sqlalchemy import Column, String, ForeignKey, DateTime, Float, Integer, Date, Text, Boolean
from sqlalchemy.orm import relationship
from app.models.database import Base

class AnalyticsSnapshot(Base):
    __tablename__ = "analytics_snapshots"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    date = Column(Date, nullable=False)
    momentum_score = Column(Float, nullable=False)  # score: 0.0 to 100.0
    completed_tasks_count = Column(Integer, nullable=False)
    total_tasks_count = Column(Integer, nullable=False)

    # Relationships
    user = relationship("User", back_populates="analytics_snapshots")

class AchievementMilestone(Base):
    __tablename__ = "achievement_milestones"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    description = Column(Text, nullable=True)
    achieved_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="achievement_milestones")

class Notification(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    title = Column(String(255), nullable=False)
    message = Column(Text, nullable=False)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="notifications")
