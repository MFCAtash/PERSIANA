"""Runs ONLY against a real PostgreSQL+PostGIS server (skipped otherwise, e.g. in the environment where this was written):
    PERSIANA_TEST_DATABASE_URL=postgresql://user:pass@localhost/persiana_test python -m unittest tests.test_db_integration
Use an EMPTY throw-away database: the test creates the schema and drops it again."""
import os
import unittest
from pathlib import Path

from persiana_api.content import load_all
from persiana_api.dbutil import statements
from persiana_api.seed import build_rows, sync
from tests.support import synthetic_content

URL = os.environ.get("PERSIANA_TEST_DATABASE_URL")
SCHEMA = (Path(__file__).resolve().parents[1] / "db" / "schema.sql").read_text(encoding="utf-8")


@unittest.skipUnless(URL, "set PERSIANA_TEST_DATABASE_URL to run against PostgreSQL")
class Database(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        import psycopg

        cls.conn = psycopg.connect(URL, autocommit=True)
        for stmt in statements(SCHEMA):
            cls.conn.execute(stmt)
        cls.td = synthetic_content()
        cls.sites = load_all(Path(cls.td.name))[0]

    @classmethod
    def tearDownClass(cls):
        for t in ("fact_notes site_sources sources media element_sites heritage_components site_criteria heritage_sites articles heritage_criteria "
                  "architectural_elements architecture_styles historical_periods provinces").split():
            cls.conn.execute(f"DROP TABLE IF EXISTS {t} CASCADE")
        for t in ("media_type_t", "fact_kind_t", "confidence_t", "status_t", "category_t"):
            cls.conn.execute(f"DROP TYPE IF EXISTS {t} CASCADE")
        cls.conn.close()
        cls.td.cleanup()

    def count(self, table):
        return self.conn.execute(f"SELECT count(*) FROM {table}").fetchone()[0]

    def test_1_seed_matches_the_files_and_is_idempotent(self):
        rows = build_rows(self.sites)
        sync(self.conn, rows)
        self.assertEqual(self.count("heritage_sites"), 3)
        self.assertEqual(self.count("provinces"), 2)
        sync(self.conn, rows)  # second run: same ids -> upsert, no duplicates
        self.assertEqual(self.count("heritage_sites"), 3)
        self.assertEqual(self.count("site_criteria"), 6)

    def test_2_removing_a_work_from_the_files_removes_its_rows(self):
        sync(self.conn, build_rows(self.sites[:2]))
        self.assertEqual(self.count("heritage_sites"), 2)
        sync(self.conn, build_rows(self.sites))
        self.assertEqual(self.count("heritage_sites"), 3)

    def test_3_postgis_distance_agrees_with_the_python_reference(self):
        from persiana_api.geo import haversine_km

        km = self.conn.execute("""SELECT ST_Distance(a.point, b.point) / 1000 FROM heritage_sites a, heritage_sites b
                                  WHERE a.slug = 'test-site-alpha' AND b.slug = 'test-site-beta'""").fetchone()[0]
        self.assertAlmostEqual(float(km), haversine_km(52.0, 30.0, 52.5, 30.4), delta=0.5)  # geography uses the WGS84 spheroid, haversine a sphere

    def test_4_published_must_be_verified(self):
        import psycopg

        with self.assertRaises(psycopg.errors.CheckViolation):
            self.conn.execute("UPDATE heritage_sites SET verified = false WHERE slug = 'test-site-alpha'")

    def test_5_trigram_and_fulltext_indexes_answer(self):
        hit = self.conn.execute("SELECT slug FROM heritage_sites WHERE search_vector @@ plainto_tsquery('simple', 'alpha')").fetchall()
        self.assertEqual([h[0] for h in hit], ["test-site-alpha"])
        fuzzy = self.conn.execute("SELECT slug FROM heritage_sites WHERE name_norm % 'test site alhpa' ORDER BY similarity(name_norm, 'test site alhpa') DESC LIMIT 1").fetchone()
        self.assertEqual(fuzzy[0], "test-site-alpha")


if __name__ == "__main__":
    unittest.main()
