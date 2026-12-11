#!/usr/bin/env node
// WCAG 2.x contrast verification for the 12 theme families (ADR-0019).
// Reads the additive source JSON, simulates the CSS color-mix() formulas from
// build-theme-families.mjs, and fails on any required violation.
// Run: node design/review/theme-family-contrast.mjs
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const src = JSON.parse(readFileSync(new URL('packages/design-tokens/src/theme-families.source.json', root), 'utf8'));

const rgb = (hex) => {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
};
const lin = (c) => { const s = c / 255; return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4; };
const lum = (hex) => { const [r, g, b] = rgb(hex); return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b); };
const ratio = (a, b) => { const l1 = lum(a), l2 = lum(b); return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05); };
const mix = (a, b, percentA) => {
  const ca = rgb(a), cb = rgb(b), t = percentA / 100;
  return '#' + ca.map((v, i) => Math.round(v * t + cb[i] * (1 - t)).toString(16).padStart(2, '0')).join('');
};

const ON = { cinematic: '#0b0f16', editorial: '#ffffff' };
const results = [];
let fails = 0;

for (const family of src.families) {
  for (const mode of src.$meta.modes) {
    const p = family.modes[mode];
    const surface2 = mix(p.canvas, p.ink, mode === 'cinematic' ? 88 : 94);
    const surface3 = mix(p.canvas, p.ink, mode === 'cinematic' ? 80 : 88);
    const inkSoft = mix(p.ink, p.canvas, 78);
    const borderStrong = mix(p.accent, p.canvas, 80);
    const checks = [
      ['ink/canvas', ratio(p.ink, p.canvas), 7],
      ['ink/surface', ratio(p.ink, p.surface), 7],
      ['ink/surface2', ratio(p.ink, surface2), 4.5],
      ['ink/surface3', ratio(p.ink, surface3), 4.5],
      ['ink-soft/canvas', ratio(inkSoft, p.canvas), 4.5],
      ['accent/canvas', ratio(p.accent, p.canvas), 4.5],
      ['accent/surface', ratio(p.accent, p.surface), 4.5],
      ['accent/surface2', ratio(p.accent, surface2), 3],
      ['secondary/canvas', ratio(p.secondary, p.canvas), 3],
      ['tertiary/canvas', ratio(p.tertiary, p.canvas), 3],
      ['on-accent/accent', ratio(ON[mode], p.accent), 4.5],
      ['border-strong/canvas', ratio(borderStrong, p.canvas), 3],
    ];
    for (const [name, value, min] of checks) {
      const ok = value >= min;
      if (!ok) fails++;
      results.push({ family: family.id, mode, name, value: Number(value.toFixed(2)), min, ok });
    }
  }
}

// Structural guards for the two non-colour media. Print and forced-colors
// deliberately hand contrast to the user agent, so the gate checks that the
// rules are still present instead of pretending a token ratio applies there.
const style = (rel) => readFileSync(new URL(rel, root), 'utf8');
const componentsCss = style('packages/ui/src/styles/components.css');
const lightCss = style('packages/ui/src/styles/light.css');
const mediaChecks = [
  [
    'print forces Canvas / CanvasText',
    /@media print\s*\{[\s\S]*?background:\s*Canvas\s*!important;[\s\S]*?color:\s*CanvasText\s*!important/.test(componentsCss),
  ],
  [
    'forced-colors hides decorative light',
    /@media \(forced-colors:\s*active\)\s*\{[\s\S]*?\.ds-frame-halo[\s\S]*?display:\s*none/.test(lightCss),
  ],
  [
    'prefers-contrast: more strengthens rims',
    /@media \(prefers-contrast:\s*more\)\s*\{[\s\S]*?\.ds-frame-rim/.test(lightCss),
  ],
];
const missingMedia = mediaChecks.filter(([, ok]) => !ok);

const bad = results.filter((r) => !r.ok);
if (bad.length || missingMedia.length) {
  if (bad.length) console.log(`FAIL: ${bad.length} contrast violation(s)`);
  for (const r of bad) console.log(`  ${r.family} [${r.mode}] ${r.name}: ${r.value} < ${r.min}`);
  for (const [name] of missingMedia) console.log(`FAIL: missing ${name}`);
} else {
  console.log(
    `PASS: ${results.length} colour checks + ${mediaChecks.length} print/forced-colors guards, 0 violations (${src.families.length} families × 2 modes)`,
  );
}
process.exit(bad.length || missingMedia.length ? 1 : 0);
