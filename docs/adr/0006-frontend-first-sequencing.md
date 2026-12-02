# ADR-0006: Frontend-first sequencing
Status: accepted (draft) · Date: 2026-11-02
## Context
The owner is a front-end developer and the project is a portfolio piece. ADR-0001 already makes pages static (SSG from files) and limits the API to search and map, each with a static fallback.
## Decision
Build and ship the complete front end first (roadmap v5 phases 0-7, release v1.0.0). Search uses a static index (normalizeFa + MiniSearch/Fuse) and the map uses static GeoJSON; the typed API client sits behind an adapter and the flag `NEXT_PUBLIC_USE_API` (default false). Backend (FastAPI, PostGIS, Seed) is phase 8; full DevOps and hardening is phase 9. `openapi.yaml` and the MSW mocks from Phase 1 remain the contract.
## Consequences
+ A shippable, demonstrable product early; effort goes where the portfolio value is; degraded mode becomes the default and is tested from day one. − Search quality of the static index is limited at scale (acceptable for 10 works); the adapter must be kept honest so the API swap needs no page rewrites.
## Verification
Phase 8 exit: same E2E suite passes with the flag off and on; killing the API falls back to the static index.
