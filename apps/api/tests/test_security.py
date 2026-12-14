"""API response security headers (ADR-0020) and the read-only guarantee.
Pure helper tests always run; the HTTP tests are skipped (not failed) without fastapi/httpx.
"""
import importlib.util
import unittest

from persiana_api.security import API_CSP, BASE_HEADERS, security_headers

HAVE = all(importlib.util.find_spec(m) for m in ("fastapi", "httpx"))


class HeadersPure(unittest.TestCase):
    def test_api_responses_carry_the_full_set(self):
        h = security_headers("/api/v1/heritage")
        for name, value in BASE_HEADERS.items():
            self.assertEqual(h[name], value, name)
        self.assertEqual(h["Content-Security-Policy"], API_CSP)

    def test_the_interactive_docs_page_keeps_no_csp(self):
        for path in ("/docs", "/docs/oauth2-redirect"):
            self.assertNotIn("Content-Security-Policy", security_headers(path))

    def test_the_contract_and_health_are_locked_down(self):
        for path in ("/openapi.json", "/health", "/health/ready"):
            self.assertEqual(security_headers(path)["Content-Security-Policy"], API_CSP)


@unittest.skipUnless(HAVE, "fastapi/httpx not installed")
class HeadersHttp(unittest.TestCase):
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

    def test_every_json_response_is_hardened(self):
        for url in ("/health", "/api/v1/heritage", "/api/v1/provinces"):
            r = self.client.get(url)
            self.assertEqual(r.headers.get("x-frame-options"), "DENY", url)
            self.assertEqual(r.headers.get("x-content-type-options"), "nosniff", url)
            self.assertEqual(r.headers.get("referrer-policy"), "no-referrer", url)
            self.assertEqual(r.headers.get("content-security-policy"), API_CSP, url)

    def test_api_is_read_only_except_the_vitals_ingest(self):
        # 405 on every content path for every mutating verb...
        for method in ("post", "put", "patch", "delete"):
            for url in ("/api/v1/heritage", "/api/v1/provinces", "/api/v1/search?q=x"):
                self.assertEqual(self.client.request(method, url).status_code, 405, f"{method} {url}")
        # ...and the single allowed POST is the monitoring ingest.
        r = self.client.post("/api/v1/vitals", json={"type": "vitals", "path": "/fa/", "metrics": {"lcp": 800}})
        self.assertEqual(r.status_code, 202)

    def test_docs_page_is_served_and_not_csp_locked(self):
        r = self.client.get("/docs")
        self.assertEqual(r.status_code, 200)
        self.assertIsNone(r.headers.get("content-security-policy"))


if __name__ == "__main__":
    unittest.main()
