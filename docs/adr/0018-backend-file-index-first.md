# ADR-0018: The API reads a file-derived index first; PostgreSQL is a second implementation of the same queries
Status: accepted · Date: 2026-11-15

## Context
Phase 8 asks for FastAPI + PostgreSQL/PostGIS. ADR-0001 says the database is only a derived index of `content/`, and the site works without the API (ADR-0012). At the time of writing there is no PostgreSQL, FastAPI or network where the code is written, and **no work is published** (0 of 10), so a database would be empty.

## Decision
1. All query rules (filters, sort, pagination, ranking, nearby, response shapes) live in `apps/api/persiana_api/queries.py` and `content.py`: pure Python, no web framework, no database. They are tested here (unit tests, a contract validator over `api/openapi.yaml`, mutation checks).
2. The HTTP layer (`app.py`, FastAPI) is thin, contract-first (`/openapi.json` serves `api/openapi.yaml` itself) and always answers errors as `{ code, message }`.
3. The first repository is `FileRepository`: it loads published, verified works from `content/` into memory. This is also the permanent fallback if a database is ever added and goes down.
4. The database side is delivered as `db/schema.sql` (from `docs/data-model.md`), an Alembic migration that runs it, a seed that builds the rows (`seed.py`: pure, parity-checked against the files, deterministic UUIDv5 ids) and a `sync` that upserts and deletes in one transaction. **Update 2026-12-15:** `PostgresRepository` (`persiana_api/postgres.py`) is now written against this ADR: it reads the derived index back from PostgreSQL + PostGIS, materialises the same `Site` objects and delegates to `queries.Index` (row → response parity proven without a database in `tests/test_postgres_map.py`), and is selected by `PERSIANA_REPOSITORY=postgres` with `FileRepository` as the automatic fallback. The SQL itself (`tests/test_db_integration.py`) still runs only on a real server — CI's `api.yml` PostGIS service.
5. Only works that are `status: published`, `verified: true` and have a `unesco_id` are exposed. Every other work is listed with its reason (`seed --dry-run`, `FileRepository.skipped`).
6. Nothing is invented to fill the contract: missing English taxon names fall back to the Persian text, criterion texts stay NULL, `fact_notes` and architecture/element/article endpoints return empty/404 until real content exists.

## Consequences
- With today's content every list is empty; the API becomes useful when the first work is published (the real-content test in `test_core.py` is written to fail on that day, as a reminder to extend the tests).
- Search ranking exists twice (frontend static index, API). `textfa.py` shares the normalisation vectors with the TypeScript tests; ranking parity is not tested yet. **Update 2026-12-16:** parity is now asserted from one shared fixture (`packages/search/fixtures/ranking-parity.json`) by both `packages/search/tests/parity.test.ts` and `apps/api/tests/test_ranking_parity.py`; the Python side moved to `persiana_api/ranking.py` (same weights, Dice 0.45, best-individual-alias fuzzy, slug tie-break).
- Deviation from `docs/data-model.md`: `heritage_sites.slug` (the folder name) is added next to `slug_fa`/`slug_en`, because content and URLs use one ASCII slug.
