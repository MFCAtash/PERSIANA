# Phase 4 — Design system (code)

Package: `@persiana/ui` · styles: `@persiana/ui/styles.css` (generated Phase 2 comps) + `@persiana/ui/components.css` (hand-written, **tokens only**, prefix `ui-`). Both layouts and Storybook import both.

Rules every component follows: tokens only · logical CSS properties (RTL/LTR mirror) · arrow keys follow reading direction · focus ring from tokens · motion removed under `prefers-reduced-motion` · text never the only signal · decorative SVG is `aria-hidden`.

## Base components (step 12)
| Component | Notes |
|---|---|
| `Button` | variants primary/secondary/ghost, sizes, `loading` (aria-busy, rosette spinner, clicks blocked, label kept), icons, `fullWidth`. `buttonClass()` still available for links |
| `Card` | fluid; heading level prop; `href` gives a stretched link (one tab stop); media, badge, meta, footer; `linkAs` for next-intl `<Link>`; `CardSkeleton` |
| `Input` · `Textarea` · `Select` | label, hint, error, required wired by `aria-describedby`/`aria-invalid`; email/url/tel/number forced LTR on RTL pages; native select with custom chevron |
| `Tabs` | roving tabindex, automatic activation, ←/→ swap in RTL, Home/End, disabled tabs skipped, controlled or not |
| `Dialog` | portal, `role=dialog` `aria-modal`, focus trap, Escape, scrim click, focus restore, scroll lock |
| `Lightbox` | on the modal primitives; ←/→ by direction, Home/End, wrap-around, counter in locale digits, **credit + licence always visible** (visible warning if credit is missing), neighbour preload |
| `Tooltip` | supplementary only; hover delay, focus, Escape, bubble inside hover area (WCAG 1.4.13) |
| `Pagination` | `getPageRange()` pure function; links (`hrefFor`, SSG-friendly) or buttons; `aria-current`; localised digits; arrows mirror in RTL |
| `Skeleton` · `SkeletonGroup` | shapes hidden from AT, the group announces one busy status |

## Signature elements (step 13) — max 3 per page (`data-sig`)
| Component | Notes |
|---|---|
| `PersianPattern` | parametric: `variant` star/rosette, `points` 6–16, `step`, `scale`, `strokeWidth`, `opacity`, `color`, `rotate`; geometry in `lib/geometry.ts` (typed port, tested equal to `svg-library/src/geometry.mjs`) |
| `OrnamentalDivider` | stepped / rosette / line; inline, themed by `--color-ornament-primary` |
| `FriezeStrip` | stepped / rosette-chain / pearl, repeating pattern |
| `RosetteLoader` | `role=status` with label; rotation off under reduced motion |
| `SectionNumber` | `۰۱` / `01`, decorative by default; only for real sequences (the work page's 14 sections) |

## Quality gates
- Unit tests: `packages/ui/tests/{components,signature,geometry}.test.tsx` (+ `a11y.components.test.tsx`, axe).
- Stories: `src/stories/components.stories.tsx`, `signature.stories.tsx`; toolbar Theme × Direction; `a11y.test: 'error'`.
- Colour contrast is covered by `npm run tokens:contrast` and the Storybook addon (jsdom cannot compute it).

## Verified where
The authoring environment had no network, so Vitest/Storybook/tsc were **not** run. Instead the components were bundled with esbuild and exercised in real Chromium: 28 behaviour checks (RTL/LTR keys, focus trap/restore, scroll lock, tooltip, pagination, reduced motion, no horizontal overflow at 390 px) all passed. Type-checking against `@types/react` is still to be done by `npm run typecheck`.

## Not yet done (step 15 and follow-ups)
- Publish Storybook (`npm run build-storybook`, then a Pages project or the `deploy-preview` workflow).
- Use the new components in `apps/web` (WorksBrowser pagination, Lightbox on work pages, SectionNumber in the 14 sections).
- Toast and Accordion are not in scope yet.
