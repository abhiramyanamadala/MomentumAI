from pydantic import BaseModel
from datetime import datetime, date
from typing import List, Optional

class HabitCreate(BaseModel):
    name: str
    is_lifetime: bool = True
    weekdays: List[int] = []  # [0, 1, 2, 3, 4, 5, 6] representing scheduled days

class HabitFrequencyResponse(BaseModel):
    weekday: int

    class Config:
        from_attributes = True

class HabitResponse(BaseModel):
    id: str
    user_id: str
    name: str
    is_lifetime: bool
    created_at: datetime
    frequencies: List[int] = []

    class Config:
        from_attributes = True

class HabitCompletionResponse(BaseModel):
    id: str
    habit_id: str
    completed_date: date
    completed_at: datetime

    class Config:
        from_attributes = True

class HabitTodayResponse(BaseModel):
    id: str
    name: str
    is_lifetime: bool
    is_completed: bool
    completed_date: Optional[date] = None
    type: str = "lifetime"  # to distinguish in frontend dashboard
