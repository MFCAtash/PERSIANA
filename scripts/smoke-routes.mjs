#!/usr/bin/env node
// Audits the static export (apps/web/out) — the automated version of "open /fa/ and /en/ and look".
//   node scripts/smoke-routes.mjs            after `npm run build`
// Per page: lang/dir, data-theme (per routes.json; work detail = editorial), exactly one <h1>, non-empty <title>,
// robots noindex while content is unverified, no "undefined/NaN/[object Object]" in visible text,
// every internal href and local <img>/<script>/<link> target exists in the export.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { scan as scanJournal } from './journal-enable.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = process.env.SMOKE_OUT ? resolve(process.env.SMOKE_OUT) : join(root, 'apps/web/out');
const INDEXING = process.env.NEXT_PUBLIC_ALLOW_INDEXING === 'true';
if (!existsSync(OUT)) { console.error(`✘ ${OUT} not found — run npm run build first`); process.exit(1); }

const slugs = existsSync(join(root, 'content/heritage'))
  ? readdirSync(join(root, 'content/heritage')).filter((d) => !d.startsWith('_') && statSync(join(root, 'content/heritage', d)).isDirectory())
  : [];
// Static routes + themes come from the app's own list (apps/web/src/lib/routes.json) so the audit can never drift from the code.
const staticRoutes = JSON.parse(readFileSync(join(root, 'apps/web/src/lib/routes.json'), 'utf8'));
const pages = [];
for (const loc of ['fa', 'en']) {
  const dir = loc === 'fa' ? 'rtl' : 'ltr';
  for (const r of staticRoutes) pages.push({ path: `/${loc}${r.path}`, loc, dir, theme: r.theme });
  for (const s of slugs) pages.push({ path: `/${loc}/works/${s}/`, loc, dir, theme: 'editorial' });
}
// Journal articles are generated from content, not routes.json: list every listable article file.
for (const a of scanJournal().filter((i) => i.listable)) {
  pages.push({ path: `/${a.locale}/journal/${a.slug}/`, loc: a.locale, dir: a.locale === 'fa' ? 'rtl' : 'ltr', theme: 'editorial' });
}
const fileFor = (p) => join(OUT, decodeURIComponent(p.split('#')[0].split('?')[0]), p.endsWith('/') || !/\.[a-z0-9]+$/i.test(p) ? 'index.html' : '');
const strip = (h) => h.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '').replace(/<[^>]+>/g, ' ');

let errors = 0; let warnings = 0;
const fail = (p, m) => { errors++; console.log(`  ✘ ${p} — ${m}`); };
const warn = (p, m) => { warnings++; console.log(`  ! ${p} — ${m}`); };
const checkedLinks = new Set();

for (const pg of pages) {
  const f = join(OUT, pg.path, 'index.html');
  if (!existsSync(f)) { fail(pg.path, 'page missing from export'); continue; }
  const html = readFileSync(f, 'utf8');
  const root_ = /<html\b[^>]*>/i.exec(html)?.[0] ?? '';
  if (!new RegExp(`lang="${pg.loc}"`).test(root_)) fail(pg.path, `html lang is not ${pg.loc}`);
  if (!new RegExp(`dir="${pg.dir}"`).test(root_)) fail(pg.path, `html dir is not ${pg.dir}`);
  if (!new RegExp(`data-theme="${pg.theme}"`).test(root_)) fail(pg.path, `data-theme is not ${pg.theme}`);
  const h1 = (html.match(/<h1\b/gi) ?? []).length;
  if (h1 !== 1) fail(pg.path, `${h1} <h1> elements (expected 1)`);
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1]?.trim();
  if (!title) fail(pg.path, 'empty <title>');
  if (!INDEXING && !/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) warn(pg.path, 'no noindex meta (content is unverified; keep noindex until content:release passes)');
  const text = strip(html);
  for (const bad of ['undefined', 'NaN', '[object Object]', 'null']) if (new RegExp(`(^|\\s)${bad.replace(/[[\]]/g, '\\$&')}(\\s|$)`).test(text)) fail(pg.path, `visible text contains "${bad}"`);
  if (!/<main\b/i.test(html)) warn(pg.path, 'no <main> landmark');
  for (const m of html.matchAll(/\b(?:href|src)="(\/[^"#?][^"]*)"/g)) {
    const url = m[1]; if (url.startsWith('//') || checkedLinks.has(url)) continue; checkedLinks.add(url);
    const target = fileFor(url);
    if (!existsSync(target)) fail(pg.path, `broken local reference ${url}`);
  }
}
// robots.txt / sitemap.xml (roadmap 5.12): closed until the release gate
const robots = existsSync(join(OUT, 'robots.txt')) ? readFileSync(join(OUT, 'robots.txt'), 'utf8') : null;
if (robots === null) fail('/robots.txt', 'missing from export');
else if (!INDEXING && !/Disallow:\s*\/\s*$/m.test(robots)) fail('/robots.txt', 'must disallow everything while indexing is off');
const sitemap = existsSync(join(OUT, 'sitemap.xml')) ? readFileSync(join(OUT, 'sitemap.xml'), 'utf8') : null;
if (sitemap === null) fail('/sitemap.xml', 'missing from export');
else if (!INDEXING && /<loc>/.test(sitemap)) fail('/sitemap.xml', 'must be empty while indexing is off');
console.log(`${pages.length} pages checked, ${checkedLinks.size} distinct local references, ${errors} error(s), ${warnings} warning(s)`);
process.exit(errors ? 1 : 0);
