# ARCHITECTURE (draft v0.1)

## Overview
content/ (MDX, YAML, facts.md) --validate-content--> Next.js build (SSG) --> apps/web --> Nginx --> users
content/ --seed (idempotent)--> PostgreSQL+PostGIS --> FastAPI (search, map, nearby only) --> client calls

- Source of truth: repository files (ADR-0001). The DB is a derived index.
- Heritage, architecture and journal pages are SSG from files. The API serves search, map, nearby and health.
- If the API is down the site still works: static search index fallback and static map JSON.

## Components
apps/web (Next.js App Router, TS strict, Tailwind, next-intl, nuqs, Motion/LazyMotion)
apps/api (FastAPI, Pydantic, SQLAlchemy, Alembic) · packages/ui (Design System, Storybook)
packages/design-tokens (JSON source to CSS/Tailwind/TS/Figma, ADR-0004) · packages/ui/svg-library (generated ornaments, ADR-0005) · packages/shared-utils (normalizeFa) · scripts (seed, validate-content, check-links, image pipeline) · ADR-0007 pilot = ten supplied works

## Key decisions (docs/adr)
ADR-0001 source of truth, SSG and API role · ADR-0002 map: pure SVG by default · ADR-0003 fixed theme per page · ADR-0004 token pipeline · ADR-0005 SVG ornaments · ADR-0008 Persian fonts · ADR-0009 static host · ADR-0010 route groups + static i18n · ADR-0011 content layer

## Rendering and caching
SSG with generateStaticParams; content change = commit → build → deploy; API-backed data revalidated only for search/map.
Images: sharp at build → AVIF/WebP, responsive sizes, blur placeholder, fixed dimensions.

## i18n / RTL
next-intl; /fa RTL default, /en LTR; logical CSS properties; localized slugs; hreflang.

## Search
normalizeFa (ی/ي, ک/ك, ZWNJ, digits) at seed and at query time; PostgreSQL FTS + pg_trgm; static index fallback.

## Security
Staged CSP, dependency audit, secret scan, SBOM; API read-only, rate limited, CORS restricted.

## Observability
Healthchecks, structured logs, uptime monitor, scheduled Lighthouse on production.

## Open items (TODO(you))
Hosting model (1 or 2 VPS), registry choice, CSP nonce vs hash strategy for SSG.
