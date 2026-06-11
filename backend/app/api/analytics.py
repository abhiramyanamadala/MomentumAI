from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date, timedelta, datetime
from typing import List
from app.database.session import get_db
from app.models.user import User
from app.models.habit import Habit, HabitFrequency, HabitCompletion
from app.models.workout import WorkoutPlan, WorkoutDay, WorkoutExercise, ExerciseCompletion
from app.models.nutrition import NutritionLog, ProteinTarget
from app.models.goal import QuantityGoal, GoalProgressLog
from app.models.analytics import AnalyticsSnapshot, AchievementMilestone, Notification
from app.schemas.analytics import (
    AnalyticsDashboardResponse, MomentumScoreResponse, LifetimeMetricsResponse,
    GoalProgressSnapshot, WorkoutGrowthResponse, WorkoutGrowthPoint, NotificationResponse
)
from app.auth.security import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics"])

def calculate_daily_momentum(db: Session, user_id: str, day_date: date) -> dict:
    """
    Calculates completion rate for a given date.
    Tasks:
    1. Habits scheduled for that day
    2. Protein target (if intake >= target)
    3. Workout (if not a rest day, must complete all exercises. If rest day, counts as complete: "Recovery is part of progress")
    """
    weekday = day_date.weekday()

    # 1. Habits
    scheduled_habits = db.query(Habit)\
        .join(HabitFrequency)\
        .filter(Habit.user_id == user_id, HabitFrequency.weekday == weekday)\
        .all()
    
    habit_tasks_count = len(scheduled_habits)
    completed_habits_count = 0
    for h in scheduled_habits:
        comp = db.query(HabitCompletion).filter(
            HabitCompletion.habit_id == h.id,
            HabitCompletion.completed_date == day_date
        ).first()
        if comp:
            completed_habits_count += 1

    # 2. Workout
    # Find plan covering this day
    week_start = day_date - timedelta(days=weekday)
    plan = db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == user_id,
        WorkoutPlan.week_start_date == week_start,
        WorkoutPlan.is_approved == True
    ).first()

    workout_task_count = 0
    completed_workout_count = 0
    workout_msg = "No workout planned"

    if plan:
        # Get day name
        day_names = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        day_name = day_names[weekday]
        wday = db.query(WorkoutDay).filter(WorkoutDay.plan_id == plan.id, WorkoutDay.weekday == day_name).first()
        
        if wday:
            if len(wday.exercises) == 0:
                # Rest Day! Counts as completed task ("Recovery is part of progress")
                workout_task_count = 1
                completed_workout_count = 1
                workout_msg = "Rest day completed"
            else:
                workout_task_count = 1
                if wday.is_completed:
                    completed_workout_count = 1
                    workout_msg = "Workout completed"
                else:
                    workout_msg = "Workout pending"

    # 3. Protein target
    protein_task_count = 1
    completed_protein_count = 0
    
    # Get total protein consumed on this day
    protein_consumed = db.query(func.sum(NutritionLog.estimated_protein)).filter(
        NutritionLog.user_id == user_id,
        NutritionLog.logged_date == day_date
    ).scalar() or 0.0

    target = db.query(ProteinTarget).filter(ProteinTarget.user_id == user_id).first()
    target_protein = target.target_protein_g if target else 150.0

    if protein_consumed >= target_protein:
        completed_protein_count = 1

    total_tasks = habit_tasks_count + workout_task_count + protein_task_count
    completed_tasks = completed_habits_count + completed_workout_count + completed_protein_count

    score = (completed_tasks / total_tasks * 100.0) if total_tasks > 0 else 100.0

    return {
        "date": day_date,
        "momentum_score": round(score, 1),
        "completed_tasks_count": completed_tasks,
        "total_tasks_count": total_tasks,
        "workout_message": workout_msg
    }

@router.get("/momentum", response_model=AnalyticsDashboardResponse)
def get_momentum_scores(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today_date = date.today()

    # Calculate past 7 days daily history
    daily_history = []
    weekly_total = 0.0
    for i in range(7):
        day_date = today_date - timedelta(days=6-i)
        day_metrics = calculate_daily_momentum(db, current_user.id, day_date)
        daily_history.append(
            MomentumScoreResponse(
                date=day_metrics["date"],
                momentum_score=day_metrics["momentum_score"],
                completed_tasks_count=day_metrics["completed_tasks_count"],
                total_tasks_count=day_metrics["total_tasks_count"]
            )
        )
        weekly_total += day_metrics["momentum_score"]
    
    # Calculate monthly average
    monthly_total = 0.0
    for i in range(30):
        day_date = today_date - timedelta(days=29-i)
        day_metrics = calculate_daily_momentum(db, current_user.id, day_date)
        monthly_total += day_metrics["momentum_score"]

    today_score = daily_history[-1].momentum_score
    weekly_avg = weekly_total / 7.0
    monthly_avg = monthly_total / 30.0

    return AnalyticsDashboardResponse(
        daily_score=round(today_score, 1),
        weekly_score=round(weekly_avg, 1),
        monthly_score=round(monthly_avg, 1),
        daily_history=daily_history
    )

@router.get("/lifetime", response_model=LifetimeMetricsResponse)
def get_lifetime_metrics(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # 1. Total Workouts Completed
    total_workouts = db.query(func.count(WorkoutDay.id)).join(WorkoutPlan).filter(
        WorkoutPlan.user_id == current_user.id,
        WorkoutDay.is_completed == True
    ).scalar() or 0

    # 2. Total Research Papers Read
    # Sum increments for goals containing 'research' or 'paper'
    total_papers = db.query(func.sum(GoalProgressLog.increment))\
        .join(QuantityGoal)\
        .filter(
            QuantityGoal.user_id == current_user.id,
            func.lower(QuantityGoal.name).like("%research%") | func.lower(QuantityGoal.name).like("%paper%") | func.lower(QuantityGoal.unit).like("%paper%")
        ).scalar() or 0.0

    # 3. Total Leetcode Solved
    # Sum increments for goals containing 'leetcode' or 'dsa'
    total_leetcode = db.query(func.sum(GoalProgressLog.increment))\
        .join(QuantityGoal)\
        .filter(
            QuantityGoal.user_id == current_user.id,
            func.lower(QuantityGoal.name).like("%leetcode%") | func.lower(QuantityGoal.name).like("%dsa%") | func.lower(QuantityGoal.unit).like("%problem%")
        ).scalar() or 0.0

    # 4. Total Protein Consumed
    total_protein = db.query(func.sum(NutritionLog.estimated_protein)).filter(
        NutritionLog.user_id == current_user.id
    ).scalar() or 0.0

    return LifetimeMetricsResponse(
        total_workouts_completed=total_workouts,
        total_research_papers_read=float(total_papers),
        total_leetcode_solved=float(total_leetcode),
        total_protein_consumed=float(total_protein)
    )

@router.get("/goals-progress", response_model=List[GoalProgressSnapshot])
def get_goals_progress(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goals = db.query(QuantityGoal).filter(QuantityGoal.user_id == current_user.id).all()
    results = []
    for g in goals:
        total_qty = db.query(func.sum(GoalProgressLog.increment)).filter(GoalProgressLog.goal_id == g.id).scalar() or 0.0
        results.append(
            GoalProgressSnapshot(
                id=g.id,
                name=g.name,
                current=float(total_qty),
                target=g.target_quantity,
                unit=g.unit,
                is_completed=g.is_completed
            )
        )
    return results

@router.get("/workout-growth", response_model=List[WorkoutGrowthResponse])
def get_workout_growth(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Track Pushups, Squats, Planks
    exercises_to_track = ["pushup", "squat", "plank"]
    
    # Get all approved plans
    plans = db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == current_user.id,
        WorkoutPlan.is_approved == True
    ).order_by(WorkoutPlan.week_start_date.asc()).all()

    results = []

    for ex_name in exercises_to_track:
        growth_points = []
        for idx, plan in enumerate(plans):
            week_label = f"Week {idx + 1}"
            
            # Find the highest target reps/sets/duration for this exercise this week
            best_ex = db.query(WorkoutExercise)\
                .join(WorkoutDay)\
                .filter(
                    WorkoutDay.plan_id == plan.id,
                    func.lower(WorkoutExercise.name).like(f"%{ex_name}%")
                ).first()

            if best_ex:
                # Check if completed
                comp = db.query(ExerciseCompletion).filter(
                    ExerciseCompletion.exercise_id == best_ex.id,
                    ExerciseCompletion.is_completed == True
                ).first()
                
                reps = comp.actual_reps if comp else best_ex.target_reps or 0
                sets = comp.actual_sets if comp else best_ex.target_sets or 0
                duration = comp.actual_duration if comp else best_ex.target_duration or 0

                growth_points.append(
                    WorkoutGrowthPoint(
                        week_label=week_label,
                        reps=reps or 0,
                        sets=sets or 0,
                        duration=duration or 0
                    )
                )
        results.append(
            WorkoutGrowthResponse(
                exercise_name=ex_name.capitalize(),
                history=growth_points
            )
        )
        
    return results

@router.get("/notifications", response_model=List[NotificationResponse])
def get_notifications(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Create a welcome notification if none exists
    count = db.query(Notification).filter(Notification.user_id == current_user.id).count()
    if count == 0:
        welcome = Notification(
            user_id=current_user.id,
            title="Welcome to Momentum AI!",
            message="We focus on positive consistency and growth. Rest days are recognized as valid progress days here. Remember, recovery is part of progress!",
            is_read=False
        )
        db.add(welcome)
        db.commit()
    
    return db.query(Notification).filter(Notification.user_id == current_user.id).order_by(Notification.created_at.desc()).all()

@router.post("/notifications/{notif_id}/read")
def mark_notification_read(notif_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notif = db.query(Notification).filter(Notification.id == notif_id, Notification.user_id == current_user.id).first()
    if not notif:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Notification not found.")
    notif.is_read = True
    db.commit()
    return {"status": "success"}
