import os
import sqlite3
import tempfile
from sqlalchemy import create_engine, event
from sqlalchemy.engine import make_url
from sqlalchemy.orm import declarative_base, sessionmaker
from backend.app.core.config import settings


def _resolve_database_url(raw_url: str) -> str:
    if not raw_url.startswith("sqlite"):
        return raw_url

    db_path = make_url(raw_url).database
    if not db_path or db_path == ":memory:":
        return raw_url

    try:
        parent = os.path.dirname(db_path)
        if parent:
            os.makedirs(parent, exist_ok=True)
        conn = sqlite3.connect(db_path)
        conn.close()
        return raw_url
    except (OSError, sqlite3.OperationalError):
        fallback_path = os.path.join(tempfile.gettempdir(), "sentinelx.db")
        return f"sqlite:///{fallback_path}"


database_url = _resolve_database_url(settings.DATABASE_URL)

connect_args = {}
if database_url.startswith("sqlite"):
    connect_args = {"check_same_thread": False}

engine = create_engine(
    database_url,
    connect_args=connect_args,
    echo=False
)

if database_url.startswith("sqlite"):
    @event.listens_for(engine, "connect")
    def set_sqlite_pragma(dbapi_connection, connection_record):
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def get_db():
    """Dependency that yields a database session and safely closes it."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
