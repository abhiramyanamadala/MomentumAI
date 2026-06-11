import uuid
from datetime import datetime
from sqlalchemy import Column, String, ForeignKey, Boolean, DateTime, Integer, Date
from sqlalchemy.orm import relationship
from app.models.database import Base

class Habit(Base):
    __tablename__ = "habits"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(255), nullable=False)
    is_lifetime = Column(Boolean, default=True)  # True = Lifetime Habit, False = Custom
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="habits")
    frequencies = relationship("HabitFrequency", back_populates="habit", cascade="all, delete-orphan")
    completions = relationship("HabitCompletion", back_populates="habit", cascade="all, delete-orphan")

class HabitFrequency(Base):
    __tablename__ = "habit_frequency"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    habit_id = Column(String(36), ForeignKey("habits.id", ondelete="CASCADE"), nullable=False)
    weekday = Column(Integer, nullable=False)  # 0 = Monday, ..., 6 = Sunday

    # Relationships
    habit = relationship("Habit", back_populates="frequencies")

class HabitCompletion(Base):
    __tablename__ = "habit_completions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    habit_id = Column(String(36), ForeignKey("habits.id", ondelete="CASCADE"), nullable=False)
    completed_date = Column(Date, nullable=False)
    completed_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    habit = relationship("Habit", back_populates="completions")
