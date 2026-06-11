from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List

class GoalCreate(BaseModel):
    name: str
    target_quantity: float = Field(..., gt=0)
    unit: str

class GoalProgressCreate(BaseModel):
    increment: float = Field(..., gt=0)
    notes: Optional[str] = None

class GoalProgressResponse(BaseModel):
    id: str
    goal_id: str
    increment: float
    timestamp: datetime
    notes: Optional[str] = None

    class Config:
        from_attributes = True

class GoalResponse(BaseModel):
    id: str
    user_id: str
    name: str
    target_quantity: float
    unit: str
    is_completed: bool
    created_at: datetime
    current_quantity: float
    progress_logs: List[GoalProgressResponse] = []

    class Config:
        from_attributes = True

class GoalResolveRequest(BaseModel):
    action: str  # 'continue', 'lifetime', 'archive'
    continue_by: Optional[float] = None  # if action is 'continue', e.g. increase target by 10
