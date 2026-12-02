import re
import unittest
from pathlib import Path

from persiana_api.dbutil import statements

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


if __name__ == "__main__":
    unittest.main()
