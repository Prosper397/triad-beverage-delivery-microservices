"""Connexion partagée à la base (Supabase = PostgreSQL)."""
import os

from dotenv import load_dotenv
from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    raise RuntimeError("DATABASE_URL manquante : copiez .env.example en .env")

# Le pooler Supabase (mode session) refuse toute connexion au-delà de 15 clients.
# Trois services x 4 connexions au plus = 12, soit 3 places libres pour les seeds
# et scripts ; les requêtes en trop attendent qu'une connexion se libère
# (pool_timeout) au lieu d'échouer.
# SQLite (tests) utilise un autre type de pool, sans ces options.
POOL_OPTIONS = (
    {}
    if DATABASE_URL.startswith("sqlite")
    else {"pool_size": 3, "max_overflow": 1, "pool_timeout": 30, "pool_recycle": 300}
)

engine = create_engine(DATABASE_URL, pool_pre_ping=True, **POOL_OPTIONS)
SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


class Base(DeclarativeBase):
    pass


def get_db():
    """Dépendance FastAPI : une session par requête."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
