# apps/api — PERSIANA read-only API (phase 8)

A FastAPI service over a **derived index of `content/`** (ADR-0001, ADR-0018). Contract: `api/openapi.yaml` (served verbatim at `/openapi.json`).

## What is verified, what is not
| Part | Status |
|---|---|
| `persiana_api/{textfa,geo,content,queries,seed(build_rows,parity,statement),dbutil}.py` | **Run and tested** (stdlib + PyYAML): outputs validated against the OpenAPI schemas, mutation-checked |
| `persiana_api/postgres.py` (`PostgresRepository`) | **Run and tested against PostgreSQL 18.7 + PostGIS 3.7.0** (`tests/test_db_integration.py`: seed idempotency, delete-removal, PostGIS distance, CHECK constraint, GIN/trigram indexes, read/search/list/nearby parity with the file index, NUL safety; skipped when `PERSIANA_TEST_DATABASE_URL` is unset). Row→`Site` parity vs the file loader is also proven without a database (`tests/test_postgres_map.py`) |
| `persiana_api/reports.py` (report sinks + roll-up) | **Run and tested**, including the PostgreSQL sink and `rollup --database-url`/`prune` against a real server (`tests/test_db_integration.py`): JSONL sink, size rotation, `summarize`/`percentile`, CLI (tests/test_reports.py) |
| `app.py`, `settings.py`, `repository.py` (FastAPI layer) | **Run and tested**: 144 pytest with dev extras and a reachable PostGIS; 134 passed / 10 skipped without a database server. Route set equals the contract; served by `FileRepository` by default, `PostgresRepository` when asked; monitoring reports are stored only when `PERSIANA_REPORTS_SINK` is set. Contract fuzzed with Schemathesis 4.34.4: **0 failures** across seeds 42/7/1/123 (~7.7k cases) on the Postgres repository and seed 42 on the file repository |
| `persiana_api/ratelimit.py`, `accesslog.py` | **Run and tested** (`tests/test_hardening.py`, 38 tests): pure fixed-window limiter, 429 + `RateLimit-*`/`Retry-After` over HTTP, health/preflight exemptions, JSON/text/off access-log formats, request-ID reuse/sanitisation |
| `persiana_api/ranking.py` + `packages/search/fixtures/ranking-parity.json` | **Run and tested**: the Python and TypeScript rankers are asserted against one shared fixture (exact/prefix/token/substring/alias/typo scores, slug tie-break); `test_ranking_parity.py` and `parity.test.ts` |
| `db/schema.sql`, `db/monitoring.sql`, `migrations/` (Alembic), `seed.sync`, `Dockerfile`, `.github/workflows/api.yml` | Schema, migrations and seed **run against real PostgreSQL 18.7 + PostGIS 3.7.0**: `alembic upgrade head` → `downgrade base` → `upgrade head` (19 tables, version 0002), seed from `content/` and from a synthetic 3-site fixture both verified. Dockerfile and CI workflow written; CI has not run in this environment (no remote) |

## Run it
```bash
cd apps/api
python -m pytest                                    # 134 passed / 10 DB-gated skipped; with PERSIANA_TEST_DATABASE_URL: 144 passed
pip install -e ".[dev]"                             # fastapi, uvicorn, httpx, pytest, psycopg, alembic, schemathesis>=4
uvicorn persiana_api.app:app --reload               # http://127.0.0.1:8000/docs  (reads ../../content)
python -m persiana_api.seed --dry-run               # rows + parity check, no database
python -m persiana_api.reports rollup --json        # summarise a JSONL report file (0 reports if none)
```
From the repo root: `npm run api:test`, `npm run api:seed:dry`, `npm run api:reports`.

### Database (verified against PostgreSQL 18.7 + PostGIS 3.7.0)
```bash
export PERSIANA_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:55433/persiana_mig
alembic upgrade head                                                              # 14 content tables of docs/data-model.md + monitoring_reports (0002)
python -m persiana_api.seed --database-url postgresql://postgres@127.0.0.1:55433/persiana
PERSIANA_TEST_DATABASE_URL=postgresql://postgres@127.0.0.1:55433/persiana_test python -m unittest tests.test_db_integration   # EMPTY throw-away db
```
Migrations run through `dbutil.run_script`, which escapes `%` for psycopg's `format`/`pyformat` paramstyles (a real bug found on the first live run: `monitoring.sql`'s `LIKE '/%'` raised `ProgrammingError`). `alembic upgrade head` → `downgrade base` → `upgrade head` was verified on a throw-away database.

### Serving from the database instead of the files
The API has one `Repository` interface with two implementations, chosen by a setting (ADR-0001: the database is a *derived index* of `content/`):
```bash
PERSIANA_REPOSITORY=postgres PERSIANA_DATABASE_URL=postgresql://user:pass@localhost/persiana uvicorn persiana_api.app:app
```
`FileRepository` (the content files in memory) is the default and always works. With `PERSIANA_REPOSITORY=postgres` the server opens a psycopg pool and probes it at start-up; **if the database is unset or unreachable it logs a warning and falls back to the files** — the site is never left unservable. Both repositories return byte-identical responses (the shaping and ranking rules live only in `queries.Index`; the database is used for what it is good at: PostGIS distance/`ST_DWithin`, the `search_vector` GIN index and `pg_trgm` candidate narrowing, taxonomy FKs). `/health/ready` reports 503 when the chosen store is not reachable. Verified live with the synthetic 3-site fixture: `/health`, `/health/ready`, `/api/v1/heritage`, `/provinces`, `/map/sites`, `/map/nearby` and `/search` all served from PostGIS, then the database was re-synced to the real content state (0 published works → empty lists by design).

### Connecting the web app (`NEXT_PUBLIC_USE_API`)
```bash
# API with CORS for the static site origin:
PERSIANA_CORS_ORIGINS=http://127.0.0.1:4173,http://localhost:4173 \
PERSIANA_REPOSITORY=postgres PERSIANA_DATABASE_URL=postgresql://user:pass@localhost/persiana \
uvicorn persiana_api.app:app --host 127.0.0.1 --port 8000

# Web build with the API source enabled (inlined at build time):
NEXT_PUBLIC_USE_API=true NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8000 npm run build
```
Browser-verified against the live Postgres-backed API: with the API up, site search renders API results with `Access-Control-Allow-Origin: http://127.0.0.1:4173` and never fetches `/data/search.*`; with the API stopped, the same build falls back to the static index (works search + site search) and shows the degraded-mode notice. The same build also swaps the static pins on `/explore/` for the live `/api/v1/map/sites` GeoJSON (keeping the server pins' localized province labels) and replaces the work-page key facts with the canonical record; an unreachable API keeps the static map/facts and shows the offline notice. Without `NEXT_PUBLIC_USE_API` the API client is never requested or bundled.

### Rate limiting, request IDs and access logs
Every route except `/health`, `/health/ready` and CORS preflight is limited by a fixed-window counter keyed on the client address (`ratelimit.py`). Limits are per process and per window; put a shared limiter at the edge/CDN when the API runs on more than one instance.
```bash
PERSIANA_RATE_LIMIT=120                 # requests per minute per client; 0 disables
PERSIANA_TRUST_PROXY=1                  # read the client IP from X-Forwarded-For (behind a trusted proxy only)
PERSIANA_ACCESS_LOG=json                # json (default) | text | off
```
A limited client gets `429` with the normal `{code, message}` body (`code: "rate_limited"`), plus `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset` and `Retry-After`. The limiter is checked after the security headers and CORS so even an error response keeps them, and every response exposes an `X-Request-ID`: a safe incoming value is reused, anything else is replaced by a fresh id. The access log records method, path (query stripped), status, duration, client IP and request id as one JSON line (or `text` for a log pipeline that prefers it); `off` disables it. CI runs the fuzz job with `PERSIANA_RATE_LIMIT=0 PERSIANA_ACCESS_LOG=off`.

### Storing monitoring reports (opt-in, off by default)
`POST /api/v1/vitals` validates a report and hands it to a `ReportSink` (`persiana_api/reports.py`); with no sink configured it is only logged. Three sinks, chosen by `PERSIANA_REPORTS_SINK`:
```bash
PERSIANA_REPORTS_SINK=jsonl PERSIANA_REPORTS_PATH=/var/log/persiana/vitals.jsonl uvicorn persiana_api.app:app   # append-only JSONL, size-rotated
PERSIANA_REPORTS_SINK=postgres PERSIANA_DATABASE_URL=postgresql://… uvicorn persiana_api.app:app              # rows in monitoring_reports (migration 0002)
```
`postgres` with no URL or an unreachable server falls back to logging (`none`) with a warning; a sink that raises during a write is caught, logged and the route still returns `202`. `monitoring_reports` is operational telemetry and is **not** part of the content schema (`docs/data-model.md`). Read it back with `python -m persiana_api.reports rollup` (`--json`, or `--database-url`), and trim the database with `… prune --keep N`. There is deliberately no read endpoint: the API stays read-only-plus-one-POST (ADR-0022).

## Rules the API follows
- Exposes only works with `status: published`, `verified: true` and a `unesco_id`. Today that is **0 of 10**, so every list is empty by design. `seed --dry-run` prints why each other work is skipped.
- Images: only `approved` entries with a non-empty author **and** licence (the contract requires both). Paths are `/images/<slug>/<file>`; the web app resolves responsive variants.
- Nothing is invented: a missing English taxon name falls back to the Persian text, criterion texts are NULL, `fact_notes` is `[]`, `/architecture/*` is 404 and `/articles` is empty until content exists. Serial-site components are derived from the `components` list in frontmatter (`<slug>-<n>`).
- Errors are always `{ "code", "message" }` (404 `not_found`, 422 `validation_error`, 503 `not_ready`). Responses carry an ETag (304 on `If-None-Match`) and `Cache-Control: public, max-age=60`.
- Search: the query is normalised with the same rules as the frontend (`textfa.normalize_fa`); ranking = exact name 100 → prefix 80 → all tokens 60 → substring 50 → other names 45 → summary 30 → body 10 → trigram typo tolerance (≤ 20), with the best individual alias used for fuzzy scores and ties broken by slug. The weights and per-field scores are shared with `packages/search` through `ranking.py` and asserted by one fixture in both runtimes.

## Environment
`PERSIANA_CONTENT_DIR` (default `<repo>/content`) · `PERSIANA_OPENAPI` · `PERSIANA_CORS_ORIGINS` (comma list, default none) · `PERSIANA_CACHE_SECONDS` (60) · `PERSIANA_REPOSITORY` (`file` | `postgres`, default `file`) · `PERSIANA_DATABASE_URL` (libpq URL; used by the repository and by Alembic) · `PERSIANA_DB_POOL_SIZE` (4) · `PERSIANA_DB_CACHE_SECONDS` (60, re-read of the derived index) · `PERSIANA_TEST_DATABASE_URL` (DB test) · `PERSIANA_RATE_LIMIT` (120/min, 0 disables) · `PERSIANA_TRUST_PROXY` (0) · `PERSIANA_ACCESS_LOG` (`json` | `text` | `off`, default `json`) · `PERSIANA_REPORTS_SINK` (`none` | `jsonl` | `postgres`, default `none`) · `PERSIANA_REPORTS_PATH` (`var/reports/vitals.jsonl`) · `PERSIANA_REPORTS_MAX_BYTES` (5 MB) · `PERSIANA_REPORTS_KEEP_FILES` (5) · `PERSIANA_REPORTS_POOL_SIZE` (1).

## Not done yet (in order)
1. Staging deploy + turning on `NEXT_PUBLIC_USE_API` on the real host (needs domain/secrets); the Schemathesis fuzz job in `.github/workflows/api.yml` uses the 4.x flags and runs once the repository has a remote.
2. A shared rate-limit store (Redis or the edge) if the API ever runs as more than one process; per-process fixed windows are not a global quota.
3. Structured fact notes, architecture elements/periods and journal articles (need content).
