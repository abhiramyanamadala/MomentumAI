from pydantic import BaseModel, Field
from datetime import datetime, date
from typing import Optional, List, Literal

class FoodLogParseRequest(BaseModel):
    log_text: str

class FoodLogParseResponse(BaseModel):
    log_text: str
    estimated_protein: Optional[float]
    estimated_calories: Optional[float]
    source: Literal["ai", "offline", "unavailable"]

class NutritionLogCreate(BaseModel):
    log_text: str
    estimated_protein: float
    estimated_calories: float
    logged_date: Optional[date] = None

class NutritionLogResponse(BaseModel):
    id: str
    user_id: str
    log_text: str
    estimated_protein: float
    estimated_calories: float
    logged_date: date
    created_at: datetime

    class Config:
        from_attributes = True

class TargetCalculateRequest(BaseModel):
    weight: float = Field(..., gt=0, description="Weight in kg")
    fitness_goal: str  # 'Fat Loss', 'Muscle Gain', 'Body Recomposition', 'General Fitness'
    activity_level: str  # 'Sedentary', 'Lightly Active', 'Moderately Active', 'Very Active'

class ProteinTargetResponse(BaseModel):
    id: str
    user_id: str
    target_protein_g: float
    target_calories: float
    updated_at: datetime

    class Config:
        from_attributes = True

class WeeklyProteinSummary(BaseModel):
    date: date
    actual_protein: float
    target_protein: float
    actual_calories: float
    target_calories: float
