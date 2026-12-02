"""initial schema: the whole of db/schema.sql (docs/data-model.md)

Revision ID: 0001
Revises:
"""
from pathlib import Path

from alembic import op

from persiana_api.dbutil import statements

revision = "0001"
down_revision = None
branch_labels = None
depends_on = None

SCHEMA = Path(__file__).resolve().parents[2] / "db" / "schema.sql"
TABLES = ["fact_notes", "site_sources", "sources", "media", "element_sites", "heritage_components", "site_criteria", "heritage_sites", "articles",
          "heritage_criteria", "architectural_elements", "architecture_styles", "historical_periods", "provinces"]  # children first
TYPES = ["media_type_t", "fact_kind_t", "confidence_t", "status_t", "category_t"]


def upgrade() -> None:
    for stmt in statements(SCHEMA.read_text(encoding="utf-8")):
        op.get_bind().exec_driver_sql(stmt)  # raw driver call: no bind-parameter parsing of '?' / ':' in the SQL


def downgrade() -> None:
    for t in TABLES:
        op.execute(f"DROP TABLE IF EXISTS {t}")
    for t in TYPES:
        op.execute(f"DROP TYPE IF EXISTS {t}")
    # the extensions (postgis, pg_trgm) are left installed: other databases objects may use them
