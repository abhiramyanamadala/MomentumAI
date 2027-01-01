# Momentum AI

Momentum AI is a next-generation full-stack habit and wellness tracking platform designed to build consistency and positive momentum rather than relying on punitive daily streaks.

## Core Features
1. **Lifetime Habits:** Long-term habit building with customizable weekly schedules and active recovery recognition.
2. **Quantity-Based Goals:** Milestones (e.g. read 20 research papers) tracking increments (+1, +2) with action paths upon goal completion (Continue, Convert to Lifetime Habit, Archive).
3. **AI-Powered Workouts:** Customized weekly workout generation based on physical attributes, fitness goals, equipment, and current capabilities. Features progressive overload adjustments and manual plan editing before approval.
4. **AI-Assisted Protein Tracker:** Parses natural language diet logs (e.g. "2 eggs, 500g fish") into protein/calorie counts with manual verification before saving.
5. **Aesthetic Analytics:** Recharts graphs showing Momentum Scores (Daily/Weekly/Monthly completion metrics), Workout Overload progression, and Protein consumption against targets.

## Technology Stack
- **Frontend:** React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Recharts
- **Backend:** FastAPI, SQLAlchemy ORM, PostgreSQL (via Neon or Local), JWT Authentication
- **AI Integrations:** OpenAI API (with offline deterministic mock fallback)

---

## Directory Structure
```
D:\MomentumAI
├── frontend/           # React + Vite application
├── backend/            # FastAPI + Python codebase
├── docker/             # Docker configurations
├── docs/               # Technical documents
├── docker-compose.yml  # Docker composition orchestration
├── README.md           # This guide
└── project_plan.md     # Detailed phase-by-phase implementation log
```

---

## Getting Started

### Prerequisites
- Python 3.10+
- Node.js 18+
- PostgreSQL database (or Docker installed)

### Setup & Run (Local Execution)

#### 1. Setup Backend
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   python -m venv venv
   # Windows PowerShell (run this while inside backend):
   .\venv\Scripts\Activate.ps1
   # Windows Command Prompt:
   # .\venv\Scripts\activate.bat
   # macOS/Linux:
   # source venv/bin/activate
   ```
   If PowerShell says scripts are disabled, run `Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass` and then activate again. You can also skip activation and use `venv\Scripts\python.exe` for the commands below.
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment template and edit variables:
   ```bash
   copy ..\.env.example .env
   ```
   Generate a signing key with `python -c "import secrets; print(secrets.token_urlsafe(48))"` and set `JWT_SECRET` in the backend's local `.env`. Keep this file private.
5. Run the FastAPI development server:
   ```bash
   uvicorn app.main:app --reload
   ```

   If PostgreSQL is not running, the backend automatically uses a local SQLite database for development.

#### 2. Setup Frontend
1. Navigate to the frontend folder:
   ```bash
   cd ../frontend
   ```
2. Install npm dependencies:
   ```bash
   npm install
   ```
3. Run the Vite developer server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

### Setup & Run (Docker)
1. Set a private `JWT_SECRET` in the project root's `.env` (generate it as described above), then run:
   ```bash
   docker-compose up --build
   ```
2. Access the frontend at `http://localhost:5173` and backend API docs at `http://localhost:8000/docs`.
