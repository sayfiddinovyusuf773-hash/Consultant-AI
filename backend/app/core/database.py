from pathlib import Path
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker
from app.core.config import settings


connect_args = {}
if settings.DATABASE_URL.startswith("sqlite"):
    connect_args = {"check_same_thread": False}
    if settings.DATABASE_URL.startswith("sqlite:///") and not settings.DATABASE_URL.endswith(":memory:"):
        sqlite_path = settings.DATABASE_URL[len("sqlite:///"):].split("?", 1)[0]
        if sqlite_path:
            Path(sqlite_path).parent.mkdir(parents=True, exist_ok=True)

engine = create_engine(
    settings.DATABASE_URL,
    connect_args=connect_args,
    pool_pre_ping=True,
)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)


class Base(DeclarativeBase):
    """Base declarative class designed for SQLite local dev and PostgreSQL production."""


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
