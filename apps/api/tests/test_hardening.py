"""Request hardening: fixed-window rate limiting, RateLimit headers, structured access log, X-Request-ID."""
from __future__ import annotations

import importlib.util
import json
import re
import unittest
from pathlib import Path

from persiana_api.accesslog import clean_access_format, client_ip, format_access_record, render_access_log, request_id
from persiana_api.ratelimit import RateLimiter
from persiana_api.security import API_CSP

HAVE = all(importlib.util.find_spec(m) for m in ("fastapi", "httpx"))


class RateLimiterPure(unittest.TestCase):
    def test_fixed_window_allow_then_deny_and_reset(self):
        limiter = RateLimiter(2)
        a = limiter.check("1.2.3.4", now=100.0)
        b = limiter.check("1.2.3.4", now=101.0)
        c = limiter.check("1.2.3.4", now=102.0)
        self.assertEqual((a.allowed, a.remaining), (True, 1))
        self.assertEqual((b.allowed, b.remaining), (True, 0))
        self.assertFalse(c.allowed)
        self.assertEqual(c.remaining, 0)
        self.assertEqual(c.retry_after, 18)  # 60..120 window, checked at 102
        self.assertIn("Retry-After", c.headers())
        self.assertNotIn("Retry-After", a.headers())
        self.assertEqual(a.headers()["RateLimit-Limit"], "2")
        # a new window starts at 120
        self.assertTrue(limiter.check("1.2.3.4", now=120.0).allowed)
        # keys are independent
        self.assertTrue(limiter.check("5.6.7.8", now=119.0).allowed)

    def test_zero_disables_counting(self):
        limiter = RateLimiter(0)
        for _ in range(5):
            d = limiter.check("x", now=0.0)
            self.assertTrue(d.allowed)
        self.assertEqual(d.headers()["RateLimit-Limit"], "0")

    def test_memory_is_bounded(self):
        limiter = RateLimiter(10, max_keys=2)
        for key in ("a", "b"):
            limiter.check(key, now=0.0)
        limiter.check("c", now=0.0)  # evicts the oldest entry
        self.assertEqual(len(limiter._buckets), 2)
        self.assertEqual(limiter.check("a", now=0.0).remaining, 9)

    def test_invalid_configuration(self):
        for kwargs in ({"limit": -1}, {"limit": 1, "window_seconds": 0}, {"limit": 1, "max_keys": 0}):
            with self.assertRaises(ValueError):
                RateLimiter(**kwargs)


class AccessLogPure(unittest.TestCase):
    def test_request_id_reuse_and_replacement(self):
        self.assertEqual(request_id("abc12345"), "abc12345")
        for bad in (None, "", "short", "has space in it", "x" * 65, "bad\nvalue"):
            self.assertTrue(re.fullmatch(r"[0-9a-f]{32}", request_id(bad)), bad)

    def test_client_ip_only_trusts_forwarded_headers_when_asked(self):
        self.assertEqual(client_ip("203.0.113.9, 10.0.0.1", "10.0.0.1"), "10.0.0.1")
        self.assertEqual(client_ip("203.0.113.9, 10.0.0.1", "10.0.0.1", trust_proxy=True), "203.0.113.9")
        self.assertEqual(client_ip("bad\nvalue", "10.0.0.1", trust_proxy=True), "10.0.0.1")
        self.assertEqual(client_ip(None, None), "unknown")

    def test_record_is_sanitized_and_rendered_on_one_line(self):
        rec = format_access_record(
            ts="2026-01-02T03:04:05.678Z",
            request_id="abc12345",
            client="1.2.3.4",
            method="get",
            path="/api/v1/x\nInjected",
            query="q=a%0Ab",
            status=200,
            duration_ms=1.23456,
            bytes_sent=12,
            user_agent="UA\x00\r\nnext",
        )
        self.assertEqual(rec["method"], "GET")
        self.assertNotIn("\n", rec["path"])
        self.assertIn("?", render_access_log(rec, "text"))
        line = render_access_log(rec, "json")
        self.assertNotIn("\n", line.rstrip("\n"))
        parsed = json.loads(line)
        self.assertEqual(parsed["status"], 200)
        self.assertEqual(parsed["duration_ms"], 1.23)
        self.assertNotIn("\x00", parsed["user_agent"])
        self.assertEqual(clean_access_format(" JSON "), "json")
        self.assertEqual(clean_access_format("nope"), "json")
        self.assertEqual(clean_access_format("off"), "off")
        with self.assertRaises(ValueError):
            render_access_log(rec, "yaml")


@unittest.skipUnless(HAVE, "fastapi/httpx not installed")
class HardeningHttp(unittest.TestCase):
    def _client(self, **overrides):
        from fastapi.testclient import TestClient

        from persiana_api.app import create_app
        from persiana_api.repository import FileRepository
        from persiana_api.settings import Settings
        from tests.support import synthetic_content

        td = synthetic_content()
        self.addCleanup(td.cleanup)
        options = {"rate_limit_per_minute": 3, "access_log": "json"}
        options.update(overrides)
        cfg = Settings(content_dir=Path(td.name), **options)
        app = create_app(cfg, FileRepository.load(Path(td.name)))
        return TestClient(app)

    def test_limit_headers_then_429_with_security_and_cors(self):
        client = self._client(cors_origins=("https://example.test",))
        origin = {"Origin": "https://example.test"}
        for remaining in (2, 1, 0):
            r = client.get("/api/v1/provinces", headers=origin)
            self.assertEqual(r.status_code, 200)
            self.assertEqual(r.headers["ratelimit-limit"], "3")
            self.assertEqual(r.headers["ratelimit-remaining"], str(remaining))
            self.assertIn("X-Request-ID", r.headers["access-control-expose-headers"])
        r = client.get("/api/v1/provinces", headers={**origin, "X-Request-ID": "caller-12345"})
        self.assertEqual(r.status_code, 429)
        self.assertEqual(r.json(), {"code": "rate_limited", "message": "too many requests"})
        self.assertEqual(r.headers["retry-after"], r.headers["ratelimit-reset"])
        self.assertEqual(r.headers["x-request-id"], "caller-12345")
        self.assertEqual(r.headers["access-control-allow-origin"], "https://example.test")
        self.assertIn("RateLimit-Reset", r.headers["access-control-expose-headers"])
        self.assertEqual(r.headers["content-security-policy"], API_CSP)

    def test_health_and_preflight_are_exempt(self):
        client = self._client(cors_origins=("https://example.test",))
        for _ in range(6):
            self.assertEqual(client.get("/health").status_code, 200)
            self.assertEqual(client.get("/health/ready").status_code, 200)
        preflight = client.options(
            "/api/v1/heritage",
            headers={"Origin": "https://example.test", "Access-Control-Request-Method": "GET"},
        )
        self.assertEqual(preflight.status_code, 200)
        self.assertNotIn("ratelimit-limit", preflight.headers)
        # the preflights did not consume the budget: three real calls still pass
        for _ in range(3):
            self.assertEqual(client.get("/api/v1/provinces").status_code, 200)
        self.assertEqual(client.get("/api/v1/provinces").status_code, 429)

    def test_limit_can_be_disabled(self):
        client = self._client(rate_limit_per_minute=0)
        for _ in range(6):
            r = client.get("/api/v1/provinces")
            self.assertEqual(r.status_code, 200)
            self.assertNotIn("ratelimit-limit", r.headers)

    def test_request_id_is_always_present_and_safe(self):
        client = self._client()
        self.assertEqual(client.get("/api/v1/provinces", headers={"X-Request-ID": "caller-12345"}).headers["x-request-id"], "caller-12345")
        rid = client.get("/api/v1/provinces", headers={"X-Request-ID": "bad id"}).headers["x-request-id"]
        self.assertTrue(re.fullmatch(r"[0-9a-f]{32}", rid))

    def test_json_access_log_fields(self):
        client = self._client(access_log="json")
        with self.assertLogs("persiana.access", level="INFO") as logs:
            r = client.get("/api/v1/search?q=test%20site", headers={"User-Agent": "TestAgent/1", "X-Request-ID": "abc12345"})
        self.assertEqual(r.status_code, 200)
        entry = json.loads(logs.records[-1].getMessage())
        self.assertEqual(entry["request_id"], "abc12345")
        self.assertEqual(entry["method"], "GET")
        self.assertEqual(entry["path"], "/api/v1/search")
        self.assertEqual(entry["query"], "q=test%20site")
        self.assertEqual(entry["status"], 200)
        self.assertEqual(entry["user_agent"], "TestAgent/1")
        self.assertIsInstance(entry["duration_ms"], (int, float))
        self.assertIn("ts", entry)

    def test_text_and_off_formats(self):
        text_client = self._client(access_log="text")
        with self.assertLogs("persiana.access", level="INFO") as logs:
            text_client.get("/api/v1/provinces")
        self.assertRegex(logs.records[-1].getMessage(), r"GET /api/v1/provinces HTTP/1\.1\" 200 ")

        off_client = self._client(access_log="off")
        with self.assertNoLogs("persiana.access", level="INFO"):
            r = off_client.get("/api/v1/provinces")
        self.assertEqual(r.status_code, 200)
        self.assertTrue(r.headers["x-request-id"])


if __name__ == "__main__":
    unittest.main()
