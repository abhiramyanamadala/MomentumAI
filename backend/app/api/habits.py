from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from datetime import date, timedelta
from typing import List
from app.database.session import get_db
from app.models.user import User
from app.models.habit import Habit, HabitFrequency, HabitCompletion
from app.schemas.habits import HabitCreate, HabitResponse, HabitTodayResponse
from app.auth.security import get_current_user

router = APIRouter(prefix="/habits", tags=["Habits"])


def calculate_streaks(habit, db):
    completion_dates = {
        completion.completed_date
        for completion in db.query(HabitCompletion)
        .filter(HabitCompletion.habit_id == habit.id)
        .all()
    }

    scheduled_days = {
        frequency.weekday
        for frequency in habit.frequencies
    }

    return streak_lengths(completion_dates, scheduled_days, date.today())


def streak_lengths(completion_dates, scheduled_days, today):
    dates = sorted(d for d in completion_dates if d <= today and d.weekday() in scheduled_days)
    if not dates:
        return 0, 0

    def previous_scheduled_day(day):
        day -= timedelta(days=1)
        while day.weekday() not in scheduled_days:
            day -= timedelta(days=1)
        return day

    current_streak = best_streak = 0
    previous = None
    for day in dates:
        current_streak = current_streak + 1 if previous == previous_scheduled_day(day) else 1
        best_streak = max(best_streak, current_streak)
        previous = day

    if dates[-1] < previous_scheduled_day(today):
        current_streak = 0
    return current_streak, best_streak


@router.post("/", response_model=HabitResponse, status_code=status.HTTP_201_CREATED)
def create_habit(
    habit_in: HabitCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    habit = Habit(
        user_id=current_user.id,
        name=habit_in.name,
        is_lifetime=habit_in.is_lifetime
    )

    db.add(habit)
    db.commit()
    db.refresh(habit)

    for day in habit_in.weekdays:
        freq = HabitFrequency(
            habit_id=habit.id,
            weekday=day
        )
        db.add(freq)

    db.commit()
    db.refresh(habit)

    frequencies = [f.weekday for f in habit.frequencies]
    current_streak, best_streak = calculate_streaks(habit, db)

    return HabitResponse(
        id=habit.id,
        user_id=habit.user_id,
        name=habit.name,
        is_lifetime=habit.is_lifetime,
        created_at=habit.created_at,
        frequencies=frequencies,
        current_streak=current_streak,
        best_streak=best_streak
    )


@router.get("/", response_model=List[HabitResponse])
def get_habits(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    habits = db.query(Habit).filter(
        Habit.user_id == current_user.id
    ).all()

    results = []

    for h in habits:
        freqs = [f.weekday for f in h.frequencies]
        current_streak, best_streak = calculate_streaks(h, db)

        completion_dates = sorted(
            completion.completed_date
            for completion in h.completions
            if date.today() - timedelta(days=30) <= completion.completed_date <= date.today()
        )

        results.append(
            HabitResponse(
                id=h.id,
                user_id=h.user_id,
                name=h.name,
                is_lifetime=h.is_lifetime,
                created_at=h.created_at,
                frequencies=freqs,
                current_streak=current_streak,
                best_streak=best_streak,
                completion_dates=completion_dates,
            )
        )

    return results


@router.delete("/{habit_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_habit(
    habit_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    habit = db.query(Habit).filter(
        Habit.id == habit_id,
        Habit.user_id == current_user.id
    ).first()

    if not habit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    db.delete(habit)
    db.commit()

    return None


@router.get("/today", response_model=List[HabitTodayResponse])
def get_today_habits(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    today_date = date.today()
    today_weekday = today_date.weekday()

    habits = (
        db.query(Habit)
        .join(HabitFrequency)
        .filter(
            Habit.user_id == current_user.id,
            HabitFrequency.weekday == today_weekday
        )
        .all()
    )

    results = []

    for h in habits:
        completion = db.query(HabitCompletion).filter(
            HabitCompletion.habit_id == h.id,
            HabitCompletion.completed_date == today_date
        ).first()

        current_streak, best_streak = calculate_streaks(h, db)

        results.append(
            HabitTodayResponse(
                id=h.id,
                name=h.name,
                is_lifetime=h.is_lifetime,
                is_completed=completion is not None,
                completed_date=completion.completed_date if completion else None,
                current_streak=current_streak,
                best_streak=best_streak
            )
        )

    return results


@router.post("/{habit_id}/toggle", response_model=HabitTodayResponse)
def toggle_habit_today(
    habit_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    habit = db.query(Habit).filter(
        Habit.id == habit_id,
        Habit.user_id == current_user.id
    ).first()

    if not habit:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Habit not found"
        )

    today_date = date.today()

    completion = db.query(HabitCompletion).filter(
        HabitCompletion.habit_id == habit.id,
        HabitCompletion.completed_date == today_date
    ).first()

    if completion:
        db.delete(completion)
        is_completed = False
        comp_date = None
    else:
        new_completion = HabitCompletion(
            habit_id=habit.id,
            completed_date=today_date
        )
        db.add(new_completion)
        is_completed = True
        comp_date = today_date

    db.commit()

    current_streak, best_streak = calculate_streaks(habit, db)

    return HabitTodayResponse(
        id=habit.id,
        name=habit.name,
        is_lifetime=habit.is_lifetime,
        is_completed=is_completed,
        completed_date=comp_date,
        current_streak=current_streak,
        best_streak=best_streak
    )