# Phase 5 — Front-end pages (v0.11.0)

One framework that merges (a) the page list in roadmap v6 §Phase 5 and (b) the owner's work-plan text for 5.10–5.16. Sections 5.0–5.9 were not in the text supplied for 5.10–5.16, so their numbering below is **our reconstruction** from the roadmap's page list and the week plan (week 1: 5.0–5.3, week 2: 5.3–5.5, week 3: 5.5–5.7, week 4: 5.8–5.13, 5.16). Renumber freely.

| § | Scope | State | Where |
|---|---|---|---|
| 5.0 | Decisions: URL state, map clustering, favourites, filters data | done | ADR-0014 |
| 5.1 | App shell: 6-link nav, favourites counter, footer (explore / about), 4 route-group files (error, loading, not-found) | done | `components/Site*`, `app/[locale]/(dark\|editorial)/{error,loading,not-found}.tsx` |
| 5.2 | Home: hero, featured, map, intro, architecture teaser, gallery strip, journal teaser | done | `(dark)/page.tsx` |
| 5.3 | Works list: search, category/type/province/period, sort, pagination, all in URL | done | `WorksBrowser`, `lib/{url-state,listing,taxonomy}.ts` |
| 5.4 | Work detail: favourite button, Lightbox gallery, JSON-LD (Place + Breadcrumb), indexable only if published AND translated | done | `(editorial)/works/[slug]` |
| 5.5 | Architecture: periods (derived from the works' own text) + elements (names only) | done, content pending | `(editorial)/architecture`, `lib/architecture.ts` |
| 5.6 | Explore Iran: SVG map + list alternative, localized provinces | done (Phase 3) + EN provinces | `(dark)/explore` |
| 5.7 | Journal: index with "coming soon" (no articles exist; detail route intentionally absent) | done, content pending | `(editorial)/journal` |
| 5.8 | Media gallery: all approved images, filter by work (`?work=`), Lightbox, credit always visible | done | `(dark)/gallery`, `GalleryGrid` |
| 5.9 | About, Contact (mailto, no form), Privacy, 404/500/Loading | done, **drafts need owner approval** | `StaticPage`, messages `About/Contact/Privacy` |
| 5.10 | Favourites | done | `components/favorites.tsx`, `lib/favorites.ts`, `(dark)/favorites` |
| 5.11 | Responsive 360/390/768/1024/1440/1920, RTL+LTR, touch ≥ 44 px | CSS + e2e matrix written, **not yet run** | `components.css` (Phase 5 block), `e2e/phase5.spec.ts` |
| 5.12 | SEO: metadata, OG, canonical, hreflang, JSON-LD, sitemap, robots (closed until `content:release`) | done | `lib/seo.ts`, `app/sitemap.ts`, `app/robots.ts` |
| 5.13 | Bilingual parity: key parity + placeholder parity tests; pending-translation note + noindex | done for UI; **English body texts do not exist yet** | `tests/messages.test.ts`, `tests/phase5-guards.test.ts` |
| 5.14 | MDX pipeline (`fa.draft.md` → `fa.mdx`, verified claims) — order: Persepolis, Persian Garden, third work | **owner-gated**; loader already prefers `.mdx` | `lib/content/load.ts` |
| 5.15 | Per-page quality: unit + e2e, axe on every route, smoke, perf budget, visual baselines (6 pages × fa/en × 2 breakpoints) | tests written, **not yet run** | `e2e/`, `tests/`, `npm run smoke` |
| 5.16 | Close: `npm run ds:audit` (hand-written colours/classes), `npm run net:audit` (no outbound calls), visual compare, report, tag | scripts done and self-tested; compare/report/tag after first run | `scripts/ds-audit.mjs`, `scripts/net-audit.mjs` |

## Verification kit (v0.11.1)
How to close 5.15/5.16: `docs/phase-5/VERIFY.md`. Commands: `npm run verify:phase5`, `npm run review:shots`, `npm run static:check`, `npm run phase5:check`.
Header now collapses to the menu button below 1200 px (6 links + favourites + language need ~1200 px).

## Also fixed
`LocaleShell` sent only `Nav`+`Common` to the browser, so the Phase 3 client components `WorksBrowser` and `ExploreMap` would have failed with *missing message* at runtime. It now sends `CLIENT_NAMESPACES`; a guard test fails if a client component uses a namespace that is not sent.

## Exit criteria (roadmap) — honest status
| Criterion | Status |
|---|---|
| All pages built, Design System only | built; `ds:audit` = 0 findings on source |
| Works without a backend | yes (static export; `net:audit` source scan clean) |
| lint, typecheck, test, build, smoke, e2e, axe green | **unknown**: no network where this was written → nothing installed or run |
| Visual match with comps | not checked (needs a browser) |
| ≥ 3 works with complete content | **blocked on you**: no text is verified or published |

## What was verified where it was written
Pure logic (taxonomy, URL state, listing, favourites) 17/17 and guards 5/5 + messages 2/2 pass under a Vitest shim; all 76 TS/TSX files parse; fa/en parity 170 keys; `ds:audit` and `net:audit` self-tested with planted violations. **Not run:** `npm install`, `tsc` type-check, `next build`, Vitest, Playwright, axe, Lighthouse.

## Needed from you
1. `first-run-report.md` (run `npm run first-run:b` with internet).
2. Approve or edit the **draft** About / Privacy / Contact texts (`messages/*.json`).
3. Contact address → `NEXT_PUBLIC_CONTACT_EMAIL` (otherwise the page says it will be announced).
4. Fact-check content of ≥ 3 works (Persepolis, Persian Garden, one more) to reach the exit criterion.
5. Architecture element descriptions and journal pieces (sourced text).
6. Licences for the 81 images before any public release.

## Known limits
- Period/province facets are derived from unverified Persian free text; works with no match (e.g. Hyrcanian Forests has no period) are simply absent from that facet.
- Header has 6 links + favourites + language chip: tight at 1024 px; the e2e overflow test covers it, adjust after seeing it.
- Map clustering and `nuqs` intentionally not used (ADR-0014).
- Visual baselines must be generated in Docker (`npm run test:visual:docker`) before the visual test means anything.
