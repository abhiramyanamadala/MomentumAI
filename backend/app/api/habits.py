from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import datetime, date
from typing import List
from app.database.session import get_db
from app.models.user import User
from app.models.habit import Habit, HabitFrequency, HabitCompletion
from app.schemas.habits import HabitCreate, HabitResponse, HabitTodayResponse
from app.auth.security import get_current_user

router = APIRouter(prefix="/habits", tags=["Habits"])

@router.post("/", response_model=HabitResponse, status_code=status.HTTP_201_CREATED)
def create_habit(habit_in: HabitCreate, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    habit = Habit(
        user_id=current_user.id,
        name=habit_in.name,
        is_lifetime=habit_in.is_lifetime
    )
    db.add(habit)
    db.commit()
    db.refresh(habit)

    # Save frequencies
    for day in habit_in.weekdays:
        freq = HabitFrequency(habit_id=habit.id, weekday=day)
        db.add(freq)
    
    db.commit()
    db.refresh(habit)

    # Construct response
    frequencies = [f.weekday for f in habit.frequencies]
    return HabitResponse(
        id=habit.id,
        user_id=habit.user_id,
        name=habit.name,
        is_lifetime=habit.is_lifetime,
        created_at=habit.created_at,
        frequencies=frequencies
    )

@router.get("/", response_model=List[HabitResponse])
def get_habits(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    habits = db.query(Habit).filter(Habit.user_id == current_user.id).all()
    results = []
    for h in habits:
        freqs = [f.weekday for f in h.frequencies]
        results.append(
            HabitResponse(
                id=h.id,
                user_id=h.user_id,
                name=h.name,
                is_lifetime=h.is_lifetime,
                created_at=h.created_at,
                frequencies=freqs
            )
        )
    return results

@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(habit_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == current_user.id).first()
    if not habit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found")
    
    db.delete(habit)
    db.commit()
    return None

@router.get("/today", response_model=List[HabitTodayResponse])
def get_today_habits(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Local weekday (0-6)
    today_date = date.today()
    today_weekday = today_date.weekday()

    # Find habits that have a frequency matching today's weekday
    habits = db.query(Habit)\
        .join(HabitFrequency)\
        .filter(Habit.user_id == current_user.id, HabitFrequency.weekday == today_weekday)\
        .all()
    
    results = []
    for h in habits:
        # Check if completed today
        completion = db.query(HabitCompletion).filter(
            HabitCompletion.habit_id == h.id,
            HabitCompletion.completed_date == today_date
        ).first()

        results.append(
            HabitTodayResponse(
                id=h.id,
                name=h.name,
                is_lifetime=h.is_lifetime,
                is_completed=completion is not None,
                completed_date=completion.completed_date if completion else None
            )
        )
    return results

@router.post("/{habit_id}/toggle", response_model=HabitTodayResponse)
def toggle_habit_today(habit_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    habit = db.query(Habit).filter(Habit.id == habit_id, Habit.user_id == current_user.id).first()
    if not habit:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Habit not found")
    
    today_date = date.today()
    completion = db.query(HabitCompletion).filter(
        HabitCompletion.habit_id == habit.id,
        HabitCompletion.completed_date == today_date
    ).first()

    if completion:
        # If already completed, remove completion (toggle off)
        db.delete(completion)
        is_completed = False
        comp_date = None
    else:
        # If not completed, create completion (toggle on)
        new_completion = HabitCompletion(
            habit_id=habit.id,
            completed_date=today_date
        )
        db.add(new_completion)
        is_completed = True
        comp_date = today_date
    
    db.commit()

    return HabitTodayResponse(
        id=habit.id,
        name=habit.name,
        is_lifetime=habit.is_lifetime,
        is_completed=is_completed,
        completed_date=comp_date
    )
