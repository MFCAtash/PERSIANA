#!/usr/bin/env node
// Phase 5.16 "no outbound network call" audit.
//   node scripts/net-audit.mjs             source scan (always) + export scan (when apps/web/out exists)
// 1. Source: fetch/XMLHttpRequest/WebSocket/EventSource/sendBeacon/importScripts only to relative or same-origin targets,
//    no absolute http(s) URL inside src/ except the allow-list (schema.org namespace, spec links in comments).
// 2. Export (out/): every src/href/srcset/action/url() in HTML and CSS is relative or same-origin; <link rel=preconnect|dns-prefetch> to
//    other hosts is forbidden; the only external http(s) strings allowed are in <a href> to documentation/UNESCO links (navigation, not loading).
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(root, 'apps/web/src');
const OUT = process.env.NET_OUT ? resolve(process.env.NET_OUT) : join(root, 'apps/web/out');
const ALLOW_URL = [/^https?:\/\/schema\.org/, /^https?:\/\/www\.w3\.org\//, /^https?:\/\/localhost/, /^https?:\/\/(?:www\.)?unesco\.org/, /^https?:\/\/whc\.unesco\.org/];
let bad = 0;
const fail = (m) => { bad++; console.log(`  ✘ ${m}`); };
const walk = (p, re, out = []) => { for (const n of readdirSync(p)) { const f = join(p, n); statSync(f).isDirectory() ? walk(f, re, out) : re.test(f) && out.push(f); } return out; };

// ---- 1. source
const API = /\b(fetch|XMLHttpRequest|WebSocket|EventSource|sendBeacon|importScripts)\b/;
for (const f of walk(SRC, /\.(tsx?|mjs)$/)) {
  readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    const code = line.replace(/(^|\s)\/\/.*$/, '$1');
    if (API.test(code) && /["'`]https?:\/\//.test(code)) fail(`${relative(root, f)}:${i + 1} network API with an absolute URL`);
    for (const m of code.matchAll(/["'`](https?:\/\/[^"'`\s]+)["'`]/g)) {
      if (!ALLOW_URL.some((r) => r.test(m[1]))) fail(`${relative(root, f)}:${i + 1} absolute URL ${m[1]}`);
    }
  });
}
console.log('source scan done');

// ---- 2. export
if (existsSync(OUT)) {
  const external = (u) => /^(?:https?:)?\/\//.test(u) && !ALLOW_URL.some((r) => r.test(u.startsWith('//') ? `https:${u}` : u));
  let n = 0;
  for (const f of walk(OUT, /\.(html|css)$/)) {
    n++;
    const t = readFileSync(f, 'utf8');
    for (const m of t.matchAll(/\b(?:src|action|data|poster)="([^"]+)"/g)) if (external(m[1])) fail(`${relative(OUT, f)}: loads ${m[1]}`);
    for (const m of t.matchAll(/<link\b[^>]*>/g)) {
      const tag = m[0];
      const href = /href="([^"]+)"/.exec(tag)?.[1] ?? '';
      if (/rel="(?:stylesheet|preload|modulepreload|icon|preconnect|dns-prefetch|prefetch)"/.test(tag) && external(href)) fail(`${relative(OUT, f)}: <link> to ${href}`);
    }
    for (const m of t.matchAll(/url\(\s*['"]?([^)'"]+)/g)) if (external(m[1])) fail(`${relative(OUT, f)}: css url(${m[1]})`);
    for (const m of t.matchAll(/srcset="([^"]+)"/g)) for (const part of m[1].split(',')) if (external(part.trim().split(/\s+/)[0])) fail(`${relative(OUT, f)}: srcset ${part.trim()}`);
  }
  console.log(`export scan done (${n} html/css files)`);
} else console.log(`(no ${relative(root, OUT)} — run npm run build for the export scan)`);
console.log(bad ? `${bad} finding(s)` : 'no outbound network references');
process.exit(bad ? 1 : 0);
