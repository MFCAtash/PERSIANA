import unittest
from pathlib import Path

from persiana_api.content import load_all
from persiana_api.seed import TABLE_ORDER, build_rows, parity, statement, uid
from tests.support import synthetic_content


class Seed(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.td = synthetic_content()
        cls.sites, _ = load_all(Path(cls.td.name))
        cls.rows = build_rows(cls.sites)

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def test_counts_and_parity_with_the_files(self):
        self.assertEqual(len(self.rows["heritage_sites"]), 3)
        self.assertEqual(parity(self.sites, self.rows), [])

    def test_ids_are_deterministic_so_a_reseed_upserts(self):
        again = build_rows(load_all(Path(self.td.name))[0])
        self.assertEqual(self.rows, again)
        self.assertEqual(uid("site", "x"), uid("site", "x"))
        self.assertNotEqual(uid("site", "x"), uid("province", "x"))

    def test_shared_taxa_and_criteria_are_stored_once(self):
        self.assertEqual(sorted(r["slug"] for r in self.rows["provinces"]), ["alpha-province", "beta-province"])
        self.assertEqual(sorted(r["code"] for r in self.rows["heritage_criteria"]), ["i", "iv"])  # three sites cite i and iv
        self.assertEqual(len(self.rows["site_criteria"]), 6)
        self.assertEqual(len(self.rows["sources"]), 1)  # the same synthetic source appears on all three sites
        self.assertEqual(len(self.rows["site_sources"]), 3)

    def test_foreign_keys_point_at_rows_that_exist(self):
        ids = {t: {r["id"] for r in self.rows[t]} for t in TABLE_ORDER}
        for r in self.rows["heritage_sites"]:
            for col, table in (("province_id", "provinces"), ("period_id", "historical_periods"), ("style_id", "architecture_styles")):
                self.assertTrue(r[col] is None or r[col] in ids[table], col)
        for r in self.rows["site_criteria"]:
            self.assertIn(r["site_id"], ids["heritage_sites"])
            self.assertIn(r["criterion_id"], ids["heritage_criteria"])
        for r in self.rows["media"] + self.rows["heritage_components"]:
            self.assertIn(r["site_id"], ids["heritage_sites"])

    def test_components_media_and_search_text(self):
        self.assertEqual([c["slug"] for c in self.rows["heritage_components"]], ["test-site-beta-1", "test-site-beta-2"])
        self.assertEqual([m["path"] for m in self.rows["media"]], ["/images/test-site-alpha/a-hero.jpg"])  # the licence-less image is not seeded
        alpha = next(r for r in self.rows["heritage_sites"] if r["slug"] == "test-site-alpha")
        self.assertIn("test site alpha", alpha["search_text"])
        self.assertIn("\u0627\u0644\u0641\u0627 \u0627\u0632\u0645\u0627\u06cc\u0634\u06cc", alpha["name_norm"])  # alef-madda folded

    def test_criterion_text_is_never_invented(self):
        self.assertTrue(all(r["text"] is None for r in self.rows["heritage_criteria"]))

    def test_parity_catches_drift(self):
        bad = {**self.rows, "heritage_sites": [{**self.rows["heritage_sites"][0], "verified": False}, *self.rows["heritage_sites"][1:]]}
        self.assertTrue(any("verified" in p for p in parity(self.sites, bad)))
        short = {**self.rows, "heritage_sites": self.rows["heritage_sites"][:2]}
        self.assertTrue(any("site count" in p for p in parity(self.sites, short)))

    def test_upsert_statements(self):
        sql = statement("heritage_sites", self.rows["heritage_sites"][0])
        self.assertTrue(sql.startswith("INSERT INTO heritage_sites ("))
        self.assertIn("ST_MakePoint(%(lng)s::float8, %(lat)s::float8)", sql)
        self.assertIn("ON CONFLICT (id) DO UPDATE SET", sql)
        self.assertNotIn("id = EXCLUDED.id", sql)
        self.assertNotIn("%(lat)s,", sql.split("VALUES")[1].split("ST_MakePoint")[0])  # lat is only used inside the point expression
        link = statement("site_criteria", self.rows["site_criteria"][0])
        self.assertIn("ON CONFLICT (site_id, criterion_id) DO NOTHING", link)
        self.assertNotIn("(id", link.split("VALUES")[0])  # link tables have no id column


if __name__ == "__main__":
    unittest.main()
