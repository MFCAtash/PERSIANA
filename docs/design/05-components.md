# 2.5 Base components (Figma library specification)

Visual reference with every state, both themes, LTR and RTL: `design/components/components-sheet.html` (built by `node design/components/build-sheet.mjs`, uses only token variables). Figma setup: `design/figma/README.md`.

**Honest scope note:** a `.fig` file cannot be produced by this repository. This phase ships the *specification, tokens (importable), and a rendered state sheet*; the Figma file itself is built from them (estimated 2 days, as in the plan).

## Common rules

- Colours/spacing/radius/motion only from tokens (DoD: no value outside tokens). Logical properties (`padding-inline`, `inset-inline-start`), RTL mirrors automatically; icons that imply direction are flipped, others are not.
- Focus: 2 px `focus.ring` with 2 px offset in `focus.offset`, never removed; `:focus-visible` only.
- States for every interactive component: **Default, Hover, Focus, Active (pressed), Disabled**, plus **Loading** (buttons, cards), **Selected** (filters, nav current).
- Disabled uses `state.disabledBg` + `text.disabled` (decorative, exempt from contrast) and `aria-disabled`; hit area >= 44 px (`size.tapTarget`).
- Motion: hover/press use `motion.presets.hover` (200 ms); no movement under Reduced Motion.
- Each component is built in both Figma modes (Dark Luxury, Editorial) and in LTR and RTL.

## Component specs

| Component | Variants / props | States | Tokens (main) | A11y |
|---|---|---|---|---|
| **Button** | `variant` primary/secondary/ghost · `size` sm 36/md 44/lg 52 · `icon` none/start/end · `loading` | default, hover, focus, active, disabled, loading | `accent.primary(+Hover/Active)`, `text.onAccent`, `border.accent`, `state.hover/active`, `radius.xs`, `size.control` | `<button>`, loading = `aria-busy`, rosette-mark spinner stops under Reduced Motion, label never removed |
| **Badge** | `tone` accent/success/warning/error/info/neutral · optional rosette-mark glyph | static (non-interactive) | `status.*.fg/bg`, `text.accent`, `border.subtle`, `radius.pill` | Colour is never the only signal: text label always present |
| **Filter (chip / HeritageFilter item)** | `type` toggle · `label` · `count?` | default, hover, selected, focus, disabled | `border.strong`, `state.selected`, `text.accent` | `aria-pressed`; group in `role="group"` with label; state mirrored in URL (nuqs) |
| **Navigation: header** | desktop (lockup + 5 links + language switch + search) · mobile (symbol + menu button + drawer) · `theme` | link: default, hover, focus, current; menu button: default, focus, expanded | `bg.surface1`, `border.subtle`, `text.accent`, `size.headerHeight` | `<nav aria-label>`, `aria-current="page"`, drawer traps focus, Esc closes, skip-link first (z skipLink) |
| **Navigation: breadcrumb** (spec only, built in Phase 4) | levels, separator rosette-mark | link states as above | `text.secondary` | `<nav aria-label="Breadcrumb">`, BreadcrumbList JSON-LD |
| **Card: HeritageCard** | `media` arch-clipped image · title (display font) · meta (province, period) · UNESCO badge · save button | default, hover (lift 4 px + glow), focus, loading (skeleton), empty/error variants in Phase 4 | `bg.surface1`, `border.subtle/accent`, `shadow.glow`, `ornament.subtle` | Whole card is one link target; save is a separate button; skeleton has no motion under Reduced Motion |
| **Card: ArchitectureCard / ArticleCard** | same anatomy, different meta | same | same | same |
| **Footer** | lockup + links + stepped divider + legal line · `theme` | link states as header | `bg.surface1`, `ornament.primary` | landmark `<footer>`, visible link focus |
| **Lightbox** | image · counter · prev/next · close · caption with **photographer credit and licence** | button states as Button/ghost | `bg.scrim`, `text.onOverlay` | `role="dialog" aria-modal`, focus trap, Esc closes, arrows navigate, focus returns to trigger, credit always visible (PRD story) |

Anatomy details, spacing and sizes are visible in the sheet; exact numbers come from tokens (e.g. button padding `space.6`, min height `size.control.md` 44 px, card padding `space.3`).

## Done-when check ("all states designed")

| Component | Default | Hover | Focus | Active | Disabled | Other |
|---|---|---|---|---|---|---|
| Button (x3 variants) | rendered | rendered | rendered | rendered | rendered | loading rendered |
| Badge | rendered | n/a | n/a | n/a | n/a | 6 tones |
| Filter chip | rendered | rendered | rendered | via selected | rendered | selected rendered |
| Header nav | rendered | rendered | rendered | n/a | n/a | current, mobile open |
| HeritageCard | rendered | rendered | rendered | n/a | n/a | loading skeleton |
| Footer | rendered | link states | link states | n/a | n/a | |
| Lightbox | rendered | n/a | rendered (close) | n/a | n/a | credit line |

Rendered in 4 panels: Dark/en, Dark/fa-RTL, Editorial/en, Editorial/fa-RTL. Remaining for the Figma file: build the same states as Component Sets with the variant properties above (TODO(you)).

---
# v1.1 extension: page-level components (2.5)
Added for the 2.8 comps; sheet with all states, both themes, fa/en: `design/components/components-extended.html` (`node design/components/build-extended.mjs`).
Input (default/focus/error/disabled, error text not colour-only) · Breadcrumb · Facts box (with confidence badge) · Pull quote · TOC (default/current) · Timeline · Map pin (default/hover-focus/selected) · Gallery tile + caption (credit required) · Note (design/unverified marker) · Hero arch frame · Card with arch crop · Lightbox (focus trap, Esc, arrows).
Figma: build each as a Component Set with the same state names; the CSS in `design/pages/lib.mjs` is the reference for spacing and tokens.
