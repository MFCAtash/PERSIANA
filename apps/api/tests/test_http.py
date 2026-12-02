"""HTTP-level tests. Need `pip install -e .[dev]` (fastapi + httpx); skipped (not failed) where they are missing."""
import importlib.util
import unittest
from pathlib import Path

from tests.support import SPEC, check, synthetic_content

HAVE = all(importlib.util.find_spec(m) for m in ("fastapi", "httpx"))


@unittest.skipUnless(HAVE, "fastapi/httpx not installed")
class Http(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        from fastapi.testclient import TestClient

        from persiana_api.app import create_app
        from persiana_api.repository import FileRepository
        from persiana_api.settings import Settings

        cls.td = synthetic_content()
        repo = FileRepository.load(Path(cls.td.name))
        cls.client = TestClient(create_app(Settings(content_dir=Path(cls.td.name)), repo))

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def test_health_and_ready(self):
        self.assertEqual(self.client.get("/health").json()["status"], "ok")
        self.assertEqual(self.client.get("/health/ready").status_code, 200)

    def test_list_matches_contract(self):
        r = self.client.get("/api/v1/heritage?locale=en&page_size=2")
        self.assertEqual(r.status_code, 200)
        self.assertEqual(check(r.json(), "HeritagePage"), [])
        self.assertEqual(r.json()["pagination"]["total"], 3)

    def test_detail_404_and_error_shape(self):
        self.assertEqual(self.client.get("/api/v1/heritage/test-site-alpha").status_code, 200)
        r = self.client.get("/api/v1/heritage/nope")
        self.assertEqual((r.status_code, set(r.json())), (404, {"code", "message"}))

    def test_validation_errors_are_422_with_contract_shape(self):
        for url in ("/api/v1/heritage?page=0", "/api/v1/heritage?page_size=51", "/api/v1/heritage?category=x", "/api/v1/search?q=", "/api/v1/map/nearby?lng=200&lat=0",
                    "/api/v1/map/nearby", "/api/v1/heritage/Bad_Slug"):
            r = self.client.get(url)
            self.assertEqual(r.status_code, 422, url)
            self.assertEqual(set(r.json()), {"code", "message"}, url)

    def test_etag_revalidation(self):
        first = self.client.get("/api/v1/provinces")
        again = self.client.get("/api/v1/provinces", headers={"If-None-Match": first.headers["etag"]})
        self.assertEqual(again.status_code, 304)

    def test_map_media_type_and_nearby_search(self):
        r = self.client.get("/api/v1/map/sites")
        self.assertTrue(r.headers["content-type"].startswith("application/geo+json"))
        self.assertEqual(check(r.json(), "GeoJsonFeatureCollection"), [])
        self.assertEqual(self.client.get("/api/v1/map/nearby?lng=52&lat=30&radius_km=100").json()[0]["slug"], "test-site-alpha")
        self.assertEqual(self.client.get("/api/v1/search?q=test%20site%20beta").json()[0]["slug"], "test-site-beta")

    def test_no_content_endpoints(self):
        self.assertEqual(self.client.get("/api/v1/articles").json()["pagination"]["total"], 0)
        self.assertEqual(self.client.get("/api/v1/architecture/period/x").status_code, 404)

    def test_served_openapi_is_the_contract(self):
        self.assertEqual(self.client.get("/openapi.json").json(), SPEC)


if __name__ == "__main__":
    unittest.main()
