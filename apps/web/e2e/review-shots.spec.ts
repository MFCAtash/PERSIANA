import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from '@playwright/test';
import routes from '../src/lib/routes.json' with { type: 'json' };

/**
 * Roadmap 5.16 visual review kit. NOT part of the normal e2e run: only with  npm run review:shots  (REVIEW_SHOTS=1).
 * Writes docs/phase-5/review-shots/<locale>/<width>/<page>.jpg + layout-report.json (measurements a screenshot cannot show).
 * Zip the folder and send it back: the layout report alone already tells where things break.
 */
const ENABLED = process.env.REVIEW_SHOTS === '1';
const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.resolve(here, '../../../docs/phase-5/review-shots');
const WIDTHS = [360, 390, 768, 1024, 1440, 1920];
const PAGES = [...routes.map((r) => ({ name: r.path === '/' ? 'home' : r.path.replaceAll('/', ''), path: r.path })), { name: 'work-persepolis', path: '/works/persepolis/' }, { name: 'work-hyrcanian', path: '/works/hyrcanian-forests/' }];

const report: Record<string, unknown>[] = [];
test.describe.configure({ mode: 'serial' });
test.skip(!ENABLED, 'run with: npm run review:shots');
test.setTimeout(10 * 60_000);

for (const locale of ['fa', 'en']) for (const width of WIDTHS) {
  test(`${locale} @${width}`, async ({ page }) => {
    const consoleErrors: string[] = [];
    const failed: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') consoleErrors.push(m.text().slice(0, 200)); });
    page.on('requestfailed', (r) => failed.push(r.url()));
    await page.setViewportSize({ width, height: 900 });
    for (const p of PAGES) {
      consoleErrors.length = 0; failed.length = 0;
      await page.goto(`/${locale}${p.path}`, { waitUntil: 'networkidle' });
      await page.evaluate(() => document.fonts.ready);
      const m = await page.evaluate(() => {
        const de = document.documentElement;
        const vw = de.clientWidth;
        const wide = [...document.querySelectorAll<HTMLElement>('body *')].filter((el) => { const r = el.getBoundingClientRect(); return r.width > 0 && (r.right > vw + 1 || r.left < -1); }).slice(0, 5).map((el) => `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)}`);
        const hdr = document.querySelector<HTMLElement>('.site-hdr');
        const nav = document.querySelector<HTMLElement>('.site-hdr nav');
        const links = nav ? [...nav.querySelectorAll<HTMLElement>('a')] : [];
        const tops = new Set(links.filter((l) => l.offsetParent !== null).map((l) => Math.round(l.getBoundingClientRect().top)));
        const small = [...document.querySelectorAll<HTMLElement>('button, a, select, input')].filter((e) => e.offsetParent !== null).map((e) => ({ e, r: e.getBoundingClientRect() })).filter(({ r }) => r.height < 44 && r.width < 44).length;
        return {
          dir: de.dir, theme: de.getAttribute('data-theme'), overflowX: de.scrollWidth - vw, offscreen: wide,
          headerHeight: hdr ? Math.round(hdr.getBoundingClientRect().height) : null, navWraps: tops.size > 1,
          smallTargets: small, h1: document.querySelectorAll('h1').length, images: document.images.length,
          brokenImages: [...document.images].filter((i) => i.complete && i.naturalWidth === 0).length,
        };
      });
      report.push({ locale, width, page: p.name, ...m, consoleErrors: [...consoleErrors], failedRequests: [...failed] });
      const dir = path.join(OUT, locale, String(width));
      mkdirSync(dir, { recursive: true });
      await page.screenshot({ path: path.join(dir, `${p.name}.jpg`), type: 'jpeg', quality: 70, fullPage: true, animations: 'disabled' });
    }
  });
}

test.afterAll(() => {
  if (!ENABLED) return;
  mkdirSync(OUT, { recursive: true });
  writeFileSync(path.join(OUT, 'layout-report.json'), JSON.stringify(report, null, 1));
  const problems = report.filter((r) => (r.overflowX as number) > 0 || r.navWraps || (r.brokenImages as number) > 0 || (r.consoleErrors as string[]).length || (r.failedRequests as string[]).length || r.h1 !== 1);
  writeFileSync(path.join(OUT, 'PROBLEMS.md'), `# Layout problems (${problems.length} of ${report.length} page×size×language)\n\n` + problems.map((p) => `- ${p.locale} @${p.width} ${p.page}: ${JSON.stringify({ overflowX: p.overflowX, offscreen: p.offscreen, navWraps: p.navWraps, brokenImages: p.brokenImages, h1: p.h1, consoleErrors: p.consoleErrors, failedRequests: p.failedRequests })}`).join('\n') + '\n');
});
