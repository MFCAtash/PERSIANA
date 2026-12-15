import re
import types
import unittest
from pathlib import Path

from persiana_api.dbutil import run_script, statements

SQL = (Path(__file__).resolve().parents[1] / "db" / "schema.sql").read_text(encoding="utf-8")


class Statements(unittest.TestCase):
    def test_splits_and_drops_comments_even_with_semicolons_inside(self):
        self.assertEqual(statements("-- a; b\nSELECT 1; -- tail; more\nSELECT 2;"), ["SELECT 1", "SELECT 2"])

    def test_schema_has_no_literal_that_the_splitter_could_break(self):
        for lit in re.findall(r"'([^']*)'", re.sub(r"--[^\n]*", "", SQL)):
            self.assertNotIn(";", lit)
            self.assertNotIn("--", lit)

    def test_schema_statement_inventory(self):
        st = statements(SQL)
        self.assertEqual(sum(s.startswith("CREATE EXTENSION") for s in st), 2)
        self.assertEqual(sum(s.startswith("CREATE TYPE") for s in st), 5)
        self.assertEqual(sum(s.startswith("CREATE TABLE") for s in st), 14)
        self.assertEqual(sum(s.startswith("CREATE INDEX") for s in st), 11)
        self.assertEqual(len(st), 32)
        self.assertTrue(all(s.count("(") == s.count(")") for s in st))


class _FakeBind:
    def __init__(self, paramstyle: str) -> None:
        self.dialect = types.SimpleNamespace(paramstyle=paramstyle)
        self.executed: list[str] = []

    def exec_driver_sql(self, stmt: str) -> None:
        self.executed.append(stmt)


class RunScript(unittest.TestCase):
    def test_literal_percent_is_doubled_for_format_paramstyles(self):
        # psycopg (pyformat) reads the '%' in `LIKE '/%'` as a placeholder and raises unless it is doubled.
        bind = _FakeBind("pyformat")
        run_script(bind, "CREATE TABLE t (p text CHECK (p LIKE '/%')); SELECT 2;")
        self.assertEqual(bind.executed, ["CREATE TABLE t (p text CHECK (p LIKE '/%%'))", "SELECT 2"])

    def test_literal_percent_is_left_alone_for_other_paramstyles(self):
        bind = _FakeBind("numeric")  # e.g. asyncpg: '%' is an ordinary character
        run_script(bind, "SELECT '/%'")
        self.assertEqual(bind.executed, ["SELECT '/%'"])


if __name__ == "__main__":
    unittest.main()
