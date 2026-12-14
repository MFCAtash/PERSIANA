# Data model (draft v0.1) — aligned with roadmap §6.3 and ADR-0001

The database is a derived index seeded from content/; never edited by hand.

## Enums
- category: cultural | natural | intangible | tentative
- status: draft | reviewed | published
- confidence: confirmed | probable | disputed | unverified
- fact_note.kind: disputed | state_party_statement | legend
- media.type: image | video
- source.tier: 1..5 (1 = UNESCO/official … 5 = general)

## Tables
heritage_sites: id uuid PK · slug_fa · slug_en · unesco_id (unique) · name jsonb{fa,en} · other_names jsonb
· order_in_atlas · chapter · category · unesco_year · serial bool · criteria text[] · title/summary/body jsonb{fa,en}
· voice · status · point geography(Point,4326) · area_ha numeric null · buffer_ha numeric null
· province_id FK · period_id FK · style_id FK
· verified bool default false · confidence · verified_at date · verified_by text
heritage_components: id · site_id FK · slug · name jsonb · province/city · period · short_text jsonb · point · ord · verified · confidence
heritage_criteria(id, code, text jsonb) + site_criteria(site_id, criterion_id)
provinces(id, slug, name jsonb, geojson jsonb simplified)
historical_periods(id, slug, name jsonb, summary jsonb, from_year, to_year)
architecture_styles(id, slug, name jsonb)
architectural_elements(id, slug, name jsonb, summary jsonb) + element_sites(element_id, site_id)
articles(id, slug_fa, slug_en, title jsonb, body jsonb, category, published_at, status)
media(id, type, path, alt jsonb, caption jsonb, author, license, license_url, source_url, attribution, width, height, blur, role, ord, site_id)
sources(id, title, author, year, url, tier) + site_sources(site_id, source_id, accessed_at, ord)
fact_notes(id, site_id, section, kind, text jsonb, source_id)

Removed from MVP: users, favorites, comments, ratings, audit_logs, settings, virtual_tours, panorama_scenes, translation tables.

## Indexes
GIN on search vector (normalizeFa output) · pg_trgm on names · GiST on point · btree on category/province/period/style/status.

## Seed rules
Idempotent upsert by unesco_id/slug; fail on invalid frontmatter; after seed, the parity test
(counts, slugs, unesco_id, verified/confidence) must match files.

## Rules
- published ⇒ verified = true (build fails otherwise), unless the field is explicitly labelled in fact_notes.
- Proposed/corrected numbers (e.g. Persepolis area/buffer) stay in frontmatter/facts.md until verified.
