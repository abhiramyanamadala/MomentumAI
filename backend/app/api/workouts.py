from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import date, datetime, timedelta
from typing import List, Optional
from app.database.session import get_db
from app.models.user import User
from app.models.workout import WorkoutProfile, WorkoutPlan, WorkoutDay, WorkoutExercise, ExerciseCompletion
from app.schemas.workouts import (
    WorkoutProfileCreate, WorkoutProfileResponse, WorkoutPlanResponse,
    ApprovePlanRequest, ExerciseCompleteRequest
)
from app.auth.security import get_current_user
from app.services.workout_service import create_next_weekly_plan

router = APIRouter(prefix="/workouts", tags=["Workouts"])

@router.get("/profile", response_model=WorkoutProfileResponse)
def get_workout_profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(WorkoutProfile).filter(WorkoutProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Workout profile not found. Please create one.")
    return profile

@router.post("/profile", response_model=WorkoutProfileResponse)
def save_workout_profile(profile_in: WorkoutProfileCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(WorkoutProfile).filter(WorkoutProfile.user_id == current_user.id).first()
    if not profile:
        profile = WorkoutProfile(user_id=current_user.id)
        db.add(profile)
    
    profile.age = profile_in.age
    profile.weight = profile_in.weight
    profile.height = profile_in.height
    profile.gender = profile_in.gender
    profile.fitness_goal = profile_in.fitness_goal
    profile.equipment = profile_in.equipment
    profile.rest_days = profile_in.rest_days
    profile.current_ability = profile_in.current_ability
    profile.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(profile)
    
    # Generate the initial plan automatically if they don't have one
    current_week_start = date.today() - timedelta(days=date.today().weekday())
    existing_plan = db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == current_user.id,
        WorkoutPlan.week_start_date == current_week_start
    ).first()
    
    if not existing_plan:
        create_next_weekly_plan(db, current_user.id, profile)
        
    return profile

@router.post("/generate", response_model=WorkoutPlanResponse)
def generate_plan(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    profile = db.query(WorkoutProfile).filter(WorkoutProfile.user_id == current_user.id).first()
    if not profile:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Create a fitness profile first.")
    
    plan = create_next_weekly_plan(db, current_user.id, profile)
    return format_plan_response(plan, db)

@router.get("/plan/current", response_model=WorkoutPlanResponse)
def get_current_plan(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Find plan for current week
    today = date.today()
    current_week_start = today - timedelta(days=today.weekday())
    
    plan = db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == current_user.id,
        WorkoutPlan.week_start_date == current_week_start
    ).first()
    
    if not plan:
        # Check if user has a profile. If yes, generate plan
        profile = db.query(WorkoutProfile).filter(WorkoutProfile.user_id == current_user.id).first()
        if profile:
            plan = create_next_weekly_plan(db, current_user.id, profile)
        else:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No active workout plan found. Please set up profile.")
            
    return format_plan_response(plan, db)

@router.post("/plan/approve", response_model=WorkoutPlanResponse)
def approve_plan(approval_data: ApprovePlanRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Get current week start
    today = date.today()
    current_week_start = today - timedelta(days=today.weekday())
    
    plan = db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == current_user.id,
        WorkoutPlan.week_start_date == current_week_start,
        WorkoutPlan.is_approved == False
    ).first()
    
    if not plan:
        # Check if already approved plan exists
        approved_plan = db.query(WorkoutPlan).filter(
            WorkoutPlan.user_id == current_user.id,
            WorkoutPlan.week_start_date == current_week_start,
            WorkoutPlan.is_approved == True
        ).first()
        if approved_plan:
            return format_plan_response(approved_plan, db)
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No unapproved plan found for this week.")

    # Rebuild plan days and exercises from user edits
    # Delete old days (cascades to exercises)
    db.query(WorkoutDay).filter(WorkoutDay.plan_id == plan.id).delete()
    db.commit()

    for day_edit in approval_data.days:
        # Create day
        day = WorkoutDay(
            plan_id=plan.id,
            weekday=day_edit.weekday,
            is_completed=False
        )
        db.add(day)
        db.commit()
        db.refresh(day)
        
        # If it is a rest day, it won't have exercises
        if not day_edit.is_rest:
            for idx, ex_edit in enumerate(day_edit.exercises):
                ex = WorkoutExercise(
                    day_id=day.id,
                    name=ex_edit.name,
                    target_reps=ex_edit.target_reps,
                    target_sets=ex_edit.target_sets,
                    target_duration=ex_edit.target_duration,
                    order_index=idx
                )
                db.add(ex)
                
    plan.is_approved = True
    db.commit()
    db.refresh(plan)
    return format_plan_response(plan, db)

@router.post("/exercises/{exercise_id}/complete")
def complete_exercise(exercise_id: str, comp_in: ExerciseCompleteRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    exercise = db.query(WorkoutExercise).join(WorkoutDay).join(WorkoutPlan).filter(
        WorkoutExercise.id == exercise_id,
        WorkoutPlan.user_id == current_user.id
    ).first()
    
    if not exercise:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Exercise not found.")

    # Check if there is an existing completion
    completion = db.query(ExerciseCompletion).filter(ExerciseCompletion.exercise_id == exercise.id).first()
    if not completion:
        completion = ExerciseCompletion(exercise_id=exercise.id)
        db.add(completion)

    completion.actual_reps = comp_in.actual_reps or exercise.target_reps
    completion.actual_sets = comp_in.actual_sets or exercise.target_sets
    completion.actual_duration = comp_in.actual_duration or exercise.target_duration
    completion.is_completed = comp_in.is_completed
    completion.completed_at = datetime.utcnow()
    
    db.commit()
    
    # Check if all exercises on this day are completed
    day = exercise.day
    all_completed = True
    for ex in day.exercises:
        comp = db.query(ExerciseCompletion).filter(
            ExerciseCompletion.exercise_id == ex.id,
            ExerciseCompletion.is_completed == True
        ).first()
        if not comp:
            all_completed = False
            break
            
    day.is_completed = all_completed
    db.commit()
    
    return {
        "exercise_id": exercise_id,
        "is_completed": completion.is_completed,
        "day_completed": day.is_completed
    }

def format_plan_response(plan: WorkoutPlan, db: Session) -> WorkoutPlanResponse:
    days_response = []
    # Sort days standard week order Mon-Sun
    order = {"Monday":0,"Tuesday":1,"Wednesday":2,"Thursday":3,"Friday":4,"Saturday":5,"Sunday":6}
    sorted_days = sorted(plan.days, key=lambda d: order.get(d.weekday, 7))
    
    for day in sorted_days:
        ex_list = []
        # Check if day has exercises to decide if rest day
        is_rest = len(day.exercises) == 0
        
        # Sort exercises by order_index
        sorted_ex = sorted(day.exercises, key=lambda e: e.order_index)
        for ex in sorted_ex:
            completion = db.query(ExerciseCompletion).filter(
                ExerciseCompletion.exercise_id == ex.id
            ).first()
            is_completed = completion.is_completed if completion else False
            ex_list.append({
                "id": ex.id,
                "day_id": ex.day_id,
                "name": ex.name,
                "target_reps": ex.target_reps,
                "target_sets": ex.target_sets,
                "target_duration": ex.target_duration,
                "order_index": ex.order_index,
                "is_completed": is_completed
            })
            
        days_response.append({
            "id": day.id,
            "plan_id": day.plan_id,
            "weekday": day.weekday,
            "is_completed": day.is_completed,
            "is_rest": is_rest,
            "exercises": ex_list
        })
        
    return WorkoutPlanResponse(
        id=plan.id,
        user_id=plan.user_id,
        week_start_date=plan.week_start_date,
        is_approved=plan.is_approved,
        created_at=plan.created_at,
        days=days_response
    )
