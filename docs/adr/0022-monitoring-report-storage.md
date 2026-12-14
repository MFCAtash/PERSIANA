# ADR-0022: Monitoring reports get an opt-in sink (JSONL by default, PostgreSQL by choice) and a pure roll-up
Status: accepted · Date: 2026-12-15 · Phase 8 (backend) / Phase 7 (monitoring)
## Context
`POST /api/v1/vitals` validated a Web Vitals or client-error report and wrote one structured log line, but stored nothing (`docs/MONITORING.fa.md` §۱: "ذخیره‌سازی دیتابیسی در این پایه نیست"). The single allowed write of an otherwise read-only API was therefore evidence-free: an operator could see reports in the log stream and nothing else — no retention, no totals, no percentiles. The monitoring design is **opt-in and fail-closed** on the browser side (no endpoint ⇒ nothing is collected); storage on the server side should follow the same rule rather than start collecting the moment the API is deployed.
## Decision
Add a storage layer behind one interface, off by default, plus a pure aggregation function.
1. **`ReportSink` interface, three implementations** (`persiana_api/reports.py`), mirroring the `Repository` pattern (ADR-0001/0018):
   - `NullReportSink` — the default. Stores nothing; the `persiana.monitoring` log line stays the only trace. `PERSIANA_REPORTS_SINK=none`.
   - `JsonlReportSink` — append-only JSON Lines file (`PERSIANA_REPORTS_PATH`, default `<repo>/var/reports/vitals.jsonl`), one compact report per line, **size-rotated** (`PERSIANA_REPORTS_MAX_BYTES`, default 5 MB; `PERSIANA_REPORTS_KEEP_FILES`, default 5) so disk use is bounded with no cron. The dependency-free default when storage is wanted.
   - `PostgresReportSink` — rows in a new `monitoring_reports` table (migration `0002`, `db/monitoring.sql`). Used when the API already talks to PostgreSQL.
2. **`build_sink(settings)`** chooses one with the same fail-soft rule as `build_repository`: `postgres` with no URL, an unreachable database, or an unknown value logs a warning and falls back to `NullReportSink`. Telemetry infrastructure never breaks the beacon: a sink that raises during `record()` is caught and logged, and the route still returns `202`.
3. **The monitoring table is not part of the content schema.** `db/schema.sql` / `docs/data-model.md` stay the derived index of `content/` (ADR-0001); `monitoring_reports` is operational telemetry and lives in its own migration, so `test_schema_lint` and the seed are untouched.
4. **Aggregation is pure** (`summarize`): counts (reports / vitals / errors / paths) and the p50/p75/p95 of each vitals metric, per path and overall. It reads either the stored shape (`{"type": ...}`, what JSONL keeps) or the row shape (`{"kind": ...}`), so one function serves both sinks. `python -m persiana_api.reports rollup` prints it (`--json` for machine output); `… prune` trims the database sink.
5. **No new HTTP route.** The read side is a CLI, not an endpoint: the API stays read-only-plus-one-POST, monitoring data is not exposed to the public, and no admin-auth surface is introduced before the host is chosen.
## Alternatives considered
- **Store unconditionally once the API is deployed.** Rejected: it would collect data the operator did not ask for and contradict the browser-side opt-in and the privacy page ("هیچ ردیابی‌ای نداریم").
- **A `GET /api/v1/vitals/summary` endpoint.** Rejected for now: it exposes telemetry publicly or needs an auth scheme that does not exist yet, and it grows the API surface the read-only contract test guards. A CLI gives the same numbers without either.
- **A hosted APM/SaaS sink.** Rejected for the same reason the RUM client has no library: a third party, a script/connect-src change and a data-processor question for a ten-work pilot.
- **Log-only forever.** Rejected: it makes Web Vitals unactionable — the exact gap this closes.
## Consequences (positive / negative / risks)
- Positive: an operator can turn on durable, queryable Web Vitals with one env var and no dependency; JSONL rotation keeps disk bounded; the database sink reuses the existing pool story; the roll-up is deterministic and unit-tested without a database; the API surface is unchanged.
- Negative: two storage backends to keep honest (the same property `Repository` already has). The database path cannot be exercised locally (no local PostgreSQL+PostGIS), so its SQL runs in CI like the rest of phase 8 — recorded as open.
- Risk: an operator could set `PERSIANA_REPORTS_SINK=jsonl` and forget the file; rotation bounds this, and `var/` is git-ignored. A high-traffic site would want the database sink plus `prune`.
## Verification (how we will know it works)
- Unit (`tests/test_reports.py`): both file sinks append/round-trip, rotation keeps at most `keep_files`, `keep=0` never leaves a rotation; `build_sink` picks each backend and falls back on postgres-without-URL/unknown values; `summarize` counts and percentiles (per path and overall), accepts the row shape, drops unknown/bool metrics; `percentile` interpolates and clamps; the migration compiles and its SQL creates exactly one table with two indexes.
- HTTP (`tests/test_monitoring.py`): the default app carries a `NullReportSink` (stores nothing); with an explicit `JsonlReportSink` a `202` persists exactly one normalized line and a rejected report persists nothing.
- `npm run api:test` / `python3 -m pytest` green; `ruff check .` clean; contract unchanged (`api:contract`), so `test_routes_static` still sees one POST.
