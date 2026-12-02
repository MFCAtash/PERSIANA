#!/usr/bin/env node
// Roadmap 7.7 — switch the Journal article route on/off.
//   npm run journal:status | journal:enable | journal:disable
// Why a switch: with `output: 'export'`, a dynamic route whose generateStaticParams() returns [] was never build-tested
// (docs/phase-6/JOURNAL-ROUTE.md). So the route file is installed only once a listable article exists
// (status: published + verified: true + >= 1 source) — the same policy as src/lib/journal-model.ts.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const JOURNAL = join(root, 'content/journal');
const TEMPLATE = join(root, 'apps/web/templates/journal-article-page.tsx');
const ROUTE_DIR = join(root, 'apps/web/src/app/[locale]/(editorial)/journal/[slug]');
const ROUTE = join(ROUTE_DIR, 'page.tsx');

/** Dependency-free frontmatter policy check (mirrors isListable in journal-model.ts). */
export function frontmatterListable(text) {
  const m = /^\uFEFF?---\r?\n([\s\S]*?)\r?\n---/.exec(text);
  if (!m) return false;
  const fm = m[1].split(/\r?\n/).filter((l) => !/^\s*#/.test(l)).join('\n');
  const status = /^status:\s*["']?(\w+)/m.exec(fm)?.[1];
  const verified = /^verified:\s*(true)\b/m.test(fm);
  const sources = /^sources:\s*\n(?:\s+-\s+[\s\S]*?)(?=^\S|$(?![\s\S]))/m.exec(fm)?.[0].match(/^\s+-\s+title\s*:/gm)?.length ?? 0;
  return status === 'published' && verified && sources > 0;
}

export function scan(dir = JOURNAL) {
  if (!existsSync(dir)) return [];
  const out = [];
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('_')) continue;
    for (const loc of ['fa', 'en']) {
      const f = join(dir, d.name, `${loc}.mdx`);
      if (existsSync(f)) out.push({ slug: d.name, locale: loc, listable: frontmatterListable(readFileSync(f, 'utf8')) });
    }
  }
  return out;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const cmd = process.argv[2] ?? 'status';
  const items = scan();
  const listable = items.filter((i) => i.listable);
  const installed = existsSync(ROUTE);
  if (cmd === 'status') {
    console.log(`articles: ${items.length} file(s), ${listable.length} listable (published + verified + sourced)`);
    listable.forEach((i) => console.log(`  ✔ ${i.slug} (${i.locale})`));
    console.log(`route file: ${installed ? 'INSTALLED' : 'not installed'}`);
    if (listable.length > 0 && !installed) { console.log('✘ listable articles exist but the route is missing: their links would 404 -> run `npm run journal:enable`'); process.exit(1); }
    if (listable.length === 0 && installed) { console.log('✘ the route is installed but no article is listable: run `npm run journal:disable` (empty generateStaticParams is untested)'); process.exit(1); }
  } else if (cmd === 'enable') {
    if (listable.length === 0 && !process.argv.includes('--force')) { console.error('no listable article yet — publish + verify the first one (see docs/phase-7/JOURNAL.md)'); process.exit(1); }
    mkdirSync(ROUTE_DIR, { recursive: true });
    copyFileSync(TEMPLATE, ROUTE);
    console.log(`installed ${relative(root, ROUTE)}  — now run: npm run build`);
  } else if (cmd === 'disable') {
    if (installed) rmSync(ROUTE_DIR, { recursive: true, force: true });
    console.log('route removed');
  } else { console.error('usage: journal-enable.mjs status|enable|disable'); process.exit(2); }
}
