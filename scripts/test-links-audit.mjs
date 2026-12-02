// Self-test of links-audit.mjs on a synthetic export (good site passes; planted errors are all found).
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { audit } from './links-audit.mjs';

const page = (loc, rest, { body = '<h1>T</h1>', extra = '', canon, fa, en } = {}) => `<!doctype html><html lang="${loc}" dir="${loc === 'fa' ? 'rtl' : 'ltr'}"><head><title>t</title>
<link rel="canonical" href="${canon ?? `https://x.test/${loc}${rest}`}"/><link rel="alternate" hreflang="fa" href="${fa ?? `https://x.test/fa${rest}`}"/><link rel="alternate" hreflang="en" href="${en ?? `https://x.test/en${rest}`}"/><link rel="alternate" hreflang="x-default" href="https://x.test/fa${rest}"/>${extra}</head><body>${body}</body></html>`;
const write = (base, p, html) => { mkdirSync(join(base, p, '..'), { recursive: true }); writeFileSync(join(base, p), html); };
let failed = 0;
const ok = (n, c) => { console.log(`${c ? 'ok' : 'FAIL'} ${n}`); if (!c) failed++; };

const good = mkdtempSync(join(tmpdir(), 'links-good-'));
for (const l of ['fa', 'en']) {
  write(good, `${l}/index.html`, page(l, '/', { body: '<h1 id="top">T</h1><a href="/' + l + '/about/">a</a><a href="#top">x</a><a href="https://ext.test">e</a>' }));
  write(good, `${l}/about/index.html`, page(l, '/about/', { body: '<h1>A</h1><a href="/' + l + '/#top">home</a>' }));
}
write(good, 'sitemap.xml', '<urlset><url><loc>https://x.test/fa/about/</loc></url></urlset>');
const g = audit(good, { indexing: true });
ok('good export has no problems', g.problems.length === 0 && g.pages === 4);
if (g.problems.length) console.log(g.problems);

const badDir = mkdtempSync(join(tmpdir(), 'links-bad-'));
write(badDir, 'fa/index.html', page('fa', '/', { body: '<h1>A</h1><h1>B</h1><a href="/fa/missing/">x</a><a href="#nope">y</a><a href="/fa/about/#ghost">z</a>' }));
write(badDir, 'en/index.html', page('en', '/', { canon: 'https://x.test/en/other/', en: 'https://x.test/en/zzz/' }));
write(badDir, 'fa/about/index.html', page('fa', '/about/', { extra: '<meta name="robots" content="noindex, nofollow"/>' }));
write(badDir, 'sitemap.xml', '<urlset><url><loc>https://x.test/fa/about/</loc></url><url><loc>https://x.test/fa/ghost/</loc></url></urlset>');
const b = audit(badDir).problems.join('\n');
for (const [name, re] of [['two h1', /exactly one <h1>/], ['broken link', /broken internal link \/fa\/missing\//], ['dead anchor', /anchor #nope/], ['missing fragment id', /id "ghost" not found/], ['wrong canonical', /canonical .* != page path/], ['wrong hreflang', /hreflang en .* != \/en\//], ['missing hreflang target', /does not exist in the export/], ['noindex in sitemap', /is noindex/], ['sitemap dead url', /ghost\/ does not exist/]]) ok(`finds: ${name}`, re.test(b));
console.log(failed ? `${failed} FAILED` : 'all passed');
process.exit(failed ? 1 : 0);
