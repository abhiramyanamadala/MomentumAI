from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, date, timedelta
from typing import List
from app.database.session import get_db
from app.models.user import User
from app.models.nutrition import NutritionLog, ProteinTarget
from app.schemas.nutrition import FoodLogParseRequest, FoodLogParseResponse, NutritionLogCreate, NutritionLogResponse, TargetCalculateRequest, ProteinTargetResponse, WeeklyProteinSummary
from app.auth.security import get_current_user
from app.services.ai_service import parse_food_log, calculate_protein_target

router = APIRouter(prefix="/nutrition", tags=["Nutrition"])

@router.get("/target", response_model=ProteinTargetResponse)
def get_protein_target(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    target = db.query(ProteinTarget).filter(ProteinTarget.user_id == current_user.id).first()
    if not target:
        # Create a default target
        target = ProteinTarget(
            user_id=current_user.id,
            target_protein_g=150.0,
            target_calories=2000.0
        )
        db.add(target)
        db.commit()
        db.refresh(target)
    return target

@router.post("/calculate-target", response_model=ProteinTargetResponse)
def compute_protein_target(request: TargetCalculateRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    protein, calories = calculate_protein_target(
        weight=request.weight,
        fitness_goal=request.fitness_goal,
        activity_level=request.activity_level
    )
    
    target = db.query(ProteinTarget).filter(ProteinTarget.user_id == current_user.id).first()
    if not target:
        target = ProteinTarget(user_id=current_user.id)
        db.add(target)
    
    target.target_protein_g = protein
    target.target_calories = calories
    target.updated_at = datetime.utcnow()
    
    db.commit()
    db.refresh(target)
    return target

@router.post("/parse", response_model=FoodLogParseResponse)
def parse_diet_log(request: FoodLogParseRequest, current_user: User = Depends(get_current_user)):
    protein, calories, source = parse_food_log(request.log_text)
    return FoodLogParseResponse(
        log_text=request.log_text,
        estimated_protein=protein,
        estimated_calories=calories,
        source=source,
    )

@router.post("/log", response_model=NutritionLogResponse, status_code=status.HTTP_201_CREATED)
def create_nutrition_log(log_in: NutritionLogCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    logged_date = log_in.logged_date or date.today()
    log_entry = NutritionLog(
        user_id=current_user.id,
        log_text=log_in.log_text,
        estimated_protein=log_in.estimated_protein,
        estimated_calories=log_in.estimated_calories,
        logged_date=logged_date
    )
    db.add(log_entry)
    db.commit()
    db.refresh(log_entry)
    return log_entry

@router.get("/summary")
def get_nutrition_summary(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today_date = date.today()
    
    # Get today's total intake
    totals = db.query(
        func.sum(NutritionLog.estimated_protein).label("total_protein"),
        func.sum(NutritionLog.estimated_calories).label("total_calories")
    ).filter(
        NutritionLog.user_id == current_user.id,
        NutritionLog.logged_date == today_date
    ).first()

    actual_protein = float(totals.total_protein or 0.0)
    actual_calories = float(totals.total_calories or 0.0)

    # Get target
    target = db.query(ProteinTarget).filter(ProteinTarget.user_id == current_user.id).first()
    target_protein = target.target_protein_g if target else 150.0
    target_calories = target.target_calories if target else 2000.0

    # Get today's logs
    logs = db.query(NutritionLog).filter(
        NutritionLog.user_id == current_user.id,
        NutritionLog.logged_date == today_date
    ).order_by(NutritionLog.created_at.desc()).all()

    return {
        "logged_date": today_date,
        "actual_protein": actual_protein,
        "target_protein": target_protein,
        "actual_calories": actual_calories,
        "target_calories": target_calories,
        "logs": logs
    }

@router.get("/weekly", response_model=List[WeeklyProteinSummary])
def get_weekly_nutrition(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    today_date = date.today()
    
    # Find start of the current week (Monday)
    start_of_week = today_date - timedelta(days=today_date.weekday())
    
    target = db.query(ProteinTarget).filter(ProteinTarget.user_id == current_user.id).first()
    target_protein = target.target_protein_g if target else 150.0
    target_calories = target.target_calories if target else 2000.0

    weekly_data = []
    
    # Generate list for Mon-Sun
    for i in range(7):
        day_date = start_of_week + timedelta(days=i)
        
        # Query total for this day
        day_totals = db.query(
            func.sum(NutritionLog.estimated_protein).label("total_protein"),
            func.sum(NutritionLog.estimated_calories).label("total_calories")
        ).filter(
            NutritionLog.user_id == current_user.id,
            NutritionLog.logged_date == day_date
        ).first()

        weekly_data.append(
            WeeklyProteinSummary(
                date=day_date,
                actual_protein=float(day_totals.total_protein or 0.0),
                target_protein=target_protein,
                actual_calories=float(day_totals.total_calories or 0.0),
                target_calories=target_calories
            )
        )
    return weekly_data
