#!/usr/bin/env node
// Generates theme-families.css from theme-families.source.json. Dependency-free.
// It NEVER touches tokens.css or build.mjs — the output is an additive layer.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const src = JSON.parse(readFileSync(resolve(here, '../src/theme-families.source.json'), 'utf8'));
const out = resolve(here, '../src/theme-families.css');
const families = src.families;
const ids = families.map((f) => f.id);
const modeOf = (mode) => (mode === 'cinematic' ? 'dark' : 'light');
const status = (mode) => mode === 'cinematic'
  ? { success: '#7ED0A4', error: '#F08C82', warning: '#E8BD63', info: '#86BEEA' }
  : { success: '#2E6B4D', error: '#A3302A', warning: '#664200', info: '#234B73' };

const lines = [];
const push = (s = '') => lines.push(s);

push('/* PERSIANA · Theme Families (ADR-0019) — GENERATED from theme-families.source.json.');
push('   Do not edit by hand. Load AFTER tokens.css, ui.css, components.css and maqams.css.');
push('   data-theme remains dark|editorial (ADR-0003); data-maqam carries the family.');
push('   Usage: <html data-theme="editorial" data-maqam="shushtar-water" data-mode="editorial"> */');
push();

for (const family of families) {
  for (const mode of src.$meta.modes) {
    const p = family.modes[mode];
    const st = status(mode);
    const dark = mode === 'cinematic';
    const mixWith = dark ? 'white' : 'black';
    push(`[data-maqam='${family.id}'][data-mode='${mode}'] {`);
    push(`  color-scheme: ${modeOf(mode)};`);
    push(`  --tf-canvas: ${p.canvas};`);
    push(`  --tf-surface: ${p.surface};`);
    push(`  --tf-ink: ${p.ink};`);
    push(`  --tf-accent: ${p.accent};`);
    push(`  --tf-secondary: ${p.secondary};`);
    push(`  --tf-tertiary: ${p.tertiary};`);
    push(`  --tf-surface1: var(--tf-surface);`);
    push(`  --tf-surface2: color-mix(in srgb, var(--tf-canvas) 88%, var(--tf-ink));`);
    push(`  --tf-surface3: color-mix(in srgb, var(--tf-canvas) 80%, var(--tf-ink));`);
    push(`  --tf-ink-soft: color-mix(in srgb, var(--tf-ink) 78%, var(--tf-canvas));`);
    push(`  --tf-accent-strong: color-mix(in srgb, var(--tf-accent) 82%, ${dark ? 'white' : 'black'});`);
    push(`  --tf-accent-hover: color-mix(in srgb, var(--tf-accent) 88%, ${mixWith});`);
    push(`  --tf-accent-active: color-mix(in srgb, var(--tf-accent) 80%, ${dark ? 'black' : 'black'});`);
    push(`  --tf-on-accent: ${dark ? '#0b0f16' : '#ffffff'};`);
    push(`  --tf-border-strong: color-mix(in srgb, var(--tf-accent) 80%, var(--tf-canvas));`);
    push(`  --tf-focus: var(--tf-secondary);`);
    push(`  --tf-state-hover: color-mix(in srgb, var(--tf-accent) 10%, transparent);`);
    push(`  --tf-state-selected: color-mix(in srgb, var(--tf-accent) 14%, transparent);`);
    push(`  --tf-success: ${st.success};`);
    push(`  --tf-error: ${st.error};`);
    push(`  --tf-warning: ${st.warning};`);
    push(`  --tf-info: ${st.info};`);
    push('}');
    push();
  }
}

// One mapping for all 12 families × 2 modes, so no semantic token is invented.
const selector = (mode) => `:is(${ids.map((id) => `[data-maqam='${id}']`).join(', ')})[data-mode='${mode}']`;
push('/* Generic re-pointing: family ingredients → semantic tokens. */');
push(`${selector('cinematic')},`);
push(`${selector('editorial')} {`);
push('  --color-bg-canvas: var(--tf-canvas);');
push('  --color-bg-surface1: var(--tf-surface1);');
push('  --color-bg-surface2: var(--tf-surface2);');
push('  --color-bg-surface3: var(--tf-surface3);');
push('  --color-bg-overlay: color-mix(in srgb, var(--tf-canvas) 76%, transparent);');
push('  --color-bg-scrim: color-mix(in srgb, var(--tf-canvas) 90%, transparent);');
push('  --color-text-primary: var(--tf-ink);');
push('  --color-text-secondary: var(--tf-ink-soft);');
push('  --color-text-accent: var(--tf-accent);');
push('  --color-text-accent-strong: var(--tf-accent-strong);');
push('  --color-text-on-accent: var(--tf-on-accent);');
push('  --color-text-on-overlay: var(--tf-ink);');
push('  --color-text-disabled: color-mix(in srgb, var(--tf-ink) 45%, var(--tf-canvas));');
push('  --color-text-link: var(--tf-accent);');
push('  --color-text-link-hover: var(--tf-accent-strong);');
push('  --color-border-subtle: color-mix(in srgb, var(--tf-ink) 16%, transparent);');
push('  --color-border-strong: var(--tf-border-strong);');
push('  --color-border-accent: var(--tf-accent);');
push('  --color-accent-primary: var(--tf-accent);');
push('  --color-accent-primary-hover: var(--tf-accent-hover);');
push('  --color-accent-primary-active: var(--tf-accent-active);');
push('  --color-accent-secondary: var(--tf-secondary);');
push('  --color-accent-tertiary: var(--tf-tertiary);');
push('  --color-state-hover: var(--tf-state-hover);');
push('  --color-state-active: color-mix(in srgb, var(--tf-accent) 18%, transparent);');
push('  --color-state-selected: var(--tf-state-selected);');
push('  --color-state-disabled-bg: color-mix(in srgb, var(--tf-ink) 6%, transparent);');
push('  --color-focus-ring: var(--tf-focus);');
push('  --color-focus-offset: var(--tf-canvas);');
push('  --color-status-success-fg: var(--tf-success);');
push('  --color-status-success-bg: color-mix(in srgb, var(--tf-success) 12%, transparent);');
push('  --color-status-error-fg: var(--tf-error);');
push('  --color-status-error-bg: color-mix(in srgb, var(--tf-error) 12%, transparent);');
push('  --color-status-warning-fg: var(--tf-warning);');
push('  --color-status-warning-bg: color-mix(in srgb, var(--tf-warning) 12%, transparent);');
push('  --color-status-info-fg: var(--tf-info);');
push('  --color-status-info-bg: color-mix(in srgb, var(--tf-info) 12%, transparent);');
push('  --color-ornament-primary: var(--tf-accent);');
push('  --color-ornament-secondary: var(--tf-secondary);');
push('  --color-ornament-subtle: color-mix(in srgb, var(--tf-accent) 14%, transparent);');
push('  --color-ornament-relief: color-mix(in srgb, var(--tf-ink) 2%, transparent);');
push('  background-color: var(--tf-canvas);');
push('  color: var(--tf-ink);');
push('}');
push();

writeFileSync(out, lines.join('\n'), 'utf8');
console.log(`theme-families.css written: ${families.length} families × 2 modes → ${lines.length} lines`);
