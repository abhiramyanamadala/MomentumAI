import uuid
from datetime import datetime
from sqlalchemy import Column, String, ForeignKey, Boolean, DateTime, Integer, Float, Date, Text
from sqlalchemy.orm import relationship
from app.models.database import Base

class WorkoutProfile(Base):
    __tablename__ = "workout_profiles"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True)
    age = Column(Integer, nullable=False)
    weight = Column(Float, nullable=False)  # in kg
    height = Column(Float, nullable=False)  # in cm
    gender = Column(String(50), nullable=False)
    fitness_goal = Column(String(100), nullable=False)  # Fat Loss, Muscle Gain, Recomp, General
    equipment = Column(String(50), nullable=False)  # None, Home, Gym
    rest_days = Column(String(100), nullable=True)  # Comma-separated, e.g. "Wednesday, Saturday"
    current_ability = Column(Text, nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="workout_profiles")

class WorkoutPlan(Base):
    __tablename__ = "workout_plans"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    week_start_date = Column(Date, nullable=False)
    is_approved = Column(Boolean, default=False)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="workout_plans")
    days = relationship("WorkoutDay", back_populates="plan", cascade="all, delete-orphan")

class WorkoutDay(Base):
    __tablename__ = "workout_days"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    plan_id = Column(String(36), ForeignKey("workout_plans.id", ondelete="CASCADE"), nullable=False)
    weekday = Column(String(20), nullable=False)  # e.g., "Monday"
    is_completed = Column(Boolean, default=False)

    # Relationships
    plan = relationship("WorkoutPlan", back_populates="days")
    exercises = relationship("WorkoutExercise", back_populates="day", cascade="all, delete-orphan")

class WorkoutExercise(Base):
    __tablename__ = "workout_exercises"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    day_id = Column(String(36), ForeignKey("workout_days.id", ondelete="CASCADE"), nullable=False)
    name = Column(String(100), nullable=False)
    target_reps = Column(Integer, nullable=True)
    target_sets = Column(Integer, nullable=True)
    target_duration = Column(Integer, nullable=True)  # in seconds
    order_index = Column(Integer, default=0)

    # Relationships
    day = relationship("WorkoutDay", back_populates="exercises")
    completions = relationship("ExerciseCompletion", back_populates="exercise", cascade="all, delete-orphan")

class ExerciseCompletion(Base):
    __tablename__ = "exercise_completions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    exercise_id = Column(String(36), ForeignKey("workout_exercises.id", ondelete="CASCADE"), nullable=False)
    actual_reps = Column(Integer, nullable=True)
    actual_sets = Column(Integer, nullable=True)
    actual_duration = Column(Integer, nullable=True)  # in seconds
    is_completed = Column(Boolean, default=False)
    completed_at = Column(DateTime, default=datetime.utcnow)

    # Relationships
    exercise = relationship("WorkoutExercise", back_populates="completions")
