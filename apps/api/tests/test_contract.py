import unittest
from pathlib import Path

from persiana_api.content import load_all
from persiana_api.queries import Index
from tests.support import SPEC, check, synthetic_content


class ContractParity(unittest.TestCase):
    """Every response shape the API produces must validate against api/openapi.yaml (the contract the frontend client is built on)."""

    @classmethod
    def setUpClass(cls):
        cls.td = synthetic_content()
        cls.ix = Index(load_all(Path(cls.td.name))[0])

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def ok(self, value, schema):
        self.assertEqual(check(value, schema), [], schema)

    def test_health(self):
        self.ok(self.ix.health(), "Health")

    def test_monitoring_reports_match_contract(self):
        from persiana_api.queries import validate_report

        self.ok(validate_report({"type": "vitals", "path": "/fa/", "metrics": {"lcp": 900}}), "MonitoringReport")
        self.ok(validate_report({"type": "error", "path": "/fa/", "message": "boom", "digest": "abc"}), "MonitoringReport")

    def test_list_and_detail(self):
        self.ok(self.ix.list_heritage(), "HeritagePage")
        self.ok(self.ix.list_heritage(page=9), "HeritagePage")
        for slug in ("test-site-alpha", "test-site-beta", "test-site-gamma"):
            self.ok(self.ix.get_heritage(slug), "HeritageDetail")

    def test_components_taxa_map_nearby_search(self):
        for c in self.ix.components("test-site-beta"):
            self.ok(c, "HeritageComponent")
        for t in self.ix.provinces() + self.ix.periods():
            self.ok(t, "Taxon")
        self.ok(self.ix.map_sites("fa"), "GeoJsonFeatureCollection")
        for n in self.ix.nearby(52, 30, 500, 5):
            self.ok(n, "NearbySite")
        for r in self.ix.search("test"):
            self.ok(r, "SearchResult")

    def test_validator_rejects_broken_documents(self):
        good = self.ix.get_heritage("test-site-alpha")
        self.assertNotEqual(check({**good, "category": "bogus"}, "HeritageDetail"), [])
        self.assertNotEqual(check({k: v for k, v in good.items() if k != "unesco_id"}, "HeritageDetail"), [])
        self.assertNotEqual(check({"items": [], "pagination": {"page": 1}}, "HeritagePage"), [])

    def test_every_operation_of_the_contract_is_covered(self):
        ops = {op["operationId"] for p in SPEC["paths"].values() for op in p.values()}
        self.assertEqual(ops, {"getHealth", "getReady", "postVitals", "listHeritage", "getHeritage", "listHeritageComponents", "listProvinces", "listPeriods", "listStyles",
                               "listElements", "getArchitecture", "listArticles", "getArticle", "getMapSites", "getNearbySites", "search"})


if __name__ == "__main__":
    unittest.main()
