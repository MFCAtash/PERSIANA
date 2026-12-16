import unittest
from pathlib import Path

from persiana_api.content import load_all, taxon_slug
from persiana_api.queries import Index, NotFound, QueryError, similarity
from tests.support import ROOT, synthetic_content


class Loader(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.td = synthetic_content()
        cls.sites, cls.skipped = load_all(Path(cls.td.name))

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def test_only_published_verified_with_unesco_id(self):
        self.assertEqual([s.slug for s in self.sites], ["test-site-alpha", "test-site-beta", "test-site-gamma"])

    def test_skipped_have_reasons(self):
        reasons = {k.slug: k.reason for k in self.skipped}
        self.assertIn("not published", reasons["test-site-draft"])
        self.assertIn("verified", reasons["test-site-unverified"])

    def test_media_needs_author_and_licence(self):
        alpha = next(s for s in self.sites if s.slug == "test-site-alpha")
        self.assertEqual([m["path"] for m in alpha.media], ["/images/test-site-alpha/a-hero.jpg"])

    def test_taxon_slug_is_ascii_and_stable(self):
        self.assertEqual(taxon_slug("x", "Alpha Province"), "alpha-province")
        a = taxon_slug("\u0641\u0627\u0631\u0633", None)
        self.assertRegex(a, r"^p-[0-9a-f]{8}$")
        self.assertEqual(a, taxon_slug("\u0641\u0627\u0631\u0633", None))

    def test_english_taxon_name_falls_back_to_persian_not_invented(self):
        gamma = next(s for s in self.sites if s.slug == "test-site-gamma")
        self.assertEqual(gamma.province.en, "Beta Province")
        beta = next(s for s in self.sites if s.slug == "test-site-beta")
        self.assertEqual(beta.province.en, "Alpha Province")

    def test_real_repository_content_has_nothing_published_yet(self):
        sites, skipped = load_all(ROOT / "content")
        self.assertEqual(sites, [])  # fails (on purpose) the day a work is published: update the API tests then
        self.assertEqual(len(skipped), 10)


class Queries(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.td = synthetic_content()
        sites, _ = load_all(Path(cls.td.name))
        cls.ix = Index(sites)

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def slugs(self, r):
        return [i["slug"] for i in r["items"]]

    def test_list_default_sorted_by_name_and_paginated(self):
        r = self.ix.list_heritage()
        self.assertEqual({k: r["pagination"][k] for k in ("page", "page_size", "total", "total_pages", "has_next", "has_prev")},
                         {"page": 1, "page_size": 12, "total": 3, "total_pages": 1, "has_next": False, "has_prev": False})
        self.assertEqual(self.slugs(r), ["test-site-alpha", "test-site-beta", "test-site-gamma"])
        self.assertEqual(self.slugs(self.ix.list_heritage(page=2, page_size=2)), ["test-site-gamma"])
        self.assertEqual(self.ix.list_heritage(page=9)["items"], [])

    def test_filters(self):
        self.assertEqual(self.slugs(self.ix.list_heritage(category="natural")), ["test-site-beta"])
        self.assertEqual(self.slugs(self.ix.list_heritage(province="beta-province")), ["test-site-gamma"])
        self.assertEqual(self.slugs(self.ix.list_heritage(province="alpha-province")), ["test-site-alpha", "test-site-beta"])

    def test_sort_by_year(self):
        self.assertEqual(self.slugs(self.ix.list_heritage(sort="year")), ["test-site-alpha", "test-site-gamma", "test-site-beta"])

    def test_invalid_parameters_raise(self):
        for kw in ({"category": "bogus"}, {"sort": "random"}, {"page": 0}, {"page_size": 51}):
            with self.assertRaises(QueryError):
                self.ix.list_heritage(**kw)

    def test_detail_and_not_found(self):
        d = self.ix.get_heritage("test-site-alpha")
        self.assertEqual(d["unesco_id"], 9001)
        self.assertEqual(len(d["media"]), 1)
        self.assertEqual(d["cover"]["path"], "/images/test-site-alpha/a-hero.jpg")
        self.assertNotIn("test-site-alpha", [r["slug"] for r in d["related"]])
        with self.assertRaises(NotFound):
            self.ix.get_heritage("nope")

    def test_components_only_for_serial_sites(self):
        self.assertEqual([c["slug"] for c in self.ix.components("test-site-beta")], ["test-site-beta-1", "test-site-beta-2"])
        self.assertEqual(self.ix.components("test-site-alpha"), [])
        with self.assertRaises(NotFound):
            self.ix.components("nope")

    def test_taxa_lists(self):
        self.assertEqual([t["slug"] for t in self.ix.provinces()], ["alpha-province", "beta-province"])
        self.assertEqual(len(self.ix.periods()), 1)
        self.assertEqual((self.ix.styles(), self.ix.elements()), ([], []))

    def test_map_sites_geojson_lng_lat_order(self):
        m = self.ix.map_sites("en")
        self.assertEqual(m["type"], "FeatureCollection")
        alpha = next(f for f in m["features"] if f["properties"]["slug"] == "test-site-alpha")
        self.assertEqual(alpha["geometry"]["coordinates"], [52.0, 30.0])
        self.assertEqual(alpha["properties"]["name"], "Test Site Alpha")

    def test_nearby_sorted_with_distance_and_radius(self):
        r = self.ix.nearby(52.0, 30.0, radius_km=100, limit=5)
        self.assertEqual([x["slug"] for x in r], ["test-site-alpha", "test-site-beta"])
        self.assertEqual(r[0]["distance_km"], 0.0)
        self.assertGreater(r[1]["distance_km"], 40)
        self.assertEqual(len(self.ix.nearby(52.0, 30.0, radius_km=1000, limit=1)), 1)
        with self.assertRaises(QueryError):
            self.ix.nearby(52, 30, radius_km=0)

    def test_search_arabic_letterforms_and_alef_fold(self):
        # query typed with Arabic yeh and plain alef still finds the name written with alef-madda
        r = self.ix.search("\u0627\u0644\u0641\u0627 \u0627\u0632\u0645\u0627\u064a\u0634\u064a")
        self.assertEqual(r[0]["slug"], "test-site-alpha")
        self.assertEqual(r[0]["score"], 70.0)  # two terms: title prefix (40) + word prefix (30)

    def test_search_english_prefix_other_names_and_summary(self):
        self.assertEqual(self.ix.search("test site b")[0]["slug"], "test-site-beta")
        self.assertEqual(self.ix.search("\u0642\u062f\u06cc\u0645")[0]["slug"], "test-site-alpha")  # other_names
        self.assertEqual(self.ix.search("\u062e\u0644\u0627\u0635\u0647")[0]["score"], 4.0)  # summary prefix (weight 1)

    def test_search_typo_tolerance_and_misses(self):
        self.assertEqual(self.ix.search("test site alhpa")[0]["slug"], "test-site-alpha")
        self.assertEqual(self.ix.search("zzzzzz"), [])

    def test_search_limits_and_validation(self):
        self.assertEqual(len(self.ix.search("test", limit=2)), 2)
        for q, lim in (("", 10), ("x" * 101, 10), ("test", 0), ("test", 51)):
            with self.assertRaises(QueryError):
                self.ix.search(q, limit=lim)

    def test_list_with_q_filters_and_relevance_sort(self):
        r = self.ix.list_heritage(q="test site beta", sort="relevance")
        self.assertEqual(self.slugs(r)[0], "test-site-beta")

    def test_similarity_bounds(self):
        self.assertEqual(similarity("abc", "abc"), 1.0)
        self.assertEqual(similarity("abc", "xyz"), 0.0)


if __name__ == "__main__":
    unittest.main()
