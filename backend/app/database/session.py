from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from app.config import settings
import sys

# Attempt to connect to the primary database, fallback to SQLite if connection fails (e.g. locally offline)
db_url = settings.DATABASE_URL
connect_args = {}

if db_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
else:
    try:
        # Test connection with a short timeout/check to see if the server is reachable
        test_engine = create_engine(db_url, connect_args={"connect_timeout": 3} if "postgresql" in db_url else {})
        conn = test_engine.connect()
        conn.close()
        test_engine.dispose()
    except Exception as e:
        print("WARNING: PostgreSQL connection failed (Connection Refused). Falling back to SQLite local database for development.", file=sys.stderr)
        db_url = "sqlite:///./momentumai.db"
        connect_args = {"check_same_thread": False}

engine = create_engine(
    db_url,
    connect_args=connect_args,
    pool_pre_ping=True
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

