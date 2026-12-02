#!/usr/bin/env python3
"""Screenshots + layout measurements of the server-rendered site (see render.tsx).
  python3 tools/ssr-render/shoot.py <siteDir> <publicDir> <outDir> [--widths 360,390,...]
Serves siteDir with publicDir's assets (fonts, media, ornaments, brand, data) on localhost, opens every page in Chromium for each width and writes
<outDir>/<locale>/<width>/<page>.jpg plus layout-report.json and PROBLEMS.md. Client-side behaviour is NOT exercised (no JavaScript bundle)."""
import http.server, json, os, socketserver, sys, threading, functools, re
from playwright.sync_api import sync_playwright

site, public, out = [os.path.abspath(a) for a in sys.argv[1:4]]
widths = [360, 390, 768, 1024, 1440, 1920]
if '--widths' in sys.argv: widths = [int(x) for x in sys.argv[sys.argv.index('--widths') + 1].split(',')]

class H(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        p = path.split('?')[0].split('#')[0]
        for top in ('fonts', 'media', 'ornaments', 'brand', 'data', 'og', 'assets'):
            if p.startswith('/' + top + '/'): return os.path.join(public, p.lstrip('/'))
        if p in ('/favicon.svg', '/favicon.ico', '/apple-touch-icon.png'): return os.path.join(public, p.lstrip('/'))
        return os.path.join(site, p.lstrip('/'))
    def log_message(self, *a): pass

httpd = socketserver.ThreadingTCPServer(('127.0.0.1', 0), H); httpd.daemon_threads = True
port = httpd.server_address[1]; threading.Thread(target=httpd.serve_forever, daemon=True).start()

pages = []
for locale in ('fa', 'en'):
    for root, _, files in os.walk(os.path.join(site, locale)):
        if 'index.html' in files:
            rel = os.path.relpath(root, os.path.join(site, locale)); pages.append((locale, '/' if rel == '.' else '/' + rel + '/'))
pages.sort()

MEASURE = """() => {
  const de = document.documentElement, vw = de.clientWidth;
  const off = [...document.querySelectorAll('body *')].filter(el => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 1 || r.left < -1); }).slice(0, 5).map(el => el.tagName.toLowerCase() + '.' + String(el.className).slice(0, 40));
  const hdr = document.querySelector('.site-hdr'), nav = document.querySelector('.site-hdr nav');
  const links = nav ? [...nav.querySelectorAll('a')].filter(l => l.offsetParent !== null) : [];
  const tops = new Set(links.map(l => Math.round(l.getBoundingClientRect().top)));
  const hdrKids = hdr ? [...hdr.querySelectorAll('a,button')].filter(e => e.offsetParent !== null).map(e => e.getBoundingClientRect()) : [];
  const T = vw < 1024 ? 44 : 24; // coarse pointers: 44px (roadmap 5.11); fine pointers: 24px (WCAG 2.5.8 minimum)
  const small = [...document.querySelectorAll('button, a, select, input')].filter(e => e.offsetParent !== null && !e.closest('.skip')).map(e => ({ e, r: e.getBoundingClientRect() })).filter(x => x.r.height < T && x.r.width < T).map(x => (x.e.getAttribute('aria-label') || x.e.textContent || x.e.tagName).trim().slice(0, 24) + ' ' + Math.round(x.r.width) + 'x' + Math.round(x.r.height));
  const broken = [...document.images].filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
  return { dir: de.dir, lang: de.lang, theme: de.getAttribute('data-theme'), overflowX: de.scrollWidth - vw, offscreen: off, headerHeight: hdr ? Math.round(hdr.getBoundingClientRect().height) : null,
    navVisible: links.length, navWraps: tops.size > 1, headerOverlaps: hdrKids.some((a, i) => hdrKids.some((b, j) => j > i && a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)),
    smallTargets: small, h1: document.querySelectorAll('h1').length, images: document.images.length, brokenImages: broken,
    fonts: ['Amiri', 'Lateef'].map(f => f + ':' + document.fonts.check('16px ' + f)).join(','), pageHeight: de.scrollHeight };
}"""

report = []
with sync_playwright() as p:
    b = p.chromium.launch()
    for w in widths:
        ctx = b.new_context(viewport={'width': w, 'height': 900}, device_scale_factor=1, has_touch=w < 1024, is_mobile=w < 768)
        page = ctx.new_page(); errs = []; failed = []
        page.on('console', lambda m: errs.append(m.text[:160]) if m.type == 'error' else None)
        page.on('requestfailed', lambda r: failed.append(r.url))
        page.on('response', lambda r: failed.append(f'{r.status} {r.url}') if r.status >= 400 else None)
        for locale, path in pages:
            errs.clear(); failed.clear()
            page.goto(f'http://127.0.0.1:{port}/{locale}{path}', wait_until='networkidle')
            page.evaluate('document.fonts.ready')
            m = page.evaluate(MEASURE)
            name = 'home' if path == '/' else path.strip('/').replace('/', '-')
            d = os.path.join(out, locale, str(w)); os.makedirs(d, exist_ok=True)
            page.screenshot(path=os.path.join(d, name + '.jpg'), type='jpeg', quality=72, full_page=True)
            report.append({'locale': locale, 'width': w, 'page': name, **m, 'consoleErrors': list(errs), 'failedRequests': list(failed)})
        ctx.close()
    b.close()

os.makedirs(out, exist_ok=True)
json.dump(report, open(os.path.join(out, 'layout-report.json'), 'w'), ensure_ascii=False, indent=1)
probs = [r for r in report if r['overflowX'] > 0 or r['navWraps'] or r['headerOverlaps'] or r['brokenImages'] or r['consoleErrors'] or r['failedRequests'] or r['h1'] != 1 or r['smallTargets']]
lines = [f'# Layout problems: {len(probs)} of {len(report)} (page x width x language)', '']
for r in probs:
    keys = {k: r[k] for k in ('overflowX', 'offscreen', 'navWraps', 'headerOverlaps', 'brokenImages', 'h1', 'smallTargets', 'consoleErrors', 'failedRequests') if r[k] not in (0, [], False) or (k == 'h1' and r[k] != 1)}
    lines.append(f"- {r['locale']} @{r['width']} {r['page']}: {json.dumps(keys, ensure_ascii=False)}")
open(os.path.join(out, 'PROBLEMS.md'), 'w').write('\n'.join(lines) + '\n')
print(f'{len(report)} measurements, {len(probs)} with problems → {out}')
