"""Alembic environment. Raw SQL migrations (db/schema.sql is the schema); no SQLAlchemy models, so no autogenerate.
  PERSIANA_DATABASE_URL=postgresql+psycopg://user:pass@host/db alembic upgrade head"""
import os

from alembic import context
from sqlalchemy import create_engine, pool

url = os.environ.get("PERSIANA_DATABASE_URL")
if not url:
    raise SystemExit("Set PERSIANA_DATABASE_URL, e.g. postgresql+psycopg://user:pass@localhost/persiana")


def run_offline() -> None:
    context.configure(url=url, literal_binds=True, dialect_opts={"paramstyle": "named"})
    with context.begin_transaction():
        context.run_migrations()


def run_online() -> None:
    engine = create_engine(url, poolclass=pool.NullPool)
    with engine.connect() as conn:
        context.configure(connection=conn)
        with context.begin_transaction():
            context.run_migrations()


run_offline() if context.is_offline_mode() else run_online()
