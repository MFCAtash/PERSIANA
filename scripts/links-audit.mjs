#!/usr/bin/env node
// Roadmap 7.2 — link / hreflang / canonical / sitemap audit of the STATIC EXPORT.
//   npm run build && node scripts/links-audit.mjs [--dir=apps/web/out] [--indexing]
// Checks (no dependencies):
//   1. every internal <a href> resolves to a file in the export (fa/en pages, assets, anchors to existing ids)
//   2. every page has canonical + hreflang fa/en/x-default; hreflang is reciprocal (fa<->en point at each other)
//   3. noindex pages are not in sitemap.xml; with --indexing every sitemap URL exists and is not noindex
//   4. every page has exactly one <h1>, a <title> and <html lang dir> matching its locale
// Exit 1 on any problem.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.split('=')[1];
const dir = resolve(root, arg('dir') ?? 'apps/web/out');
const indexing = process.argv.includes('--indexing');

export function listHtml(base) {
  const out = [];
  const walk = (p) => { for (const n of readdirSync(p)) { const f = join(p, n); statSync(f).isDirectory() ? walk(f) : /\.html$/.test(n) && out.push(f); } };
  walk(base);
  return out;
}
const attr = (tag, name) => new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i').exec(tag)?.slice(2).find((v) => v !== undefined);
const tags = (html, name) => [...html.matchAll(new RegExp(`<${name}\\b[^>]*>`, 'gi'))].map((m) => m[0]);
const ids = (html) => new Set([...html.matchAll(/\sid\s*=\s*"([^"]+)"/g)].map((m) => m[1]));

/** URL path ("/fa/works/x/") -> file in the export, or null */
export function resolveFile(base, urlPath) {
  const p = decodeURIComponent(urlPath.split('#')[0].split('?')[0]);
  const cands = [join(base, p), join(base, p, 'index.html'), join(base, `${p}.html`)];
  return cands.find((c) => existsSync(c) && statSync(c).isFile()) ?? null;
}

export function audit(base, { indexing = false } = {}) {
  const problems = [];
  const bad = (f, m) => problems.push(`${relative(base, f)}: ${m}`);
  const pages = listHtml(base).filter((f) => !/\/(404|_not-found)[^/]*\.html$/.test(f) && !/404\.html$/.test(f));
  const info = new Map();
  for (const f of pages) {
    const html = readFileSync(f, 'utf8');
    const rel = relative(base, f).replace(/\\/g, '/');
    let urlPath = '/' + rel.replace(/(?:^|\/)index\.html$/, '').replace(/\.html$/, '');
    if (!urlPath.endsWith('/')) urlPath += '/';
    info.set(f, { html, urlPath, ids: ids(html) });
  }
  const origin = (u) => { try { return new URL(u, 'http://x.invalid').pathname; } catch { return u; } };
  for (const [f, { html, urlPath, ids: own }] of info) {
    const locale = urlPath.split('/')[1];
    if (['fa', 'en'].includes(locale)) {
      const h1 = (html.match(/<h1\b/gi) ?? []).length;
      if (h1 !== 1) bad(f, `expected exactly one <h1>, found ${h1}`);
      if (!/<title>[^<]+<\/title>/i.test(html)) bad(f, 'missing <title>');
    }
    const htmlTag = tags(html, 'html')[0] ?? '';
    if (['fa', 'en'].includes(locale)) {
      if (attr(htmlTag, 'lang') !== locale) bad(f, `<html lang> is "${attr(htmlTag, 'lang')}", expected "${locale}"`);
      const dirAttr = attr(htmlTag, 'dir');
      if (dirAttr !== (locale === 'fa' ? 'rtl' : 'ltr')) bad(f, `<html dir> is "${dirAttr}"`);
      const links = tags(html, 'link');
      const canon = links.find((l) => attr(l, 'rel') === 'canonical');
      if (!canon) bad(f, 'missing canonical');
      else if (origin(attr(canon, 'href')) !== urlPath) bad(f, `canonical ${attr(canon, 'href')} != page path ${urlPath}`);
      const alts = Object.fromEntries(links.filter((l) => attr(l, 'rel') === 'alternate' && attr(l, 'hreflang')).map((l) => [attr(l, 'hreflang'), origin(attr(l, 'href'))]));
      for (const k of ['fa', 'en', 'x-default']) if (!alts[k]) bad(f, `missing hreflang ${k}`);
      const rest = urlPath.replace(/^\/(fa|en)/, '');
      if (alts.fa && alts.fa !== `/fa${rest}`) bad(f, `hreflang fa ${alts.fa} != /fa${rest}`);
      if (alts.en && alts.en !== `/en${rest}`) bad(f, `hreflang en ${alts.en} != /en${rest}`);
      for (const other of ['fa', 'en']) if (!resolveFile(base, `/${other}${rest}`)) bad(f, `hreflang target /${other}${rest} does not exist in the export`);
    }
    for (const a of tags(html, 'a')) {
      const href = attr(a, 'href');
      if (!href || /^(mailto:|tel:|javascript:|https?:|\/\/)/i.test(href)) continue;
      if (href.startsWith('#')) { if (href.length > 1 && !own.has(decodeURIComponent(href.slice(1)))) bad(f, `anchor ${href} has no target on the page`); continue; }
      const target = resolveFile(base, href.startsWith('/') ? href : join(urlPath, href));
      if (!target) { bad(f, `broken internal link ${href}`); continue; }
      const frag = href.split('#')[1];
      if (frag && target.endsWith('.html') && !(info.get(target)?.ids ?? ids(readFileSync(target, 'utf8'))).has(decodeURIComponent(frag))) bad(f, `link ${href}: id "${frag}" not found in target`);
    }
  }
  const sm = join(base, 'sitemap.xml');
  if (existsSync(sm)) {
    const urls = [...readFileSync(sm, 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => origin(m[1]));
    for (const u of urls) {
      const file = resolveFile(base, u);
      if (!file) { problems.push(`sitemap.xml: ${u} does not exist in the export`); continue; }
      if (/<meta[^>]+name="robots"[^>]+noindex/i.test(readFileSync(file, 'utf8'))) problems.push(`sitemap.xml: ${u} is noindex`);
    }
    if (indexing && urls.length === 0) problems.push('sitemap.xml is empty but --indexing was requested (build with NEXT_PUBLIC_ALLOW_INDEXING=true)');
  } else if (indexing) problems.push('sitemap.xml missing in the export');
  return { pages: pages.length, problems };
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (!existsSync(dir)) { console.error(`no export at ${relative(root, dir)} — run npm run build first`); process.exit(2); }
  const { pages, problems } = audit(dir, { indexing });
  problems.forEach((p) => console.log('  ✘ ' + p));
  console.log(`links-audit: ${pages} pages, ${problems.length} problem(s)`);
  process.exit(problems.length ? 1 : 0);
}
