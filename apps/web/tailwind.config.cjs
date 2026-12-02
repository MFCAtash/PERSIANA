/** Tokens come from the generated preset (packages/design-tokens/dist/tailwind.preset.cjs). Preflight is off: base styles live in @persiana/ui/styles.css. */
/* eslint-disable @typescript-eslint/no-require-imports -- CommonJS preset is required by Tailwind's config loader */
module.exports = {
  presets: [require('@persiana/design-tokens/tailwind.preset.cjs')],
  content: ['./src/**/*.{ts,tsx}', '../../packages/ui/src/**/*.{ts,tsx}'],
  corePlugins: { preflight: false },
};
