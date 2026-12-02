# Figma setup (Phase 2.3 and 2.5)

The repository cannot contain a `.fig` binary. Use one of these two routes to get the variables in, then build components from `docs/design/05-components.md` and `design/components/components-sheet.html`.

## Route A: Tokens Studio (recommended, works on any Figma plan)
1. Install the Tokens Studio plugin. Import `packages/design-tokens/dist/tokens-studio.json`.
2. Sets: `global` (primitives, space, radius, motion, breakpoints), `dark`, `editorial`. Themes `Dark Luxury` and `Editorial` are preconfigured.
3. Apply styles/variables from the plugin; switching the theme re-colours the whole frame.

## Route B: native Figma Variables via the generated plugin (untested in Figma from this repo)
1. Figma desktop: Plugins > Development > Import plugin from manifest... > `design/figma/plugin/manifest.json`, then run it.
2. It creates collections from `figma-variables.json`: **Primitives**, **Theme** (modes: Dark Luxury, Editorial; semantic colours alias primitives where opaque), **Spacing**, **Radius**, **Typography** (modes Mobile/Desktop; clamp() values flattened to min/max px), **Motion**, **Breakpoints**.
3. Multiple modes per collection depend on your Figma plan; the plugin reports a mode-limit message instead of failing.
4. The plugin was syntax-checked but not executed in Figma here. If it errors, use Route A. Colours with alpha are stored as 8-digit hex values.

## File structure to create
Pages: `Cover` · `Foundations` (colour, type, spacing, radius, shadow, motion) · `Brand` (import `design/brand/logo/*.svg`) · `SVG Library` (import `packages/ui/svg-library/themed/*`) · `Components` · `Patterns (Hero, Listing)` · `Pages (Phase 2 later steps)`.
Naming: `Component/Variant=…, State=…, Theme=…, Dir=…` (e.g. `Button/Variant=primary, Size=md, State=hover`). Use component properties for label, icon and loading; both Figma modes are applied through the Theme collection rather than duplicated components.

## Regenerating
After editing `tokens.source.json`: `node packages/design-tokens/scripts/build.mjs && node packages/design-tokens/scripts/contrast.mjs`, then re-import.
