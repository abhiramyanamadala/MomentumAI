# Momentum AI - Project Plan & Architectural Ledger

This document keeps track of architectural choices, schema normalization details, and implementation phases.

## Phase 1: Foundation Setup
- Setup folders (frontend, backend, docs, docker).
- Define root environment variables, compose targets, and repository metadata.

## Phase 2: Database Schema & Core Models
Normalized PostgreSQL tables with foreign key integrity:
- **Authentication:** `users` storing user identity and credentials.
- **Habit System:** `habits` (lifetime toggle) & `habit_frequency` weekday mapping.
- **Goal Engine:** `quantity_goals`, `goal_progress_logs` (for increments), and `completed_goals` logs.
- **Workouts Planner:** `workout_profiles`, `workout_plans` (weekly slots), `workout_days` (each day in the plan), `workout_exercises`, and `exercise_completions`.
- **Diet Tracker:** `nutrition_logs` and `protein_targets`.
- **System Metrics:** `analytics_snapshots` and `achievement_milestones` for gamified momentum tracking.

## Phase 3: Backend REST Services (FastAPI)
- Build modular endpoints for all tables.
- Incorporate JWT-based Bearer authentication and secure password hashing.
- AI Service:
  - Natural Language nutrition log parsing (OpenAI Prompt Engineering).
  - Progressive overload weekly generator. Handles adherence checks: if last week's completion >= 85%, increment difficulty by a small delta; otherwise, maintain.
  - Complete mock fallback modes when offline or without API key.

## Phase 4: Frontend Development (React + Tailwind CSS)
- Modern design system with deep charcoal/dark gray theme, dynamic progress bars, and clean sidebar.
- State management via React Query to cache query data (habits list, goals, workouts, nutrition, analytics).
- Recharts visualizations for:
  - Weekly protein intake comparison (actual vs target).
  - Momentum Score graphs (Daily, Weekly, Monthly).
  - Exercise growth trends (pushups, squats, planks over time).

## Phase 5: Verification & Production Polish
- Endpoint unit testing with FastAPI TestClient.
- Validate mobile responsiveness and user validation flows.
