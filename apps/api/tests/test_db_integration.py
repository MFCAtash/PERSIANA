"""Runs ONLY against a real PostgreSQL+PostGIS server (skipped when PERSIANA_TEST_DATABASE_URL is unset):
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
        for t in ["fact_notes", "site_sources", "sources", "media", "element_sites", "heritage_components", "site_criteria", "heritage_sites", "articles", "heritage_criteria", "architectural_elements", "architecture_styles", "historical_periods", "provinces"]:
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
        # search_text now includes province/period so the SQL candidate net covers every exact hit
        # of the shared ranking; both alpha and beta are in "Alpha Province".
        hit = self.conn.execute("SELECT slug FROM heritage_sites WHERE search_vector @@ plainto_tsquery('simple', 'alpha') ORDER BY slug").fetchall()
        self.assertEqual([h[0] for h in hit], ["test-site-alpha", "test-site-beta"])
        fuzzy = self.conn.execute("SELECT slug FROM heritage_sites WHERE name_norm % 'test site alhpa' ORDER BY similarity(name_norm, 'test site alhpa') DESC LIMIT 1").fetchone()
        self.assertEqual(fuzzy[0], "test-site-alpha")

    # ---- the repository the server actually uses -----------------------------------
    def repo_and_index(self):
        from persiana_api.postgres import PostgresRepository
        from persiana_api.queries import Index

        sync(self.conn, build_rows(self.sites))  # a clean, full seed for the read comparisons below
        repo = PostgresRepository(URL, ttl_seconds=0)  # ttl 0: always re-read
        self.addCleanup(repo.close)
        return repo, Index(self.sites)

    def test_6_every_read_shape_matches_the_file_index(self):
        repo, ix = self.repo_and_index()
        self.assertEqual(repo.health(), ix.health())
        self.assertEqual(repo.provinces(), ix.provinces())
        self.assertEqual(repo.periods(), ix.periods())
        self.assertEqual(repo.styles(), ix.styles())
        self.assertEqual(repo.elements(), ix.elements())
        self.assertEqual(repo.map_sites("fa"), ix.map_sites("fa"))
        for slug in [s.slug for s in self.sites]:
            self.assertEqual(repo.get_heritage(slug), ix.get_heritage(slug), slug)
            self.assertEqual(repo.components(slug), ix.components(slug), slug)

    def test_7_search_and_list_match_the_file_index(self):
        repo, ix = self.repo_and_index()
        for q in ("\u0622\u0644\u0641\u0627", "alpha", "\u0628\u062a\u0627", "\u062a\u0633\u062a",
                  "\u0627\u0633\u062a\u0627\u0646 \u0622\u0644\u0641\u0627", "\u062f\u0648\u0631\u0647 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc",
                  "test site alhpa"):  # the last one has no exact hit: exercises the full-index fuzzy fallback
            self.assertEqual(repo.search(q), ix.search(q), q)
        self.assertEqual(repo.list_heritage(q="alpha"), ix.list_heritage(q="alpha"))
        self.assertEqual(repo.list_heritage(category="natural"), ix.list_heritage(category="natural"))
        self.assertEqual(repo.list_heritage(sort="year", page_size=2), ix.list_heritage(sort="year", page_size=2))

    def test_8_nearby_matches_the_python_reference(self):
        from persiana_api.geo import haversine_km

        repo, _ = self.repo_and_index()
        got = repo.nearby(52.0, 30.0, radius_km=100)
        self.assertEqual([x["slug"] for x in got], ["test-site-alpha", "test-site-beta"])
        want = haversine_km(52.0, 30.0, 52.5, 30.4)
        self.assertAlmostEqual(got[1]["distance_km"], round(want, 1), delta=0.5)  # geography spheroid vs haversine sphere

    def test_9_nul_bytes_match_the_file_index_and_never_reach_postgres(self):
        # PostgreSQL text parameters reject 0x00 (psycopg DataError -> HTTP 500), so normalization strips it first.
        from persiana_api.queries import QueryError

        repo, ix = self.repo_and_index()
        self.assertEqual(repo.search("a\x00b"), ix.search("a\x00b"))
        self.assertEqual(repo.list_heritage(q="\x00"), ix.list_heritage(q="\x00"))  # list filter: no query, not an error
        with self.assertRaises(QueryError):
            ix.search("\x00")
        with self.assertRaises(QueryError):
            repo.search("\x00")

    def test_10_postgres_report_sink_records_aggregates_and_prunes(self):
        from persiana_api.reports import PostgresReportSink, _read_postgres, summarize

        monitoring_sql = (Path(__file__).resolve().parents[1] / "db" / "monitoring.sql").read_text(encoding="utf-8")
        for stmt in statements(monitoring_sql):
            self.conn.execute(stmt)
        try:
            sink = PostgresReportSink(URL)
            self.addCleanup(sink.close)
            sink.probe()
            sink.record({"type": "vitals", "path": "/fa/", "metrics": {"lcp": 1800, "cls": 0.02}})
            sink.record({"type": "vitals", "path": "/fa/", "metrics": {"lcp": 2200, "cls": 0.01}})
            sink.record({"type": "error", "path": "/fa/works/", "message": "boom"})
            self.assertEqual(self.count("monitoring_reports"), 3)
            summary = summarize(_read_postgres(URL))
            self.assertEqual(summary["totals"], {"reports": 3, "vitals": 2, "errors": 1, "paths": 2})
            self.assertEqual(summary["paths"]["/fa/"]["metrics"]["lcp"]["n"], 2)
            self.assertEqual(sink.prune(2), 1)
            self.assertEqual(self.count("monitoring_reports"), 2)
        finally:
            self.conn.execute("DROP TABLE IF EXISTS monitoring_reports CASCADE")


if __name__ == "__main__":
    unittest.main()
