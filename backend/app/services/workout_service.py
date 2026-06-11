from sqlalchemy.orm import Session
from datetime import date, timedelta
from app.models.workout import WorkoutProfile, WorkoutPlan, WorkoutDay, WorkoutExercise, ExerciseCompletion
from app.services.ai_service import generate_workout_plan

def evaluate_adherence_and_get_rate(db: Session, user_id: str) -> float:
    """
    Evaluates the user's completion rate of the most recent approved plan.
    Returns a float between 0.0 and 1.0.
    """
    last_plan = db.query(WorkoutPlan)\
        .filter(WorkoutPlan.user_id == user_id, WorkoutPlan.is_approved == True)\
        .order_by(WorkoutPlan.week_start_date.desc())\
        .first()
        
    if not last_plan:
        return 1.0 # Default to high adherence for new users to start with standard progression

    total_exercises = 0
    completed_exercises = 0

    for day in last_plan.days:
        for exercise in day.exercises:
            total_exercises += 1
            # Check if this exercise was completed
            completion = db.query(ExerciseCompletion).filter(
                ExerciseCompletion.exercise_id == exercise.id,
                ExerciseCompletion.is_completed == True
            ).first()
            if completion:
                completed_exercises += 1

    if total_exercises == 0:
        return 1.0
        
    return completed_exercises / total_exercises

def create_next_weekly_plan(db: Session, user_id: str, profile: WorkoutProfile) -> WorkoutPlan:
    """
    Evaluates historical data, applies progressive overload, and generates next week's plan (saved as unapproved).
    """
    # Calculate previous completion rate
    adherence = evaluate_adherence_and_get_rate(db, user_id)
    
    # Generate weekly days using AI or mock fallback
    profile_dict = {
        "age": profile.age,
        "weight": profile.weight,
        "height": profile.height,
        "gender": profile.gender,
        "fitness_goal": profile.fitness_goal,
        "equipment": profile.equipment,
        "rest_days": profile.rest_days,
        "current_ability": profile.current_ability
    }
    
    plan_days = generate_workout_plan(profile_dict, previous_completion_rate=adherence)
    
    # Calculate next Monday as the week start date
    today = date.today()
    next_monday = today + timedelta(days=(0 - today.weekday() + 7) % 7)
    # If today is Monday and we don't have a plan for today yet, we can use today
    existing_plan_this_week = db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == user_id,
        WorkoutPlan.week_start_date == today - timedelta(days=today.weekday())
    ).first()
    
    week_start = next_monday
    if not existing_plan_this_week:
        week_start = today - timedelta(days=today.weekday())
        
    # Remove any existing unapproved plan for the targeted week to avoid duplicates
    db.query(WorkoutPlan).filter(
        WorkoutPlan.user_id == user_id,
        WorkoutPlan.week_start_date == week_start,
        WorkoutPlan.is_approved == False
    ).delete()
    
    new_plan = WorkoutPlan(
        user_id=user_id,
        week_start_date=week_start,
        is_approved=False
    )
    db.add(new_plan)
    db.commit()
    db.refresh(new_plan)
    
    for day_data in plan_days:
        workout_day = WorkoutDay(
            plan_id=new_plan.id,
            weekday=day_data["weekday"],
            is_completed=False
        )
        db.add(workout_day)
        db.commit()
        db.refresh(workout_day)
        
        # Add exercises
        for idx, ex_data in enumerate(day_data.get("exercises", [])):
            exercise = WorkoutExercise(
                day_id=workout_day.id,
                name=ex_data["name"],
                target_reps=ex_data.get("target_reps"),
                target_sets=ex_data.get("target_sets"),
                target_duration=ex_data.get("target_duration"),
                order_index=idx
            )
            db.add(exercise)
            
    db.commit()
    db.refresh(new_plan)
    return new_plan
