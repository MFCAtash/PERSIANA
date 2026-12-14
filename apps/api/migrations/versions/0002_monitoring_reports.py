"""monitoring reports table (operational telemetry; not part of the content schema — see db/monitoring.sql)

Revision ID: 0002
Revises: 0001
"""
from pathlib import Path

from alembic import op

from persiana_api.dbutil import statements

revision = "0002"
down_revision = "0001"
branch_labels = None
depends_on = None

MONITORING = Path(__file__).resolve().parents[2] / "db" / "monitoring.sql"


def upgrade() -> None:
    for stmt in statements(MONITORING.read_text(encoding="utf-8")):
        op.get_bind().exec_driver_sql(stmt)  # raw driver call: no bind-parameter parsing of the SQL


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS monitoring_reports")
