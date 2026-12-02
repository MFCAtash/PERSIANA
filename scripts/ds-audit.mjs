#!/usr/bin/env node
// Phase 5.16 "Design System only" audit — finds hand-written colours and arbitrary Tailwind values in the web app.
//   node scripts/ds-audit.mjs            (exit 1 on any finding)
// Rules for apps/web/src (+ packages/ui/src/styles/components.css):
//   1. no colour literals (#rgb, #rrggbb, rgb(), rgba(), hsl(), named colours in style props) — use tokens: var(--color-*)
//   2. no Tailwind arbitrary values (text-[#fff], w-[13px], bg-[...]) and no Tailwind colour utilities (bg-red-500 …)
//   3. no <style> tags and no inline `color`/`background` style props with literals
// Allowed: SVG geometry numbers, token references, `currentColor`, `transparent`, `inherit`.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const targets = [join(root, 'apps/web/src'), join(root, 'packages/ui/src/styles/components.css')];
const SKIP = [/\.test\./, /\/stories\//];
const files = [];
const walk = (p) => {
  const st = statSync(p);
  if (st.isDirectory()) return readdirSync(p).forEach((n) => walk(join(p, n)));
  if (/\.(tsx?|css)$/.test(p) && !SKIP.some((r) => r.test(p))) files.push(p);
};
targets.forEach(walk);

const RULES = [
  ['colour literal', /#[0-9a-fA-F]{3,8}\b(?![0-9a-zA-Z-])/g],
  ['colour function', /\b(?:rgba?|hsla?|oklch|lab|lch)\(\s*[\d.]/g],
  ['tailwind arbitrary value', /\b(?:[a-z-]+:)*(?:bg|text|border|w|h|p|m|gap|top|left|right|bottom|inset|min-w|min-h|max-w|max-h)-\[[^\]]+\]/g],
  ['tailwind colour utility', /\b(?:bg|text|border|ring|fill|stroke)-(?:red|blue|green|gray|grey|slate|zinc|neutral|stone|amber|yellow|orange|teal|cyan|sky|indigo|violet|purple|pink|rose|white|black)(?:-\d{2,3})?\b/g],
  ['<style> tag', /<style[\s>]/g],
];
let bad = 0;
for (const f of files) {
  const src = readFileSync(f, 'utf8').split('\n');
  src.forEach((line, i) => {
    const code = line.replace(/\/\*.*?\*\//g, '').replace(/(^|\s)\/\/.*$/, '$1');
    for (const [name, re] of RULES) {
      re.lastIndex = 0;
      for (const m of code.matchAll(re)) { bad++; console.log(`  ✘ ${relative(root, f)}:${i + 1}  ${name}: ${m[0]}`); }
    }
  });
}
console.log(`${files.length} files audited, ${bad} finding(s)`);
process.exit(bad ? 1 : 0);
