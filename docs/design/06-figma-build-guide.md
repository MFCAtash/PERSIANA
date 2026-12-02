# 2.6 Figma file — build guide
A `.fig` file cannot be produced from this repository; everything needed to build it quickly is here.
1. Install **Amiri** and **Lateef** (TTF in `packages/fonts/src`), plus Inter and Playfair Display. In Figma text styles use family **Lateef** with size ×1.3 of the Amiri size equivalent (the web alias 'Lateef Persiana' does this with `size-adjust`).
2. Import tokens: `design/figma/plugin` (Plugin API) with `design/figma/figma-variables.json`, or Tokens Studio with `packages/design-tokens/dist/tokens-studio.json`. Collections: Primitives, Theme (modes Dark Luxury / Editorial), Spacing, Radius, Typography (Mobile/Desktop), Motion, Breakpoints.
3. Pages in the file: `00 Cover` · `01 Tokens` · `02 Brand` (`design/brand/logo/*.svg`, `og/*.png`) · `03 Ornaments` (import `packages/ui/svg-library/themed/*`) · `04 Components` · `05 Wireframes` (from `design/wireframes/wireframes.html` screenshots) · `06 Pages` · `07 Prototype`.
4. Components: Component Sets named as in `docs/design/05-components.md`; variants Default/Hover/Focus/Active/Disabled/Loading/Selected × Theme × Direction. Use Auto Layout with logical start/end padding.
5. Pages: frames 390 and 1440; set the page's **fixed theme mode** on the frame (table §4.4). Use `design/pages/screens/*.png` and the HTML comps as visual reference.
6. Prototype: Hero fade-up, Arch reveal (Smart Animate, 800 ms), Lightbox overlay, map pin selection — see `design/prototype/index.html` for timing.
7. Done when: every component has all states in both modes; no value outside variables; handoff names match CSS tokens.
Estimated 2–3 days. When finished, export the share link into `docs/design/SIGNOFF.md`.
