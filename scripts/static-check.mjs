#!/usr/bin/env node
// Offline cross-check for code that has not been compiled yet (no install needed):  node scripts/static-check.mjs
// 1. every named import from '@persiana/ui' / '@persiana/shared-utils' / '@persiana/search' exists in that package's index
// 2. every relative or '@/…' import resolves to a file, and each named import exists as an export there
// 3. every t('key') call finds its key in messages/fa.json and en.json (namespace from useTranslations/getTranslations in the same file)
// 4. JSX props passed to @persiana/ui components are declared in the component's props (best effort, by name)
// It is a safety net, not a replacement for `npm run typecheck`.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WEB = join(root, 'apps/web');
const SRC = join(WEB, 'src');
const walk = (p, out = []) => { for (const n of readdirSync(p)) { if (n === 'node_modules') continue; const f = join(p, n); statSync(f).isDirectory() ? walk(f, out) : /\.(tsx?|mjs)$/.test(f) && out.push(f); } return out; };
let bad = 0;
const fail = (f, m) => { bad++; console.log(`  ✘ ${relative(root, f)}: ${m}`); };

// ---- export tables
function exportsOf(file, seen = new Set()) {
  if (seen.has(file) || !existsSync(file)) return new Set();
  seen.add(file);
  const t = readFileSync(file, 'utf8');
  const names = new Set();
  for (const m of t.matchAll(/export\s+(?:async\s+)?(?:function|const|let|class|interface|type|enum)\s+(\w+)/g)) names.add(m[1]);
  for (const m of t.matchAll(/export\s+const\s*\{([^}]+)\}\s*=/g)) for (const part of m[1].split(',')) { const n = part.trim().split(':').pop().trim(); if (n) names.add(n); }
  for (const m of t.matchAll(/export\s+(?:type\s*)?\{([^}]+)\}(?:\s*from\s*'([^']+)')?/g)) for (const part of m[1].split(',')) { const n = part.trim().split(/\s+as\s+/).pop().trim(); if (n) names.add(n); }
  for (const m of t.matchAll(/export\s+type\s*\{([^}]+)\}\s*from/g)) for (const part of m[1].split(',')) names.add(part.trim().split(/\s+as\s+/).pop().trim());
  for (const m of t.matchAll(/export\s+(?:type\s*)?\*\s*from\s*'([^']+)'/g)) { const r = resolveImport(file, m[1]); if (r) exportsOf(r, seen).forEach((n) => names.add(n)); }
  if (/export\s+default/.test(t)) names.add('default');
  return names;
}
function resolveImport(from, spec) {
  const base = spec.startsWith('@/') ? join(SRC, spec.slice(2)) : resolve(dirname(from), spec);
  for (const c of [base, `${base}.ts`, `${base}.tsx`, `${base}.mjs`, `${base}.json`, join(base, 'index.ts'), join(base, 'index.tsx')]) if (existsSync(c) && statSync(c).isFile()) return c;
  return null;
}
const PKG = { '@persiana/ui': 'packages/ui/src/index.ts', '@persiana/shared-utils': 'packages/shared-utils/src/index.ts', '@persiana/search': 'packages/search/src/index.ts', '@persiana/api-client': 'packages/api-client/src/index.ts' };
const pkgExports = Object.fromEntries(Object.entries(PKG).map(([k, v]) => [k, exportsOf(join(root, v))]));

// ---- messages
const fa = JSON.parse(readFileSync(join(WEB, 'messages/fa.json'), 'utf8'));
const en = JSON.parse(readFileSync(join(WEB, 'messages/en.json'), 'utf8'));
const has = (o, path) => path.split('.').reduce((a, k) => (a && typeof a === 'object' && k in a ? a[k] : undefined), o) !== undefined;

// ---- ui component props (best effort)
const uiDir = join(root, 'packages/ui/src');
const uiSrc = walk(uiDir).map((f) => [f, readFileSync(f, 'utf8')]);

let n = 0;
for (const f of walk(SRC).concat(walk(join(WEB, 'tests')), walk(join(WEB, 'e2e')))) {
  n++;
  const t = readFileSync(f, 'utf8');
  // 1 + 2: imports
  for (const m of t.matchAll(/import\s+(type\s+)?(?:(\w+)\s*,?\s*)?(?:\{([^}]*)\})?\s*from\s*'([^']+)'/g)) {
    const [, , , named, spec] = m;
    if (/^(react|next|vitest|@playwright|@axe-core|node:|zod|yaml|next-intl)/.test(spec) || spec.startsWith('next/') || spec.startsWith('next-intl/')) continue;
    const list = (named ?? '').split(',').map((s) => s.trim().replace(/^type\s+/, '').split(/\s+as\s+/)[0]).filter(Boolean);
    if (PKG[spec]) { for (const nme of list) if (!pkgExports[spec].has(nme)) fail(f, `'${nme}' is not exported by ${spec}`); continue; }
    if (spec.startsWith('.') || spec.startsWith('@/')) {
      const r = resolveImport(f, spec);
      if (!r) { fail(f, `cannot resolve '${spec}'`); continue; }
      if (/\.json$/.test(r)) continue;
      const ex = exportsOf(r);
      for (const nme of list) if (!ex.has(nme)) fail(f, `'${nme}' is not exported by ${spec}`);
    }
  }
  // 3: message keys
  if (/\.tsx?$/.test(f) && !f.includes('/tests/') && !f.includes('/e2e/')) {
    const nsVars = []; const dynamic = new Set();
    for (const m of t.matchAll(/(?:const|let)\s+(\w+)\s*=\s*(?:await\s+)?(?:useTranslations|getTranslations)\(\s*(?:\{[^}]*namespace:\s*)?'(\w+)'/g)) nsVars.push([m[1], m[2]]);
    for (const m of t.matchAll(/const\s*\[([^\]]+)\]\s*=\s*await\s+Promise\.all\(\[([\s\S]*?)\]\)/g)) {
      const names = m[1].split(',').map((s) => s.trim());
      const calls = [...m[2].matchAll(/getTranslations\(\{[^}]*\}\)/g)].map((x) => x[0]);
      calls.forEach((c, i) => { const lit = /namespace:\s*'(\w+)'/.exec(c); if (names[i] && lit) nsVars.push([names[i], lit[1]]); else if (names[i]) dynamic.add(names[i]); });
    }
    const byVar = new Map();
    for (const [v, ns] of nsVars) if (!dynamic.has(v)) byVar.set(v, [...(byVar.get(v) ?? []), ns]);
    for (const [v, nss] of byVar) {
      for (const m of t.matchAll(new RegExp(`\\b${v}(?:\\.raw|\\.has)?\\(\\s*'([\\w.]+)'`, 'g'))) {
        for (const [lang, obj] of [['fa', fa], ['en', en]]) if (!nss.some((ns) => has(obj, `${ns}.${m[1]}`))) fail(f, `message ${nss.join('|')}.${m[1]} missing in ${lang}.json`);
      }
      for (const m of t.matchAll(new RegExp(`\\b${v}\\(\`([\\w]+)_\\$\\{`, 'g'))) {
        const keys = nss.flatMap((ns) => Object.keys(fa[ns] ?? {})).filter((k) => k.startsWith(`${m[1]}_`));
        if (keys.length === 0) fail(f, `dynamic message ${nss.join('|')}.${m[1]}_* has no keys`);
      }
    }
  }
  // 4: ui component props
  for (const m of t.matchAll(/<([A-Z]\w+)\s([^>]*?)\/?>/gs)) {
    const comp = m[1];
    if (!pkgExports['@persiana/ui'].has(comp)) continue;
    const def = uiSrc.find(([, s]) => new RegExp(`export\\s+function\\s+${comp}\\b`).test(s));
    if (!def) continue;
    const s = def[1];
    const at = s.indexOf(`export function ${comp}`);
    const sig = s.slice(at, at + 4000); // long components read some props late in the body
    const passesRest = /\.\.\.rest|\.\.\.props/.test(sig.split('\n').slice(0, 6).join(' '));
    const attrs = [...m[2].matchAll(/(?:^|\s)([a-zA-Z][\w-]*)=/g)].map((x) => x[1]).filter((a) => !/^(data-|aria-|key$|className$|style$|id$|role$|children$)/.test(a));
    for (const a of attrs) if (!new RegExp(`\\b${a}\\b`).test(sig) && !passesRest) fail(f, `<${comp}> prop '${a}' not found in its signature`);
  }
}
// 5: every literal class name used in apps/web (and the page-level ones in packages/ui) must exist in a stylesheet
const css = [
  'packages/ui/src/styles/ui.css',
  'packages/ui/src/styles/components.css',
  'packages/ui/src/styles/haft-eghlim.css',
  'packages/ui/src/styles/light.css',
  'packages/ui/src/styles/motion.css',
  'packages/design-tokens/src/maqams.css',
  'packages/design-tokens/src/theme-families.css',
  'apps/web/src/app/globals.css',
  'apps/web/src/app/stories.css',
  'apps/web/src/components/home-showcase.css',
].map((f) => readFileSync(join(root, f), 'utf8')).join('\n');
const known = new Set([...css.matchAll(/\.([a-zA-Z_][\w-]*)/g)].map((m) => m[1]));
const IGNORE = /^(ui|is-|btn-|badge-|t-|ui-)$/; // prefixes are checked below
for (const f of walk(SRC)) {
  if (!/\.tsx$/.test(f)) continue;
  const t = readFileSync(f, 'utf8');
  for (const m of t.matchAll(/className=(?:"([^"]+)"|\{'([^']+)'\})/g)) {
    for (const c of (m[1] ?? m[2]).split(/\s+/).filter(Boolean)) if (!known.has(c)) fail(f, `class '${c}' is not defined in any stylesheet`);
  }
}
// 6: files that use client-only React APIs must start with 'use client' (otherwise `next build` fails when a Server Component
//    reaches them, e.g. through the @persiana/ui barrel). hooks.ts is exempt: it is only imported by client modules.
const CLIENT_ONLY = /\b(useState|useEffect|useLayoutEffect|useRef|useReducer|useContext|useSyncExternalStore|useTransition|useOptimistic|createPortal|usePathname|useRouter|useSearchParams|useTranslations)\b/;
for (const f of [...walk(SRC), ...walk(join(root, 'packages/ui/src'))]) {
  if (!/\.tsx$/.test(f) || f.replace(/\\/g, '/').includes('/stories/')) continue;
  const t = readFileSync(f, 'utf8');
  const importsHook = /import[^;]*\{[^}]*\b(useState|useEffect|useLayoutEffect|useRef|useReducer|useContext|useSyncExternalStore|useTransition|useOptimistic|usePathname|useRouter|useSearchParams)\b[^}]*\}\s*from/.test(t) || /createPortal/.test(t) || /import[^;]*\buseTranslations\b[^;]*from 'next-intl'/.test(t);
  const isClient = /^\s*(\/\*[\s\S]*?\*\/\s*)?['"]use client['"]/.test(t);
  if (importsHook && !isClient) fail(f, "uses client-only React/Next APIs but has no 'use client' directive");
}
console.log(`${n} files cross-checked, ${bad} problem(s)`);
process.exit(bad ? 1 : 0);
