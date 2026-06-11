from pydantic import BaseModel
from datetime import datetime, date
from typing import List, Optional

class MomentumScoreResponse(BaseModel):
    date: date
    momentum_score: float
    completed_tasks_count: int
    total_tasks_count: int

    class Config:
        from_attributes = True

class AnalyticsDashboardResponse(BaseModel):
    daily_score: float
    weekly_score: float
    monthly_score: float
    daily_history: List[MomentumScoreResponse] = []

class LifetimeMetricsResponse(BaseModel):
    total_workouts_completed: int
    total_research_papers_read: float
    total_leetcode_solved: float
    total_protein_consumed: float

class GoalProgressSnapshot(BaseModel):
    id: str
    name: str
    current: float
    target: float
    unit: str
    is_completed: bool

class WorkoutGrowthPoint(BaseModel):
    week_label: str  # e.g., "Week 1", "Week 2"
    reps: int
    sets: int
    duration: int

class WorkoutGrowthResponse(BaseModel):
    exercise_name: str
    history: List[WorkoutGrowthPoint] = []

class NotificationResponse(BaseModel):
    id: str
    title: str
    message: str
    is_read: bool
    created_at: datetime

    class Config:
        from_attributes = True
