"""Monitoring ingest: pure validator (always runs) + HTTP behaviour (skipped without fastapi/httpx)."""
import importlib.util
import unittest

from persiana_api.queries import QueryError, validate_report

HAVE = all(importlib.util.find_spec(m) for m in ("fastapi", "httpx"))


class ValidateReport(unittest.TestCase):
    def bad(self, payload):
        with self.assertRaises(QueryError):
            validate_report(payload)

    def test_vitals_normalized(self):
        out = validate_report({"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1200, "cls": 0.05}, "ratings": {"lcp": "good"}})
        self.assertEqual(out, {"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1200, "cls": 0.05}})

    def test_error_normalized_and_trimmed(self):
        out = validate_report({"type": "error", "path": "/fa/", "message": "  boom ", "digest": "abc"})
        self.assertEqual(out, {"type": "error", "path": "/fa/", "message": "boom", "digest": "abc"})

    def test_rejects_non_objects_and_bad_types(self):
        for payload in (None, [], "x", 42, {}, {"type": "other", "path": "/"}, {"type": "vitals"}):
            self.bad(payload)

    def test_rejects_bad_paths(self):
        for path in ("", "fa/", "/fa/?q=1", "/fa/#top", "/" + "a" * 201, 12, None):
            self.bad({"type": "vitals", "path": path, "metrics": {"lcp": 1}})

    def test_rejects_bad_metrics(self):
        base = {"type": "vitals", "path": "/fa/"}
        for metrics in (None, {}, [], {"speed": 1}, {"lcp": -1}, {"lcp": "fast"}, {"lcp": True},
                        {"cls": 11}, {"lcp": float("inf")}, {"lcp": float("nan")}):
            self.bad({**base, "metrics": metrics})

    def test_rejects_unknown_fields(self):
        self.bad({"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1}, "userAgent": "spoof"})
        self.bad({"type": "error", "path": "/fa/", "message": "x", "metrics": {}})

    def test_rejects_bad_error_fields(self):
        base = {"type": "error", "path": "/fa/"}
        for extra in ({"message": ""}, {"message": "   "}, {"message": "x" * 1001}, {"message": 7},
                      {"message": "ok", "stack": 1}, {"message": "ok", "stack": "s" * 4001},
                      {"message": "ok", "digest": "d" * 65}):
            self.bad({**base, **extra})


@unittest.skipUnless(HAVE, "fastapi/httpx not installed")
class HttpMonitoring(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from pathlib import Path

        from fastapi.testclient import TestClient

        from persiana_api.app import create_app
        from persiana_api.repository import FileRepository
        from persiana_api.settings import Settings
        from tests.support import synthetic_content

        cls.td = synthetic_content()
        repo = FileRepository.load(Path(cls.td.name))
        cls.client = TestClient(create_app(Settings(content_dir=Path(cls.td.name)), repo))

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def test_accepts_vitals_and_error_reports_as_text_plain(self):
        # The browser beacon sends text/plain to avoid a CORS preflight; the route parses raw JSON.
        r = self.client.post("/api/v1/vitals", content='{"type":"vitals","path":"/fa/","metrics":{"lcp":900}}',
                             headers={"content-type": "text/plain"})
        self.assertEqual(r.status_code, 202)
        self.assertEqual(r.json(), {"accepted": True})
        r = self.client.post("/api/v1/vitals", json={"type": "error", "path": "/fa/", "message": "boom"})
        self.assertEqual(r.status_code, 202)

    def test_rejects_invalid_json_and_reports(self):
        r = self.client.post("/api/v1/vitals", content="not json", headers={"content-type": "text/plain"})
        self.assertEqual((r.status_code, set(r.json())), (400, {"code", "message"}))
        r = self.client.post("/api/v1/vitals", json={"type": "vitals", "path": "/fa/?q=1", "metrics": {"lcp": 1}})
        self.assertEqual((r.status_code, set(r.json())), (422, {"code", "message"}))
        r = self.client.post("/api/v1/vitals", json={"type": "vitals", "path": "/fa/", "metrics": {"bogus": 1}})
        self.assertEqual(r.status_code, 422)

    def test_rejects_oversized_bodies(self):
        big = '{"type":"error","path":"/fa/","message":"' + "x" * 20000 + '"}'
        r = self.client.post("/api/v1/vitals", content=big, headers={"content-type": "text/plain"})
        self.assertEqual(r.status_code, 413)
        self.assertEqual(set(r.json()), {"code", "message"})


if __name__ == "__main__":
    unittest.main()
