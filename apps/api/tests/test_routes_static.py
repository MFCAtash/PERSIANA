import ast
import unittest
from pathlib import Path

from tests.support import SPEC


class RouteCoverage(unittest.TestCase):
    """Runs without FastAPI: parses app.py and checks that routes and contract paths are the same set, with the contract's HTTP method."""

    def test_routes_match_contract_paths(self):
        tree = ast.parse((Path(__file__).resolve().parents[1] / "persiana_api" / "app.py").read_text(encoding="utf-8"))
        routes = {n.args[0].value for fn in ast.walk(tree) if isinstance(fn, ast.FunctionDef) for d in fn.decorator_list
                  if isinstance(d, ast.Call) and getattr(d.func, "attr", "") == "get" and (n := d)}
        self.assertEqual(routes, set(SPEC["paths"]))

    def test_contract_is_read_only(self):
        methods = {m for p in SPEC["paths"].values() for m in p}
        self.assertEqual(methods, {"get"})


if __name__ == "__main__":
    unittest.main()
