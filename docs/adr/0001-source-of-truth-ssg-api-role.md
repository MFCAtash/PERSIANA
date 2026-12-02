# ADR-0001: Source of truth, SSG and the role of the API
Status: accepted (draft) · Date: 2026-11-01
## Context
Content lives in MDX/YAML, but a database and an API also exist. Without a rule, pages could read either, files and DB could diverge, and builds could depend on a running API.
## Decision
1. Repository files under content/ are the only source of truth.
2. Heritage, architecture and journal pages are built with SSG directly from files after validate-content.
3. PostgreSQL is a derived, rebuildable index seeded idempotently from the files; no manual edits.
4. FastAPI serves only search (FTS + pg_trgm), map data and nearest sites (PostGIS), and health; other read endpoints stay for the Full-Stack showcase and contract tests.
5. The listing uses a static index built at build time with client-side filtering (nuqs); text search calls the API with a static fallback.
6. Degraded mode: API down ⇒ static pages, static map JSON and static search index keep working.
## Alternatives considered
A) Pages read from the API at build/runtime (rejected: build depends on API, slower, fragile).
B) No API at all (rejected: loses the Full-Stack/PostGIS showcase).
## Consequences
+ Resilient, simple deploys, cache-friendly. − Two representations to keep in sync ⇒ parity test in CI. Content change requires a deploy.
## Verification
Content↔DB parity test; Playwright test with the API stopped; Schemathesis on the API.
