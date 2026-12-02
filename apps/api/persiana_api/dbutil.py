"""SQL file helper for migrations: split a script into single statements (psycopg runs one statement per execute when parameters are used).
Handles `--` comments (also trailing ones that contain ';'). The schema has no string literal containing `--` or `;`, which tests/test_dbutil.py asserts."""
import re

_COMMENT = re.compile(r"--[^\n]*")


def statements(sql: str) -> list[str]:
    cleaned = _COMMENT.sub("", sql)
    return [s.strip() for s in cleaned.split(";") if s.strip()]
