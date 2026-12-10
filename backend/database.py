import os
from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker

# Read database URL
DATABASE_URL = os.getenv("DATABASE_URL")

# Never allow SQLite fallback on Vercel
if os.getenv("VERCEL") and not DATABASE_URL:
    raise RuntimeError(
        "DATABASE_URL is missing from Vercel environment variables"
    )

# Use local SQLite only for local development
if not DATABASE_URL:
    DATABASE_URL = "sqlite:///./mediguard.db"

# Normalize PostgreSQL URL for psycopg
if DATABASE_URL.startswith("postgres://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgres://",
        "postgresql+psycopg://",
        1
    )
elif DATABASE_URL.startswith("postgresql://"):
    DATABASE_URL = DATABASE_URL.replace(
        "postgresql://",
        "postgresql+psycopg://",
        1
    )

# Create database engine
if DATABASE_URL.startswith("sqlite"):
    engine = create_engine(
        DATABASE_URL,
        connect_args={"check_same_thread": False}
    )
else:
    engine = create_engine(
        DATABASE_URL,
        pool_pre_ping=True
    )

print("MEDIGUARD database driver:", engine.dialect.name)

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()