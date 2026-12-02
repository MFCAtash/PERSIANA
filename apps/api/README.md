# apps/api — PERSIANA read-only API (phase 8)

A FastAPI service over a **derived index of `content/`** (ADR-0001, ADR-0018). Contract: `api/openapi.yaml` (served verbatim at `/openapi.json`).

## What is verified, what is not
| Part | Status |
|---|---|
| `persiana_api/{textfa,geo,content,queries,seed(build_rows,parity,statement),dbutil}.py` | **Run and tested** (stdlib + PyYAML): 56 tests, outputs validated against the OpenAPI schemas, mutation-checked |
| `app.py`, `settings.py`, `repository.py` (FastAPI layer) | Written, compiles, route set equals the contract's paths (tested). **Never run**: FastAPI was not installable; `tests/test_http.py` is skipped there |
| `db/schema.sql`, `migrations/` (Alembic), `seed.sync`, `Dockerfile`, `.github/workflows/api.yml` | Written; schema/seed/migration consistency checked statically. **Never run against PostgreSQL** |

## Run it
```bash
cd apps/api
python3 -m unittest discover -s tests -t .          # no dependencies except PyYAML: 56 run, the HTTP/DB ones are skipped without their libraries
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

## Rules the API follows
- Exposes only works with `status: published`, `verified: true` and a `unesco_id`. Today that is **0 of 10**, so every list is empty by design. `seed --dry-run` prints why each other work is skipped.
- Images: only `approved` entries with a non-empty author **and** licence (the contract requires both). Paths are `/images/<slug>/<file>`; the web app resolves responsive variants.
- Nothing is invented: a missing English taxon name falls back to the Persian text, criterion texts are NULL, `fact_notes` is `[]`, `/architecture/*` is 404 and `/articles` is empty until content exists. Serial-site components are derived from the `components` list in frontmatter (`<slug>-<n>`).
- Errors are always `{ "code", "message" }` (404 `not_found`, 422 `validation_error`, 503 `not_ready`). Responses carry an ETag (304 on `If-None-Match`) and `Cache-Control: public, max-age=60`.
- Search: the query is normalised with the same rules as the frontend (`textfa.normalize_fa`); ranking = exact name 100 → prefix 80 → all tokens 60 → substring 50 → other names 45 → summary 30 → body 10 → trigram typo tolerance (≤ 20).

## Environment
`PERSIANA_CONTENT_DIR` (default `<repo>/content`) · `PERSIANA_OPENAPI` · `PERSIANA_CORS_ORIGINS` (comma list, default none) · `PERSIANA_CACHE_SECONDS` (60) · `PERSIANA_DATABASE_URL` (Alembic) · `PERSIANA_TEST_DATABASE_URL` (DB test).

## Not done yet (in order)
1. `PostgresRepository` implementing the same methods as `queries.Index` (then switch with a setting; keep `FileRepository` as fallback).
2. Rate limiting and an access log format (needs the final host).
3. Structured fact notes, architecture elements/periods and journal articles (need content).
4. Ranking-parity test against `packages/search`.
