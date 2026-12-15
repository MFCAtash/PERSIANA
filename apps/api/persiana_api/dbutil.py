"""SQL file helpers for migrations: split a script into single statements (psycopg runs one statement per execute when parameters are used) and run it as literal SQL.
Handles `--` comments (also trailing ones that contain ';'). The schema has no string literal containing `--` or `;`, which tests/test_dbutil.py asserts."""
import re
from typing import Any

_COMMENT = re.compile(r"--[^\n]*")


def statements(sql: str) -> list[str]:
    cleaned = _COMMENT.sub("", sql)
    return [s.strip() for s in cleaned.split(";") if s.strip()]


def run_script(bind: Any, sql: str) -> None:
    """Run a multi-statement script as literal SQL (no bind parameters) through the driver.

    `bind.exec_driver_sql` hands the string straight to the DBAPI, which parses placeholders for
    format-style paramstyles: psycopg (``pyformat``) rejects the literal ``%`` in e.g.
    ``CHECK (path LIKE '/%')`` because it reads it as the start of a placeholder, even with no
    parameters. Doubling ``%`` for those dialects is what SQLAlchemy's ``text()`` does too.
    """
    percent = bind.dialect.paramstyle in ("format", "pyformat")
    for stmt in statements(sql):
        bind.exec_driver_sql(stmt.replace("%", "%%") if percent else stmt)
