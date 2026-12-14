import ast
import re
import unittest
from pathlib import Path

API = Path(__file__).resolve().parents[1]
SQL = (API / "db" / "schema.sql").read_text(encoding="utf-8")
MIG = (API / "migrations" / "versions" / "0001_initial_schema.py").read_text(encoding="utf-8")


class Migration(unittest.TestCase):
    def test_downgrade_drops_exactly_what_upgrade_creates(self):
        tree = ast.parse(MIG)
        lists = {t.targets[0].id: [e.value for e in t.value.elts] for t in tree.body if isinstance(t, ast.Assign) and isinstance(t.value, ast.List)}
        self.assertEqual(set(lists["TABLES"]), set(re.findall(r"CREATE TABLE (\w+)", SQL)))
        self.assertEqual(set(lists["TYPES"]), set(re.findall(r"CREATE TYPE (\w+)", SQL)))

    def test_children_are_dropped_before_parents(self):
        order = ast.literal_eval(re.search(r"TABLES = (\[.*?\])", MIG, re.DOTALL).group(1))
        for child, parent in (("heritage_components", "heritage_sites"), ("site_criteria", "heritage_sites"), ("media", "heritage_sites"),
                              ("fact_notes", "sources"), ("site_sources", "sources"), ("heritage_sites", "provinces")):
            self.assertLess(order.index(child), order.index(parent), f"{child} must be dropped before {parent}")

    def test_revision_chain_and_compile(self):
        compile(MIG, "0001", "exec")
        self.assertIn('revision = "0001"', MIG)
        self.assertIn("down_revision = None", MIG)


if __name__ == "__main__":
    unittest.main()
