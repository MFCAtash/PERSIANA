# apps/api — PERSIANA read-only API (phase 8)

A FastAPI service over a **derived index of `content/`** (ADR-0001, ADR-0018). Contract: `api/openapi.yaml` (served verbatim at `/openapi.json`).

## What is verified, what is not
| Part | Status |
|---|---|
| `persiana_api/{textfa,geo,content,queries,seed(build_rows,parity,statement),dbutil}.py` | **Run and tested** (stdlib + PyYAML): outputs validated against the OpenAPI schemas, mutation-checked |
| `persiana_api/postgres.py` (`PostgresRepository`) | Written, compiles; the row→`Site` reconstruction is proven identical to the file loader without a database (tests/test_postgres_map.py). **The SQL itself runs only against a real server** (tests/test_db_integration.py) |
| `app.py`, `settings.py`, `repository.py` (FastAPI layer) | Written, compiles, route set equals the contract's paths (tested). Served by `FileRepository` by default, `PostgresRepository` when asked |
| `db/schema.sql`, `migrations/` (Alembic), `seed.sync`, `Dockerfile`, `.github/workflows/api.yml` | Written; schema/seed/migration consistency checked statically. **Never run against PostgreSQL in the authoring environment** |

## Run it
```bash
cd apps/api
python3 -m unittest discover -s tests -t .          # stdlib only except PyYAML: 93 run, the HTTP/DB ones skipped without their libraries
pip install -e ".[dev]"                             # fastapi, uvicorn, httpx, pytest, psycopg, alembic, schemathesis
python -m pytest                                    # + HTTP tests
uvicorn persiana_api.app:app --reload               # http://127.0.0.1:8000/docs  (reads ../../content)
python -m persiana_api.seed --dry-run               # rows + parity check, no database
```
From the repo root: `npm run api:test`, `npm run api:seed:dry`.

### Database (first real run)
```bash
export PERSIANA_DATABASE_URL=postgresql+psycopg://user:pass@localhost/persiana   # PostgreSQL 16 + PostGIS 3
alembic upgrade head                                                              # creates the 14 tables of docs/data-model.md
python -m persiana_api.seed --database-url postgresql://user:pass@localhost/persiana
PERSIANA_TEST_DATABASE_URL=postgresql://user:pass@localhost/persiana_test python -m unittest tests.test_db_integration   # EMPTY throw-away db
```

### Serving from the database instead of the files
The API has one `Repository` interface with two implementations, chosen by a setting (ADR-0001: the database is a *derived index* of `content/`):
```bash
PERSIANA_REPOSITORY=postgres PERSIANA_DATABASE_URL=postgresql://user:pass@localhost/persiana uvicorn persiana_api.app:app
```
`FileRepository` (the content files in memory) is the default and always works. With `PERSIANA_REPOSITORY=postgres` the server opens a psycopg pool and probes it at start-up; **if the database is unset or unreachable it logs a warning and falls back to the files** — the site is never left unservable. Both repositories return byte-identical responses (the shaping and ranking rules live only in `queries.Index`; the database is used for what it is good at: PostGIS distance/`ST_DWithin`, the `search_vector` GIN index and `pg_trgm` candidate narrowing, taxonomy FKs). `/health/ready` reports 503 when the chosen store is not reachable.

## Rules the API follows
- Exposes only works with `status: published`, `verified: true` and a `unesco_id`. Today that is **0 of 10**, so every list is empty by design. `seed --dry-run` prints why each other work is skipped.
- Images: only `approved` entries with a non-empty author **and** licence (the contract requires both). Paths are `/images/<slug>/<file>`; the web app resolves responsive variants.
- Nothing is invented: a missing English taxon name falls back to the Persian text, criterion texts are NULL, `fact_notes` is `[]`, `/architecture/*` is 404 and `/articles` is empty until content exists. Serial-site components are derived from the `components` list in frontmatter (`<slug>-<n>`).
- Errors are always `{ "code", "message" }` (404 `not_found`, 422 `validation_error`, 503 `not_ready`). Responses carry an ETag (304 on `If-None-Match`) and `Cache-Control: public, max-age=60`.
- Search: the query is normalised with the same rules as the frontend (`textfa.normalize_fa`); ranking = exact name 100 → prefix 80 → all tokens 60 → substring 50 → other names 45 → summary 30 → body 10 → trigram typo tolerance (≤ 20).

## Environment
`PERSIANA_CONTENT_DIR` (default `<repo>/content`) · `PERSIANA_OPENAPI` · `PERSIANA_CORS_ORIGINS` (comma list, default none) · `PERSIANA_CACHE_SECONDS` (60) · `PERSIANA_REPOSITORY` (`file` | `postgres`, default `file`) · `PERSIANA_DATABASE_URL` (libpq URL; used by the repository and by Alembic) · `PERSIANA_DB_POOL_SIZE` (4) · `PERSIANA_DB_CACHE_SECONDS` (60, re-read of the derived index) · `PERSIANA_TEST_DATABASE_URL` (DB test).

## Not done yet (in order)
1. Rate limiting and an access log format (needs the final host).
2. Structured fact notes, architecture elements/periods and journal articles (need content).
3. Ranking-parity test against `packages/search`.
4. Run `PostgresRepository` against a real PostGIS in this repository's own environment (needs a reachable PostgreSQL + PostGIS; the SQL runs in CI's `api.yml` service container).
