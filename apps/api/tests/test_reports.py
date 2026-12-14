"""Monitoring storage + aggregation (docs/MONITORING.fa.md): pure, no database and no fastapi needed.

The sinks are exercised on a temp directory; the PostgreSQL sink is only built/checked statically
(constructing it imports psycopg lazily, so this runs without a driver).
"""
import contextlib
import io
import json
import tempfile
import unittest
from pathlib import Path

from persiana_api import reports
from persiana_api.queries import VITAL_METRICS
from persiana_api.reports import (
    JsonlReportSink,
    NullReportSink,
    PostgresReportSink,
    build_sink,
    percentile,
    read_jsonl,
    summarize,
)
from persiana_api.settings import Settings


def _vitals(path="/fa/", **metrics):
    return {"type": "vitals", "path": path, "metrics": metrics}


class NullSink(unittest.TestCase):
    def test_records_nothing(self):
        sink = NullReportSink()
        self.assertEqual(sink.kind, "none")
        sink.record(_vitals(lcp=1))  # must not raise
        sink.close()


class JsonlSink(unittest.TestCase):
    def setUp(self):
        self.dir = tempfile.TemporaryDirectory()
        self.path = Path(self.dir.name) / "nested" / "vitals.jsonl"

    def tearDown(self):
        self.dir.cleanup()

    def test_appends_one_compact_line_per_report_and_round_trips(self):
        sink = JsonlReportSink(self.path)
        self.assertEqual(sink.kind, "jsonl")
        sink.record(_vitals(path="/fa/", lcp=1200))
        sink.record({"type": "error", "path": "/en/", "message": "boom"})
        lines = self.path.read_text(encoding="utf-8").splitlines()
        self.assertEqual(len(lines), 2)
        self.assertNotIn(": ", lines[0])  # compact separators
        self.assertEqual(read_jsonl(self.path), [_vitals(path="/fa/", lcp=1200), {"type": "error", "path": "/en/", "message": "boom"}])

    def test_creates_missing_parent_directories(self):
        JsonlReportSink(self.path).record(_vitals(lcp=1))
        self.assertTrue(self.path.exists())

    def test_rotates_by_size_and_caps_kept_files(self):
        sink = JsonlReportSink(self.path, max_bytes=120, keep_files=2)
        for i in range(20):
            sink.record(_vitals(path="/fa/", lcp=i))
        self.assertTrue(self.path.exists())
        self.assertTrue(Path(f"{self.path}.1").exists())
        self.assertTrue(Path(f"{self.path}.2").exists())
        self.assertFalse(Path(f"{self.path}.3").exists())  # keep_files=2 → no third rotation

    def test_keep_files_zero_never_leaves_a_rotation_behind(self):
        sink = JsonlReportSink(self.path, max_bytes=1, keep_files=0)
        for i in range(3):
            sink.record(_vitals(path="/fa/", lcp=i))
        self.assertFalse(Path(f"{self.path}.1").exists())
        self.assertEqual(len([ln for ln in self.path.read_text(encoding="utf-8").splitlines() if ln]), 1)


class BuildSink(unittest.TestCase):
    def test_default_is_off(self):
        self.assertIsInstance(build_sink(Settings()), NullReportSink)

    def test_jsonl_selects_the_file_sink(self):
        sink = build_sink(Settings(reports_sink="jsonl", reports_path=Path("x/y.jsonl"), reports_max_bytes=7, reports_keep_files=3))
        self.assertIsInstance(sink, JsonlReportSink)
        self.assertEqual(str(sink.path).replace("\\", "/"), "x/y.jsonl")

    def test_postgres_without_a_url_falls_back_to_null(self):
        self.assertIsInstance(build_sink(Settings(reports_sink="postgres", database_url=None)), NullReportSink)

    def test_unknown_sink_falls_back_to_null(self):
        self.assertIsInstance(build_sink(Settings(reports_sink="kafka")), NullReportSink)


class ReadJsonl(unittest.TestCase):
    def test_missing_file_is_empty(self):
        self.assertEqual(read_jsonl("does/not/exist.jsonl"), [])

    def test_skips_blank_and_corrupt_lines(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "r.jsonl"
            p.write_text('{"type":"vitals","path":"/fa/","metrics":{"lcp":1}}\n\nnot json\n[1,2]\n{"type":"error","path":"/en/","message":"x"}\n', encoding="utf-8")
            self.assertEqual([r["type"] for r in read_jsonl(p)], ["vitals", "error"])


class Percentile(unittest.TestCase):
    def test_single_value_is_itself(self):
        self.assertEqual(percentile([5], 90), 5)

    def test_linear_interpolation(self):
        self.assertEqual(percentile([0, 10], 50), 5.0)
        self.assertEqual(percentile([0, 10, 20, 30], 75), 22.5)

    def test_out_of_range_is_clamped_to_the_data(self):
        self.assertEqual(percentile([1, 2, 3], -10), 1)
        self.assertEqual(percentile([1, 2, 3], 200), 3)

    def test_empty_raises(self):
        with self.assertRaises(ValueError):
            percentile([], 50)


class Summarize(unittest.TestCase):
    def test_empty_input(self):
        out = summarize([])
        self.assertEqual(out["totals"], {"reports": 0, "vitals": 0, "errors": 0, "paths": 0})
        self.assertEqual(out["overall"], {})
        self.assertEqual(out["paths"], {})

    def test_counts_metrics_and_percentiles_per_path(self):
        reports_in = [
            _vitals(path="/fa/", lcp=1000, cls=0.05),
            _vitals(path="/fa/", lcp=3000),
            _vitals(path="/en/", lcp=2000),
            {"type": "error", "path": "/fa/", "message": "boom"},
        ]
        out = summarize(reports_in)
        self.assertEqual(out["totals"], {"reports": 4, "vitals": 3, "errors": 1, "paths": 2})
        fa = out["paths"]["/fa/"]
        self.assertEqual((fa["reports"], fa["vitals"], fa["errors"]), (3, 2, 1))
        self.assertEqual(fa["metrics"]["lcp"]["n"], 2)
        self.assertEqual(fa["metrics"]["lcp"]["p50"], 2000)  # 1000 and 3000
        self.assertEqual(fa["metrics"]["cls"]["n"], 1)
        self.assertEqual(out["paths"]["/en/"]["metrics"]["lcp"]["p95"], 2000)
        self.assertEqual(out["overall"]["lcp"]["n"], 3)

    def test_accepts_database_row_shape_and_ignores_noise(self):
        rows = [
            {"kind": "vitals", "path": "/fa/", "metrics": {"lcp": 500, "bogus": 9, "cls": True}},  # bogus/bool dropped
            "not a dict",
            {"kind": "error", "path": "/fa/", "message": "x"},
        ]
        out = summarize(rows)
        self.assertEqual(out["totals"], {"reports": 2, "vitals": 1, "errors": 1, "paths": 1})
        self.assertEqual(out["paths"]["/fa/"]["metrics"]["lcp"], {"n": 1, "p50": 500, "p75": 500, "p95": 500})
        self.assertNotIn("cls", out["paths"]["/fa/"]["metrics"])
        self.assertNotIn("bogus", out["paths"]["/fa/"]["metrics"])


class StaticChecks(unittest.TestCase):
    def test_metric_names_agree_with_the_validator(self):
        self.assertEqual(tuple(VITAL_METRICS), reports.METRIC_NAMES)

    def test_insert_and_prune_target_the_monitoring_table(self):
        self.assertIn("INSERT INTO monitoring_reports", reports._INSERT_SQL)
        self.assertIn("DELETE FROM monitoring_reports", reports._PRUNE_SQL)
        for col in ("kind", "path", "metrics", "message", "stack", "digest"):
            self.assertIn(f"%({col})s", reports._INSERT_SQL)

    def test_postgres_sink_builds_without_a_driver_import(self):
        self.assertEqual(PostgresReportSink("postgresql://x/y").kind, "postgres")

    def test_migration_sql_and_chain(self):
        migrations = Path(__file__).resolve().parents[1] / "migrations" / "versions"
        mig = (migrations / "0002_monitoring_reports.py").read_text(encoding="utf-8")
        self.assertIn('revision = "0002"', mig)
        self.assertIn('down_revision = "0001"', mig)
        compile(mig, "0002", "exec")
        sql = (Path(__file__).resolve().parents[1] / "db" / "monitoring.sql").read_text(encoding="utf-8")
        self.assertIn("CREATE TABLE monitoring_reports", sql)
        self.assertEqual(sql.count("CREATE TABLE"), 1)
        self.assertEqual(sql.count("CREATE INDEX"), 2)


class Cli(unittest.TestCase):
    def test_rollup_json_from_a_file(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "v.jsonl"
            JsonlReportSink(p).record(_vitals(path="/fa/", lcp=1500, cls=0.02))
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc = reports.main(["rollup", "--jsonl", str(p), "--json"])
            self.assertEqual(rc, 0)
            self.assertEqual(json.loads(buf.getvalue())["totals"]["vitals"], 1)

    def test_rollup_human_table(self):
        with tempfile.TemporaryDirectory() as d:
            p = Path(d) / "v.jsonl"
            JsonlReportSink(p).record(_vitals(path="/fa/", lcp=1500))
            buf = io.StringIO()
            with contextlib.redirect_stdout(buf):
                rc = reports.main(["rollup", "--jsonl", str(p)])
            self.assertEqual(rc, 0)
            self.assertIn("/fa/", buf.getvalue())
            self.assertIn("lcp", buf.getvalue())

    def test_prune_without_a_database_url_is_a_usage_error(self):
        buf = io.StringIO()
        with contextlib.redirect_stderr(buf):
            rc = reports.main(["prune"])
        self.assertEqual(rc, 2)


if __name__ == "__main__":
    unittest.main()
