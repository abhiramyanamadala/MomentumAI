from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime
from typing import List
from app.database.session import get_db
from app.models.user import User
from app.models.goal import QuantityGoal, GoalProgressLog, CompletedGoal
from app.models.habit import Habit, HabitFrequency
from app.schemas.goals import GoalCreate, GoalResponse, GoalProgressCreate, GoalResolveRequest
from app.auth.security import get_current_user

router = APIRouter(prefix="/goals", tags=["Goals"])

@router.post("/", response_model=GoalResponse, status_code=status.HTTP_201_CREATED)
def create_goal(goal_in: GoalCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = QuantityGoal(
        user_id=current_user.id,
        name=goal_in.name,
        target_quantity=goal_in.target_quantity,
        unit=goal_in.unit,
        is_completed=False
    )
    db.add(goal)
    db.commit()
    db.refresh(goal)
    
    return GoalResponse(
        id=goal.id,
        user_id=goal.user_id,
        name=goal.name,
        target_quantity=goal.target_quantity,
        unit=goal.unit,
        is_completed=goal.is_completed,
        created_at=goal.created_at,
        current_quantity=0.0,
        progress_logs=[]
    )

@router.get("/", response_model=List[GoalResponse])
def get_goals(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goals = db.query(QuantityGoal).filter(QuantityGoal.user_id == current_user.id).all()
    results = []
    for g in goals:
        # Sum increments
        total_qty = db.query(func.sum(GoalProgressLog.increment)).filter(GoalProgressLog.goal_id == g.id).scalar() or 0.0
        results.append(
            GoalResponse(
                id=g.id,
                user_id=g.user_id,
                name=g.name,
                target_quantity=g.target_quantity,
                unit=g.unit,
                is_completed=g.is_completed,
                created_at=g.created_at,
                current_quantity=float(total_qty),
                progress_logs=[
                    {
                        "id": p.id,
                        "goal_id": p.goal_id,
                        "increment": p.increment,
                        "timestamp": p.timestamp,
                        "notes": p.notes
                    } for p in g.progress_logs
                ]
            )
        )
    return results

@router.post("/{goal_id}/increment", response_model=GoalResponse)
def increment_goal(goal_id: str, progress_in: GoalProgressCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(QuantityGoal).filter(QuantityGoal.id == goal_id, QuantityGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")
    
    if goal.is_completed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Goal is already completed. Please resolve it first.")

    # Create progress log
    log = GoalProgressLog(
        goal_id=goal.id,
        increment=progress_in.increment,
        notes=progress_in.notes
    )
    db.add(log)
    db.commit()
    db.refresh(goal)

    # Check if target met
    total_qty = db.query(func.sum(GoalProgressLog.increment)).filter(GoalProgressLog.goal_id == goal.id).scalar() or 0.0
    if total_qty >= goal.target_quantity:
        goal.is_completed = True
        db.commit()
        db.refresh(goal)
    
    return GoalResponse(
        id=goal.id,
        user_id=goal.user_id,
        name=goal.name,
        target_quantity=goal.target_quantity,
        unit=goal.unit,
        is_completed=goal.is_completed,
        created_at=goal.created_at,
        current_quantity=float(total_qty),
        progress_logs=[
            {
                "id": p.id,
                "goal_id": p.goal_id,
                "increment": p.increment,
                "timestamp": p.timestamp,
                "notes": p.notes
            } for p in goal.progress_logs
        ]
    )

@router.post("/{goal_id}/resolve", response_model=GoalResponse)
def resolve_goal(goal_id: str, request: GoalResolveRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    goal = db.query(QuantityGoal).filter(QuantityGoal.id == goal_id, QuantityGoal.user_id == current_user.id).first()
    if not goal:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Goal not found")
    
    if not goal.is_completed:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Goal is not completed yet.")

    action = request.action.lower()
    
    # Log the completion
    comp_record = CompletedGoal(
        goal_id=goal.id,
        resolution_action=action
    )
    db.add(comp_record)

    if action == "continue":
        if not request.continue_by or request.continue_by <= 0:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="continue_by amount must be greater than 0")
        goal.target_quantity += request.continue_by
        goal.is_completed = False
    elif action == "lifetime":
        # Convert to Lifetime Habit
        habit = Habit(
            user_id=current_user.id,
            name=goal.name,
            is_lifetime=True
        )
        db.add(habit)
        db.commit()
        db.refresh(habit)
        # Schedule every day by default
        for day in range(7):
            freq = HabitFrequency(habit_id=habit.id, weekday=day)
            db.add(freq)
        
        # Keep goal completed, don't delete it
    elif action == "archive":
        # Keep goal completed, user just archives it
        pass
    else:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Invalid action. Use 'continue', 'lifetime', or 'archive'")

    db.commit()
    db.refresh(goal)

    total_qty = db.query(func.sum(GoalProgressLog.increment)).filter(GoalProgressLog.goal_id == goal.id).scalar() or 0.0

    return GoalResponse(
        id=goal.id,
        user_id=goal.user_id,
        name=goal.name,
        target_quantity=goal.target_quantity,
        unit=goal.unit,
        is_completed=goal.is_completed,
        created_at=goal.created_at,
        current_quantity=float(total_qty),
        progress_logs=[
            {
                "id": p.id,
                "goal_id": p.goal_id,
                "increment": p.increment,
                "timestamp": p.timestamp,
                "notes": p.notes
            } for p in goal.progress_logs
        ]
    )
