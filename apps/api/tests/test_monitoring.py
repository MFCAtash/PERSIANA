"""Monitoring ingest: pure validator (always runs) + HTTP behaviour (skipped without fastapi/httpx)."""
import importlib.util
import tempfile
import unittest
from pathlib import Path

from persiana_api.queries import QueryError, validate_report
from persiana_api.reports import JsonlReportSink, NullReportSink, read_jsonl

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

    def test_rejects_bad_ratings(self):
        base = {"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1}}
        for ratings in (None, [], "good", {"lcp": "great"}, {"lcp": 1}):
            self.bad({**base, "ratings": ratings})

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

    def test_default_settings_store_nothing(self):
        # Off by default: the default app carries a NullReportSink (docs/MONITORING.fa.md).
        self.assertIsInstance(self.client.app.state.reports, NullReportSink)


@unittest.skipUnless(HAVE, "fastapi/httpx not installed")
class HttpPersistence(unittest.TestCase):
    """With an explicit sink the ingest route persists the validated report (no database needed)."""

    @classmethod
    def setUpClass(cls):
        from fastapi.testclient import TestClient

        from persiana_api.app import create_app
        from persiana_api.repository import FileRepository
        from persiana_api.settings import Settings
        from tests.support import synthetic_content

        cls.td = synthetic_content()
        cls.reports_td = tempfile.TemporaryDirectory()
        cls.reports_path = Path(cls.reports_td.name) / "reports" / "vitals.jsonl"
        repo = FileRepository.load(Path(cls.td.name))
        cls.client = TestClient(create_app(Settings(content_dir=Path(cls.td.name)), repo, JsonlReportSink(cls.reports_path)))

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()
        cls.reports_td.cleanup()

    def test_ingest_persists_one_normalized_line(self):
        r = self.client.post("/api/v1/vitals", json={"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1234, "cls": 0.01}})
        self.assertEqual((r.status_code, r.json()), (202, {"accepted": True}))
        self.assertEqual(read_jsonl(self.reports_path), [{"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1234, "cls": 0.01}}])

    def test_a_rejected_report_is_not_stored(self):
        before = len(read_jsonl(self.reports_path))
        self.client.post("/api/v1/vitals", json={"type": "vitals", "path": "/fa/?q=1", "metrics": {"lcp": 1}})
        self.assertEqual(len(read_jsonl(self.reports_path)), before)


if __name__ == "__main__":
    unittest.main()
