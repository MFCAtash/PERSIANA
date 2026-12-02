# Design Gate v2 — Haft-Eghlim Design Language

Generated: 2026-12-02T22:06:21.595Z

**Result: PASS** — 45/45 checks passed.

| # | Check | Result | Detail |
| --- | --- | --- | --- |
| M1 | Nine maqam palettes are declared (6 core + 3 selected) | PASS | lapis-night · isfahan-turquoise · adobe-sun · garden-pomegranate · ivory-gold · marble-cinnabar · carpet-lapis · kashi-turquoise · carpet-cinnabar |
| M2 | Maqams re-point semantic tokens (page + section scope) | PASS | html + .ui-maqam mapping found |
| M3 | Nastaliq font token is OFL-first (Gulzar / Noto Nastaliq / Amiri) | PASS | font stack checked |
| M4 | Material palette is shared vocabulary | PASS | 10 material tokens |
| M5 | New maqams carry self-hosted SVG background patterns | PASS | carpet/tile patterns + body/section wiring |
| F1 | Twelve theme families with two modes are declared | PASS | 12 families |
| F2 | Theme families re-point semantic tokens, not data-theme | PASS | ADR-0019 mapping |
| F3 | Family palettes pass WCAG (288 checks) | PASS | node design/review/theme-family-contrast.mjs |
| F4 | Global switcher applies a family to every page | PASS | header + html attributes |
| F5 | data-mode is booted before paint and scoped wrappers support it | PASS | inline boot + Maqam |
| F6 | Privacy-first PWA shell is present and registered | PASS | same-origin cache only |
| F7 | Media and scroll experience components exist | PASS | phase 2 library |
| X1 | design-tokens exposes ./maqams.css | PASS | ./src/maqams.css |
| X2 | ui exposes ./haft-eghlim.css | PASS | ./src/styles/haft-eghlim.css |
| X3 | Public barrel exports every v2 module | PASS | 26 modules |
| X4 | Nastaliq font is self-hosted and OFL-documented | PASS | Gulzar TTF + OFL + CSS + public copy |
| X5 | design-tokens exposes ./theme-families.css | PASS | ./src/theme-families.css |
| O1 | Twelve ornament generators exist | PASS | Shamsa · GerehStar · EslimiTendril · KarbandiWeb · MuqarnasCascade · Boteh · Toranj · MihrabNiche · HashtiOctagon · Badgir · QanatChannel · InscriptionBand |
| O2 | Ornaments are decorative by default (aria-hidden + focusable=false) | PASS | Frame defaults checked |
| O3 | Ornaments are currentColor only (no embedded palette) | PASS | no hex/rgb literals |
| O4 | Signature budget is opt-in (counted = false default) | PASS | counted defaults false |
| O5 | Deterministic SVG (no Math.random / Date in render) | PASS | pure geometry |
| C1 | Component CSS is tokens-only (no literal colours) | PASS | no hex/rgb |
| C2 | Logical properties only (RTL/LTR mirror automatically) | PASS | no physical margin/padding/left/right |
| C3 | Nastaliq is a contained accent, never global/body | PASS | 1 use(s) / 3 rule(s) |
| C4 | Reduced-motion and print guards exist | PASS | motion + print blocks |
| C5 | Touch targets and focus rings are explicit | PASS | 44px + focus-visible |
| C6 | No external assets / CDN in the v2 CSS | PASS | self-hosted only |
| I1 | Both root layouts load maqams.css + haft-eghlim.css | PASS | dark + editorial |
| I2 | LocaleShell boots data-maqam/data-mode before paint | PASS | inline boot, no React overwrite |
| I3 | Global theme switcher is mounted at the top of every page | PASS | SiteHeader + pre-paint restore |
| I4 | Storybook has a Maqam toolbar and loads both stylesheets | PASS | toolbar + imports |
| I5 | Stories and tests ship with the system | PASS | story + vitest |
| I6 | Carpet index is connected to the works listing | PASS | works page |
| I7 | Caravan routes are connected to the explore map | PASS | explore page + local routes |
| I8 | Work detail connects verse, reading comfort, compare and audio | PASS | four experiences |
| I9 | Poster maker is connected to the about page | PASS | about page |
| I10 | Seasonal maqam and nastaliq stylesheet are wired | PASS | LocaleShell |
| A1 | Hook-using components declare "use client" | PASS | 17 client files |
| A2 | Existing primitives are preserved (additive change) | PASS | Card + barrel intact |
| A3 | System documentation exists | PASS | docs/design/12-haft-eghlim-v2.md |
| A4 | Design-gate report is generated | PASS | docs/design/13-design-gate-v2.md |
| A5 | Selected-additions documentation exists | PASS | docs/design/14-selected-additions.md |
| A6 | UI/UX proposal analysis is documented | PASS | docs/design/15-uiux-proposal-analysis.md |
| A7 | Theme families are documented (ADR + design doc) | PASS | ADR-0019 + design/16 |

## Human review (not automatable)

- [ ] The page still reads as one fixed theme; the maqam is felt as light, not as a theme switch (ADR-0003).
- [ ] At most three signature elements are visible per page (`ornament.maxPerPage = 3`).
- [ ] Poetry is an accent; body copy stays Amiri at the token size.
- [ ] Every new pattern is recognisably Iranian (gereh, eslimi, muqarnas, boteh), not generic oriental ornament.
- [ ] The RTL and LTR screenshots both look intentional at 360 / 768 / 1024 / 1440.

## How to re-run

```bash
npm run design:gate:v2
```
