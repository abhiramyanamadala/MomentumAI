from pydantic import BaseModel, Field
from datetime import datetime, date
from typing import Optional, List

class WorkoutProfileCreate(BaseModel):
    age: int = Field(..., gt=0)
    weight: float = Field(..., gt=0)
    height: float = Field(..., gt=0)
    gender: str
    fitness_goal: str  # 'Fat Loss', 'Muscle Gain', 'Body Recomposition', 'General Fitness'
    equipment: str  # 'None', 'Home Equipment', 'Gym'
    rest_days: Optional[str] = ""  # Comma-separated, e.g. "Wednesday, Saturday"
    current_ability: Optional[str] = ""

class WorkoutProfileResponse(BaseModel):
    id: str
    user_id: str
    age: int
    weight: float
    height: float
    gender: str
    fitness_goal: str
    equipment: str
    rest_days: Optional[str] = ""
    current_ability: Optional[str] = ""
    updated_at: datetime

    class Config:
        from_attributes = True

class ExerciseCreate(BaseModel):
    name: str
    target_reps: Optional[int] = None
    target_sets: Optional[int] = None
    target_duration: Optional[int] = None  # in seconds

class ExerciseResponse(BaseModel):
    id: str
    day_id: str
    name: str
    target_reps: Optional[int] = None
    target_sets: Optional[int] = None
    target_duration: Optional[int] = None
    order_index: int
    is_completed: bool = False

    class Config:
        from_attributes = True

class ExerciseCompleteRequest(BaseModel):
    actual_reps: Optional[int] = None
    actual_sets: Optional[int] = None
    actual_duration: Optional[int] = None
    is_completed: bool = True

class WorkoutDayResponse(BaseModel):
    id: str
    plan_id: str
    weekday: str
    is_completed: bool
    is_rest: bool = False
    exercises: List[ExerciseResponse] = []

    class Config:
        from_attributes = True

class WorkoutPlanResponse(BaseModel):
    id: str
    user_id: str
    week_start_date: date
    is_approved: bool
    created_at: datetime
    days: List[WorkoutDayResponse] = []

    class Config:
        from_attributes = True

# Editing details structure before approval
class ExerciseEdit(BaseModel):
    id: Optional[str] = None  # if existing
    name: str
    target_reps: Optional[int] = None
    target_sets: Optional[int] = None
    target_duration: Optional[int] = None

class DayEdit(BaseModel):
    weekday: str
    is_rest: bool
    exercises: List[ExerciseEdit]

class ApprovePlanRequest(BaseModel):
    days: List[DayEdit]
