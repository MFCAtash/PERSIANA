"""API hardening: offset+cursor pagination, one error taxonomy, OpenAPI examples/contract.

Pure tests always run; the HTTP tests need fastapi/httpx (the same guard as test_hardening.py).
"""
from __future__ import annotations

import importlib.util
import re
import unittest
from pathlib import Path
from typing import ClassVar

import yaml

from persiana_api.pagination import CursorError, decode_cursor, encode_cursor, paginate

HAVE = all(importlib.util.find_spec(m) for m in ("fastapi", "httpx"))
ROOT = Path(__file__).resolve().parents[3]
SPEC = yaml.safe_load((ROOT / "api" / "openapi.yaml").read_text(encoding="utf-8"))


class CursorTests(unittest.TestCase):
    def test_roundtrip(self):
        for offset in (0, 1, 7, 50, 999, 999_999, 1_000_000):
            self.assertEqual(decode_cursor(encode_cursor(offset)), offset)

    def test_tokens_match_the_openapi_cursor_pattern(self):
        pattern = SPEC["components"]["parameters"]["Cursor"]["schema"]["pattern"]
        self.assertEqual(pattern, r"^v1:(0|[1-9][0-9]{0,5}|1000000)$")
        for offset in (0, 1, 7, 50, 999, 999_999, 1_000_000):
            token = encode_cursor(offset)
            self.assertRegex(token, re.compile(pattern))
            self.assertEqual(decode_cursor(token), offset)

    def test_invalid_cursors_are_rejected(self):
        for bad in ("", "   ", "x" * 65, "@@@@", "bm90LWpzb24", "e30", "eyJvIjotMSwidjoxfQ", "v1:", "v1:-1", "v1:01", "v1:1000001"):
            with self.assertRaises(CursorError, msg=bad):
                decode_cursor(bad)

    def test_future_versions_are_rejected(self):
        for token in ("v99:0", "v2:12"):
            with self.assertRaises(CursorError):
                decode_cursor(token)

    def test_unencodable_offsets_are_rejected(self):
        for offset in (-1, 1_000_001):
            with self.assertRaises(CursorError):
                encode_cursor(offset)


class PaginateTests(unittest.TestCase):
    items: ClassVar[list[int]] = list(range(25))

    def meta(self, page=1, page_size=10, cursor=None):
        return paginate(self.items, page=page, page_size=page_size, cursor=cursor)[1]

    def test_first_and_last_page(self):
        chunk, meta = paginate(self.items, page=1, page_size=10)
        self.assertEqual(chunk, list(range(10)))
        self.assertEqual((meta["page"], meta["total_pages"], meta["has_next"], meta["has_prev"]), (1, 3, True, False))
        self.assertEqual(meta["next_page"], 2)
        self.assertIsNone(meta["prev_page"])
        self.assertEqual(decode_cursor(meta["next_cursor"]), 10)

        chunk, meta = paginate(self.items, page=3, page_size=10)
        self.assertEqual(chunk, [20, 21, 22, 23, 24])
        self.assertEqual((meta["has_next"], meta["has_prev"]), (False, True))
        self.assertIsNone(meta["next_cursor"])

    def test_cursor_navigates_the_same_window_as_pages(self):
        first = self.meta(page=1, page_size=10)
        second = paginate(self.items, cursor=first["next_cursor"], page_size=10)
        self.assertEqual(second[0], list(range(10, 20)))
        self.assertEqual(second[1]["page"], 2)

    def test_cursor_wins_over_page_and_clamps_past_the_end(self):
        self.assertEqual(paginate(self.items, page=9, page_size=10, cursor=encode_cursor(20))[1]["page"], 3)
        self.assertEqual(paginate(self.items, page=1, page_size=10, cursor=encode_cursor(999))[0], [])

    def test_empty_list_is_one_page(self):
        chunk, meta = paginate([], page=1, page_size=10)
        self.assertEqual(chunk, [])
        self.assertEqual((meta["total"], meta["total_pages"], meta["has_next"], meta["has_prev"]), (0, 1, False, False))

    def test_a_page_past_the_end_is_clamped_to_the_only_page(self):
        chunk, meta = paginate([1, 2, 3], page=9, page_size=12)
        self.assertEqual(chunk, [])
        self.assertEqual(meta["page"], 1)
        self.assertFalse(meta["has_prev"])
        self.assertIsNone(meta["prev_page"])
        self.assertIsNone(meta["prev_cursor"])

    def test_bounds(self):
        for kwargs in ({"page": 0}, {"page_size": 0}, {"page_size": 51}):
            with self.assertRaises(ValueError):
                paginate(self.items, **kwargs)


class ErrorTaxonomyTests(unittest.TestCase):
    def test_status_mapping_is_stable_and_complete(self):
        from persiana_api.app import HTTP_ERROR_CODES, http_error_code

        self.assertEqual(http_error_code(404), "not_found")
        self.assertEqual(http_error_code(405), "method_not_allowed")
        self.assertEqual(http_error_code(422), "validation_error")
        self.assertEqual(http_error_code(500), "internal_error")
        self.assertEqual(http_error_code(418), "http_error")
        for status, code in HTTP_ERROR_CODES.items():
            self.assertTrue(isinstance(status, int))
            self.assertRegex(code, r"^[a-z_]+$")

    def test_openapi_error_enum_covers_every_emitted_code(self):
        from persiana_api.app import HTTP_ERROR_CODES

        enum = set(SPEC["components"]["schemas"]["Error"]["properties"]["code"]["enum"])
        self.assertTrue(set(HTTP_ERROR_CODES.values()) <= enum, set(HTTP_ERROR_CODES.values()) - enum)
        self.assertIn("http_error", enum)

    def test_openapi_pagination_and_cursor_are_documented(self):
        props = SPEC["components"]["schemas"]["Pagination"]["properties"]
        for field in ("page", "page_size", "total", "total_pages", "has_next", "has_prev", "next_cursor", "prev_cursor"):
            self.assertIn(field, props)
        self.assertIn("Cursor", SPEC["components"]["parameters"])
        heritage = SPEC["paths"]["/api/v1/heritage"]["get"]["parameters"]
        self.assertTrue(any(p.get("$ref", "").endswith("/Cursor") for p in heritage))

    def test_key_schemas_have_examples(self):
        schemas = SPEC["components"]["schemas"]
        for name in ("Error", "Health", "Taxon", "SearchResult", "Pagination"):
            self.assertTrue(schemas[name].get("examples"), name)


@unittest.skipUnless(HAVE, "fastapi/httpx not installed")
class HttpTests(unittest.TestCase):
    def _app(self, **overrides):
        from fastapi.testclient import TestClient

        from persiana_api.app import create_app
        from persiana_api.repository import FileRepository
        from persiana_api.settings import Settings
        from tests.support import synthetic_content

        td = synthetic_content()
        self.addCleanup(td.cleanup)
        cfg = Settings(content_dir=Path(td.name), rate_limit_per_minute=0, **overrides)
        app = create_app(cfg, FileRepository.load(Path(td.name)))
        return app, TestClient(app)

    def test_wrong_method_is_a_documented_405(self):
        _, client = self._app()
        r = client.post("/api/v1/heritage")
        self.assertEqual(r.status_code, 405)
        self.assertEqual(r.json()["code"], "method_not_allowed")
        self.assertIn("GET", r.headers.get("allow", ""))

    def test_invalid_cursor_is_a_422_validation_error(self):
        _, client = self._app()
        r = client.get("/api/v1/heritage?cursor=@@@bad@@@")
        self.assertEqual(r.status_code, 422)
        self.assertEqual(r.json()["code"], "validation_error")
        self.assertIn("cursor", r.json()["message"])

    def test_pagination_carries_cursor_navigation(self):
        _, client = self._app()
        r = client.get("/api/v1/heritage?page_size=2")
        self.assertEqual(r.status_code, 200)
        page = r.json()["pagination"]
        self.assertTrue(page["has_next"])
        self.assertTrue(page["next_cursor"])
        nxt = client.get(f"/api/v1/heritage?page_size=2&cursor={page['next_cursor']}").json()
        self.assertEqual(nxt["pagination"]["page"], 2)
        first_slugs = {i["slug"] for i in r.json()["items"]}
        self.assertEqual(len(first_slugs), 2)
        self.assertTrue(first_slugs.isdisjoint({i["slug"] for i in nxt["items"]}))

        # every emitted pagination object validates against the contract
        from tests.support import check
        self.assertEqual(check(r.json(), "HeritagePage"), [])

    def test_articles_also_expose_cursor_pagination(self):
        _, client = self._app()
        r = client.get("/api/v1/articles")
        self.assertEqual(r.status_code, 200)
        page = r.json()["pagination"]
        self.assertEqual((page["total"], page["total_pages"], page["has_next"]), (0, 1, False))
        bad = client.get("/api/v1/articles?cursor=zzz")
        self.assertEqual(bad.status_code, 422)

    def test_unhandled_error_never_leaks_a_trace(self):
        from fastapi.testclient import TestClient

        app, _ = self._app()

        @app.get("/boom")
        def boom():
            raise RuntimeError("secret-internal-detail")

        client = TestClient(app, raise_server_exceptions=False)
        r = client.get("/boom")
        self.assertEqual(r.status_code, 500)
        self.assertEqual(r.json(), {"code": "internal_error", "message": "internal server error"})
        self.assertNotIn("secret-internal-detail", r.text)
        self.assertNotIn("Traceback", r.text)


if __name__ == "__main__":
    unittest.main()