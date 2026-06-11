import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.config import settings

# Import database engine and models to initialize tables
from app.database.session import engine
from app.models.database import Base
# Make sure models are loaded before Base.metadata.create_all
import app.models.user
import app.models.habit
import app.models.goal
import app.models.nutrition
import app.models.workout
import app.models.analytics

# Create tables if they do not exist
Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Momentum AI API",
    description="Backend API services for Momentum AI habit, workout, and nutrition optimizer.",
    version="1.0.0"
)

# CORS configurations
origins = [
    settings.FRONTEND_URL,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Import routers
from app.api import auth, habits, goals, workouts, nutrition, analytics

app.include_router(auth.router, prefix="/api")
app.include_router(habits.router, prefix="/api")
app.include_router(goals.router, prefix="/api")
app.include_router(workouts.router, prefix="/api")
app.include_router(nutrition.router, prefix="/api")
app.include_router(analytics.router, prefix="/api")

@app.get("/")
def root():
    return {
        "app": "Momentum AI API",
        "status": "online",
        "message": "Welcome! Access the interactive documentation at /docs"
    }

if __name__ == "__main__":
    uvicorn.run("app.main:app", host="0.0.0.0", port=settings.PORT, reload=True)
