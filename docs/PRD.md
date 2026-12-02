# PERSIANA — Product Requirements (light PRD)

Status: draft v0.1 · Owner: MFC Atash · Source: Final Roadmap v6

## 1. Purpose
PERSIANA (میراث پارسی) is a bilingual (fa/en) showcase of Iran's UNESCO World Heritage
sites, historical architecture and natural attractions. It is also a Front-End/Full-Stack
portfolio piece: every technical choice should be demonstrable (Skill Showcase S1–S21).

## 2. Goals
| # | Goal | Measure |
|---|---|---|
| G1 | Present 8–10 pilot heritage sites with accurate, sourced, literary Persian text | per site: 14 sections, facts.md, sources open, confidence levels |
| G2 | Cinematic yet minimal Iranian visual identity | Design Review Gate passes on every page |
| G3 | Fast, accessible, SEO-ready | Lighthouse P≥90 A≥95 SEO≥95 BP≥95; LCP≤2.5s, INP≤200ms, CLS≤0.1 |
| G4 | Real RTL/LTR bilingual UX | fa/en parity, logical properties, Persian search normalization |
| G5 | Demonstrate production engineering | CI/CD, tests, security hygiene, docs, Case Study |

## 3. Audiences (personas)
1. Curious traveler (international, en): inspiration and practical context; mobile first.
2. Iranian reader/student (fa): deep, accurate, well-written content with sources.
3. Recruiter/engineer: wants to see craft: Storybook, tests, performance, architecture docs.

## 4. User stories (MVP)
- Browse all sites and filter by category, province, period, style; filters live in the URL.
- Search in Persian regardless of ی/ي, ک/ك, ZWNJ and digit variants.
- Open a site page: intro, history, universal value, architecture features, gallery, video, map, sources, related sites.
- See photo credit and license for every image in the lightbox.
- Explore sites on a custom map and use an equivalent list (keyboard / screen reader).
- Switch language and keep my place (hreflang/canonical correct).
- Save favorites locally (localStorage), no account.
- Use every feature by keyboard/screen reader; reduced motion respected.
- Recruiter: open Storybook and the README Case Study.

## 5. Scope
In (MVP): bilingual site · 8–10 pilot works · listing with search/filter/sort · Architecture (periods, elements) · Journal (few articles) · custom map + list alternative · gallery + lightbox · video (facade) · favorites (localStorage) · About / Contact (email/link) / 404 / 500 / Loading / Privacy · Design System + public Storybook · technical SEO · automated tests · Docker · CI/CD · docs and Case Study.

Out (needs explicit approval): Admin/CMS · accounts, comments, ratings · PWA/offline/push · mobile app · shop/payment/booking · microservices · virtual tours/3D (v2).

## 6. Non-functional requirements
- Performance, a11y, SEO targets as in G3; budgets in performance-budget.md.
- Security: roadmap §12 (staged CSP, dependency scan, SBOM).
- Content integrity: no invented links; every claim → source; three confidence levels; legends only in a labelled section; published ⇒ verified.
- Provider-agnostic infra; works when some foreign services are unreachable.

## 7. Constraints and assumptions
- One developer; estimate 4–6 months (+~1 week DevOps/testing from v4).
- Image licensing is the biggest content risk (Phase 0 audit).
- Source of truth for content is repository files (ADR-0001).

## 8. Success criteria
All checklist items of roadmap §14 pass; Case Study published; Lighthouse CI green on main.

## 9. Open questions (TODO(you))
- Final pilot list after Phase 0 (replace any work with < 5 licensed images).
- Brand name spelling / logo direction (Phase 2): symbol and wordmark proposed in Phase 2.2, awaiting approval; Persian display font and licence still open.
- Contact: email only or also a link?

## Pilot works (D1 closed, roadmap v6, ADR-0007)
Ten works: Persepolis (Hero, Slice), Pasargadae, Chogha Zanbil, Bisotun, Takht-e Soleyman, Naqsh-e Jahan, Armenian Monastic Ensembles (serial, 3), Shushtar Hydraulic System, The Persian Garden (serial, 9), Hyrcanian Forests (natural, serial, transboundary). 9 cultural + 1 natural. Serial works require components in v1.0.0. Source: `content/heritage/_pilot.yaml`.
