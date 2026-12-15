"""Storage and aggregation for monitoring reports (`POST /api/v1/vitals`, docs/MONITORING.fa.md).

The ingest route validates a report (`queries.validate_report`) and hands it to a **sink**. Storage
is opt-in and **off by default** (`PERSIANA_REPORTS_SINK=none`): with no sink the report is only
logged, exactly as before — nothing is collected unless the operator asks for it (the same
fail-closed rule the browser side follows).

One `ReportSink` interface, three implementations:

  * `NullReportSink`     — default; stores nothing (the structured log line is the sink).
  * `JsonlReportSink`    — append-only JSON Lines file with size rotation; the dependency-free default.
  * `PostgresReportSink` — rows in `monitoring_reports` (migration 0002), used when the API already
                           talks to PostgreSQL.

`build_sink(settings)` chooses one with the same fail-soft rule as `build_repository`: a database
that cannot be reached logs a warning and falls back to `NullReportSink`, so the beacon is never
broken by telemetry infrastructure.

Aggregation is a **pure** function over stored reports (`summarize`): counts and the p50/p75/p95 of
each metric per path and overall. `read_jsonl` reads a file back; `python -m persiana_api.reports`
prints the roll-up (`rollup`) or enforces retention on the database sink (`prune`).
"""
from __future__ import annotations

import argparse
import json
import logging
import math
import sys
import threading
from collections.abc import Iterable
from pathlib import Path
from typing import Any, Protocol, runtime_checkable

from .settings import Settings

log = logging.getLogger("persiana.monitoring")

# The metric names `queries.validate_report` accepts. Kept here too so aggregation filters to the
# same set; `tests/test_reports.py` asserts they agree.
METRIC_NAMES = ("ttfb", "fcp", "lcp", "cls", "inp")
PERCENTILES = (50, 75, 95)
DEFAULT_MAX_BYTES = 5 * 1024 * 1024  # rotate a JSONL file at ~5 MB
DEFAULT_KEEP_FILES = 5


# ---- the write surface --------------------------------------------------------------------------
@runtime_checkable
class ReportSink(Protocol):
    """Where a validated report goes. `record` must never raise into the request (the caller guards)."""

    kind: str

    def record(self, report: dict[str, Any]) -> None: ...

    def close(self) -> None: ...


class NullReportSink:
    """Default: keep nothing. The route already logs the report under the `persiana.monitoring` logger."""

    kind = "none"

    def record(self, report: dict[str, Any]) -> None:
        return None

    def close(self) -> None:
        return None


class JsonlReportSink:
    """Append one compact JSON object per line. Rotates by size so disk use is bounded without a cron.

    `vitals.jsonl` is the live file; the most recent rotations are `vitals.jsonl.1` … `vitals.jsonl.<keep_files>`.
    Thread-safe (one lock): uvicorn can answer several beacons at once.
    """

    kind = "jsonl"

    def __init__(self, path: Path | str, *, max_bytes: int = DEFAULT_MAX_BYTES, keep_files: int = DEFAULT_KEEP_FILES) -> None:
        self.path = Path(path)
        self._max = max(0, int(max_bytes))
        self._keep = max(0, int(keep_files))
        self._lock = threading.Lock()

    def record(self, report: dict[str, Any]) -> None:
        line = json.dumps(report, ensure_ascii=False, separators=(",", ":")) + "\n"
        size = len(line.encode("utf-8"))
        with self._lock:
            self.path.parent.mkdir(parents=True, exist_ok=True)
            if self._max and self.path.exists() and self.path.stat().st_size + size > self._max:
                self._rotate()
            with self.path.open("a", encoding="utf-8") as fh:
                fh.write(line)

    def _rotate(self) -> None:
        """`path` -> `.1` -> `.2` … dropping anything past `keep_files` (or the file itself when keep=0)."""
        base = self.path
        if self._keep <= 0:
            base.unlink(missing_ok=True)
            return
        Path(f"{base}.{self._keep}").unlink(missing_ok=True)
        for i in range(self._keep - 1, 0, -1):
            src = Path(f"{base}.{i}")
            if src.exists():
                src.replace(Path(f"{base}.{i + 1}"))
        if base.exists():
            base.replace(Path(f"{base}.1"))

    def close(self) -> None:
        return None


# The single INSERT. `%(metrics)s::jsonb` receives a JSON *string*; the rest are plain columns.
_INSERT_SQL = (
    "INSERT INTO monitoring_reports (kind, path, metrics, message, stack, digest) "
    "VALUES (%(kind)s, %(path)s, %(metrics)s::jsonb, %(message)s, %(stack)s, %(digest)s)"
)
_PRUNE_SQL = "DELETE FROM monitoring_reports WHERE id NOT IN (SELECT id FROM monitoring_reports ORDER BY id DESC LIMIT %s)"


class PostgresReportSink:
    """Rows in `monitoring_reports` via a small psycopg pool (opened lazily, so importing this module needs no psycopg)."""

    kind = "postgres"

    def __init__(self, dsn: str, *, pool_size: int = 1) -> None:
        self._dsn = dsn
        self._pool_size = max(1, pool_size)
        self._pool: Any = None

    def _get_pool(self) -> Any:
        if self._pool is None:
            from psycopg.rows import dict_row
            from psycopg_pool import ConnectionPool

            pool = ConnectionPool(self._dsn, min_size=0, max_size=self._pool_size, open=False, timeout=10, kwargs={"row_factory": dict_row})
            pool.open(wait=True, timeout=10)
            self._pool = pool
        return self._pool

    def probe(self) -> None:
        """Open the pool and prove the server answers (build_sink falls back to Null on any failure)."""
        with self._get_pool().connection() as conn:
            conn.execute("SELECT 1")

    def record(self, report: dict[str, Any]) -> None:
        params = {
            "kind": report.get("type"),
            "path": report.get("path"),
            "metrics": json.dumps(report.get("metrics") or {}, ensure_ascii=False, separators=(",", ":")),
            "message": report.get("message"),
            "stack": report.get("stack"),
            "digest": report.get("digest"),
        }
        with self._get_pool().connection() as conn:
            conn.execute(_INSERT_SQL, params)

    def prune(self, keep: int) -> int:
        """Keep the newest `keep` rows, delete the rest. Returns the deleted count. Retention on demand."""
        with self._get_pool().connection() as conn:
            cur = conn.execute(_PRUNE_SQL, (max(0, int(keep)),))
            return max(0, cur.rowcount)

    def close(self) -> None:
        if self._pool is not None:
            self._pool.close()
            self._pool = None


def build_sink(settings: Settings) -> ReportSink:
    """`jsonl`/`postgres` when configured AND usable, otherwise `NullReportSink`. The fallback is logged, never silent."""
    choice = (settings.reports_sink or "none").strip().lower()
    if choice == "jsonl":
        log.info("monitoring sink: jsonl (%s)", settings.reports_path)
        return JsonlReportSink(settings.reports_path, max_bytes=settings.reports_max_bytes, keep_files=settings.reports_keep_files)
    if choice == "postgres":
        if not settings.database_url:
            log.warning("PERSIANA_REPORTS_SINK=postgres but PERSIANA_DATABASE_URL is unset; reports will only be logged")
        else:
            try:
                sink = PostgresReportSink(settings.database_url, pool_size=settings.reports_pool_size)
                sink.probe()  # opens the pool and runs SELECT 1
                log.info("monitoring sink: postgres")
                return sink
            except Exception as exc:  # noqa: BLE001 - any failure means "cannot store now"
                log.warning("postgres report sink unavailable (%s: %s); reports will only be logged", type(exc).__name__, exc)
    elif choice not in ("none", ""):
        log.warning("unknown PERSIANA_REPORTS_SINK=%r (expected none|jsonl|postgres); reports will only be logged", choice)
    return NullReportSink()


# ---- reading and aggregation (pure; no I/O beyond reading the file) -----------------------------
def read_jsonl(path: Path | str) -> list[dict[str, Any]]:
    """Every report in a JSONL file. Blank lines are skipped; an unreadable/corrupt line is skipped, not fatal."""
    p = Path(path)
    if not p.exists():
        return []
    reports: list[dict[str, Any]] = []
    for line in p.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            obj = json.loads(line)
        except ValueError:
            continue
        if isinstance(obj, dict):
            reports.append(obj)
    return reports


def percentile(values: Iterable[float], p: float) -> float:
    """Linear-interpolation percentile (the "inclusive" method, like NumPy's default). `p` in [0, 100]."""
    xs = sorted(float(v) for v in values)
    if not xs:
        raise ValueError("percentile of an empty sequence")
    if len(xs) == 1:
        return xs[0]
    rank = (max(0.0, min(100.0, p)) / 100.0) * (len(xs) - 1)
    lo = math.floor(rank)
    hi = math.ceil(rank)
    if lo == hi:
        return xs[lo]
    return xs[lo] + (xs[hi] - xs[lo]) * (rank - lo)


def _round(value: float) -> float:
    return round(value, 3)


def _metric_block(values: dict[str, list[float]], percentiles: tuple[int, ...]) -> dict[str, Any]:
    return {name: {"n": len(vals), **{f"p{p}": _round(percentile(vals, p)) for p in percentiles}} for name, vals in values.items() if vals}


def summarize(reports: Iterable[dict[str, Any]], *, metrics: Iterable[str] = METRIC_NAMES, percentiles: Iterable[int] = PERCENTILES) -> dict[str, Any]:
    """Counts and per-metric percentiles, per path and overall. Pure: the same input always gives the same output.

    Accepts the stored shape (`{"type": "vitals"|"error", ...}`, as JSONL keeps it) and the database row
    shape (`{"kind": ..., "metrics": ...}`), so it can summarise either source.
    """
    wanted = tuple(metrics)
    pcts = tuple(sorted({int(p) for p in percentiles}))
    paths: dict[str, dict[str, Any]] = {}
    total = {"reports": 0, "vitals": 0, "errors": 0}
    overall_values: dict[str, list[float]] = {m: [] for m in wanted}
    for report in reports:
        if not isinstance(report, dict):
            continue
        kind = report.get("type") or report.get("kind") or "unknown"
        path = report.get("path") or ""
        bucket = paths.setdefault(path, {"reports": 0, "vitals": 0, "errors": 0, "metrics": {m: [] for m in wanted}})
        bucket["reports"] += 1
        total["reports"] += 1
        if kind == "vitals":
            bucket["vitals"] += 1
            total["vitals"] += 1
            for name, value in (report.get("metrics") or {}).items():
                if name in bucket["metrics"] and isinstance(value, (int, float)) and not isinstance(value, bool):
                    bucket["metrics"][name].append(float(value))
                    overall_values[name].append(float(value))
        elif kind == "error":
            bucket["errors"] += 1
            total["errors"] += 1
    return {
        "totals": {**total, "paths": len(paths)},
        "percentiles": list(pcts),
        "overall": _metric_block(overall_values, pcts),
        "paths": {path: {"reports": b["reports"], "vitals": b["vitals"], "errors": b["errors"], "metrics": _metric_block(b["metrics"], pcts)}
                  for path, b in sorted(paths.items())},
    }


# ---- CLI: python -m persiana_api.reports rollup|prune -------------------------------------------
def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sub = ap.add_subparsers(dest="cmd", required=True)
    rollup = sub.add_parser("rollup", help="summarise a JSONL report file (or --database-url rows)")
    rollup.add_argument("--jsonl", type=Path, default=Settings().reports_path, help="JSONL report file (default PERSIANA_REPORTS_PATH)")
    rollup.add_argument("--database-url", help="read rows from PostgreSQL instead of a JSONL file")
    rollup.add_argument("--json", action="store_true", help="print raw JSON instead of the human table")
    prune = sub.add_parser("prune", help="keep only the newest N rows in monitoring_reports (PostgreSQL)")
    prune.add_argument("--database-url", default=Settings().database_url, help="PostgreSQL URL (default PERSIANA_DATABASE_URL)")
    prune.add_argument("--keep", type=int, default=10000, help="rows to keep (default 10000)")
    args = ap.parse_args(argv)

    reports: list[dict[str, Any]]
    if args.cmd == "prune":
        if not args.database_url:
            print("prune needs --database-url (or PERSIANA_DATABASE_URL)", file=sys.stderr)
            return 2
        sink = PostgresReportSink(args.database_url)
        removed = sink.prune(args.keep)
        sink.close()
        print(f"pruned {removed} row(s); kept the newest {max(0, args.keep)}")
        return 0

    if args.database_url:
        reports = _read_postgres(args.database_url)
    else:
        reports = read_jsonl(args.jsonl)
    summary = summarize(reports)
    if args.json:
        print(json.dumps(summary, ensure_ascii=False, indent=2))
        return 0
    _print_summary(summary)
    return 0


def _read_postgres(dsn: str) -> list[dict[str, Any]]:
    from psycopg.rows import dict_row
    from psycopg_pool import ConnectionPool

    pool = ConnectionPool(dsn, min_size=0, max_size=1, open=False, timeout=10, kwargs={"row_factory": dict_row})
    try:
        pool.open(wait=True, timeout=10)
        with pool.connection() as conn:
            rows = conn.execute("SELECT kind, path, metrics, message, stack, digest FROM monitoring_reports ORDER BY id").fetchall()
    finally:
        pool.close()
    return list(rows)


def _print_summary(summary: dict[str, Any]) -> None:
    t = summary["totals"]
    print(f"{t['reports']} report(s) across {t['paths']} path(s): {t['vitals']} vitals, {t['errors']} error(s); percentiles {summary['percentiles']}")
    for path, block in summary["paths"].items():
        parts = [f"{name} p50={stats.get('p50')} p95={stats.get('p95')}" for name, stats in block["metrics"].items()]
        print(f"  {path or '<unknown>'} ({block['reports']}) " + (", ".join(parts) if parts else "no vitals"))


if __name__ == "__main__":
    raise SystemExit(main())
