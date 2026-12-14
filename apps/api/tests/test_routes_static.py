import ast
import unittest
from pathlib import Path

from tests.support import SPEC


class RouteCoverage(unittest.TestCase):
    """Runs without FastAPI: parses app.py and checks that routes and contract paths are the same set, with the contract's HTTP method."""

    def test_routes_match_contract_paths(self):
        tree = ast.parse((Path(__file__).resolve().parents[1] / "persiana_api" / "app.py").read_text(encoding="utf-8"))
        routes = {(d.func.attr, n.args[0].value) for fn in ast.walk(tree) if isinstance(fn, (ast.FunctionDef, ast.AsyncFunctionDef)) for d in fn.decorator_list
                  if isinstance(d, ast.Call) and getattr(d.func, "attr", "") in ("get", "post") and (n := d)}
        contract = {(method, path) for path, ops in SPEC["paths"].items() for method in ops}
        self.assertEqual(routes, contract)

    def test_contract_is_read_only_except_monitoring_ingest(self):
        # The API stays read-only for content; the single POST is the monitoring ingest
        # (docs/MONITORING.fa.md), which validates and logs reports without storing them.
        posts = {path for path, ops in SPEC["paths"].items() if "post" in ops}
        methods = {m for p in SPEC["paths"].values() for m in p}
        self.assertEqual(methods, {"get", "post"})
        self.assertEqual(posts, {"/api/v1/vitals"})


if __name__ == "__main__":
    unittest.main()
