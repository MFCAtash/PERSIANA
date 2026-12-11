# ADR-0019: Theme Families as Maqam Extensions

- Status: Accepted
- Date: 1405/04/09
- Supersedes: none
- Related: ADR-0003 (fixed theme per page), ADR-0004 (tokens single source), ADR-0005 (generated SVG), Haft-Eghlim v2

## Context

The UI/UX proposal asks for 12 art-and-architecture themes, each derived from a work slug, each with a dark cinematic and a light editorial mode. Changing `data-theme` to values such as `persepolis` would break ADR-0003 and the `Theme = 'dark' | 'editorial'` contract used across the app.

## Decision

1. `data-theme` remains strictly `dark` or `editorial`.
2. A **theme family** is exposed through `data-maqam`, extending the existing Haft-Eghlim maqam layer. Twelve new family ids join the nine existing maqams.
3. A **mode** is exposed through `data-mode='cinematic' | 'editorial'`. It is rendered server-side from `Theme` in `LocaleShell` so there is no flash.
4. Each family declares only six material ingredients per mode in `theme-families.source.json`. A dependency-free generator emits `theme-families.css`, which re-points semantic `--color-*` tokens. No token source/build script is edited.
5. `theme-family-contrast.mjs` must pass (WCAG 4.5:1 text, 3:1 UI) before a palette is accepted.

## Amendment 1 — Global theme selection (ADR-0019-A1)

The original per-page derivation (`maqamForWork(slug)` wrapped in `<Maqam>`) made a chosen family apply to one page only. The visitor now chooses one family globally:

6. A single `ThemeSwitcher` in the site header writes `data-maqam` and `data-mode` on `<html>`, so every route (home, works, explore, architecture, gallery, work detail) re-points the same semantic tokens.
7. The choice is persisted in `localStorage['persiana-theme']`, written **only** by explicit user actions. A pre-paint inline script (`themeBoot` in `LocaleShell`) restores it before the first paint; `<html>` carries `suppressHydrationWarning`.
8. Section-level `<Maqam>` wrappers (work hero, gallery, carpet) still exist and still carry their own family for visitors who never touch the switcher; the route group's `Theme` supplies the server-rendered default and the reset target.
9. The dropdown lists short labels for all twelve families, a segmented cinematic/editorial toggle, a checkmark for the active family, and a reset action. Full names remain available via `MAQAM_META` for accessible names.
10. A `LanguageSwitcher` sits beside it and swaps only the locale segment (`/fa/…` ⇄ `/en/…`) via `next-intl`, preserving the current page and the saved theme across languages.

## Amendment 2 — One explicit choice rules the whole project (ADR-0019-A2)

A saved choice must beat every section-level maqam, so a work's hero, facts
panel and gallery stop looking different from the rest of the site:

11. When `localStorage['persiana-theme']` holds a family, `themeBoot` and
    `ThemeSwitcher` mark `<html data-maqam-scope="user">` (pre-paint, no flash).
12. `maqams.css` §4 neutralises every descendant `[data-maqam]` under that
    marker: all palette ingredients (`--he-*`, `--tf-*`) revert to `inherit`,
    the section stops painting its own canvas/pattern (transparent) and
    `color-scheme` follows `<html>`. The mapping blocks still run, now
    deriving `--color-*` from the visitor's single family — works, carpets and
    info panels render one cohesive theme everywhere.
13. Surfaces that deliberately preview *other* families (Ideas Lab and design
    page swatches, the FeatureLab `MaqamSwitcher`) opt out with
    `data-maqam-preview`.
14. The reset action forgets the saved choice entirely (key removed, marker
    dropped), so per-section maqams return for visitors who want the page
    defaults.

## Consequences

- Positive: ADR-0003 preserved, one token pipeline, 24 looks from 12 small palettes, no CDN. The chosen look now follows the visitor across the whole site and both languages.
- Negative: an extra CSS layer is loaded after `maqams.css`; global selection means a page can no longer pin its own family, which is intentional.
- Neutral: OG/print output uses the same semantic tokens, so a family prints in one ink without extra work.

## Alternatives rejected

- `data-theme='persepolis'`: violates ADR-0003 and the typed `Theme` union.
- 24 hardcoded palettes: duplicates the token source and risks contrast drift.
- Per-page theme derivation only: the user's choice was lost on navigation and had to be repeated on every page.
- Cookie-based theme: requires a server round-trip and causes a flash on a static export; `localStorage` plus a pre-paint script is faster and local-only.
