import { expect, test } from '@playwright/test';
import routes from '../src/lib/routes.json' with { type: 'json' };

/** Phase 6 gates: no layout shift, reduced motion respected, related works, timeline, page transition, no client errors. */
const CLS_BUDGET = 0.1; // roadmap exit criterion for phase 6: no CLS beyond "good"
const PAGES = [...routes.map((r) => r.path), '/works/persepolis/', '/works/hyrcanian-forests/'];

async function measureCls(page: import('@playwright/test').Page): Promise<number> {
  return page.evaluate(() => new Promise<number>((resolve) => {
    let cls = 0;
    new PerformanceObserver((list) => { for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    // scroll through the page so lazy images and reveals are exercised, then settle
    (async () => {
      for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); }
      window.scrollTo(0, 0);
      setTimeout(() => resolve(cls), 400);
    })();
  }));
}

test.describe('CLS ≤ 0.1 on every page', () => {
  for (const locale of ['fa', 'en']) for (const p of PAGES) {
    test(`${locale}${p}`, async ({ page }) => {
      await page.goto(`/${locale}${p}`, { waitUntil: 'load' });
      expect(await measureCls(page)).toBeLessThanOrEqual(CLS_BUDGET);
    });
  }
});

test.describe('motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('reduced motion: nothing is hidden or animated', async ({ page }) => {
    await page.goto('/fa/architecture/');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const hidden = await page.evaluate(() => [...document.querySelectorAll('[data-reveal],[data-reveal-arch]')].filter((e) => getComputedStyle(e).opacity === '0' || getComputedStyle(e).clipPath.includes('100%')).length);
    expect(hidden).toBe(0);
  });
});
test('first paint is never animated; client navigation is', async ({ page }) => {
  await page.goto('/fa/');
  await expect(page.locator('.ui-page-enter')).toHaveCount(0);
  await page.getByRole('link', { name: 'آثار میراث' }).first().click();
  await expect(page).toHaveURL(/\/fa\/works\/?$/);
  await expect(page.locator('.ui-page-enter')).toHaveCount(1);
});
test('without JavaScript nothing is hidden', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto('http://localhost:3000/fa/architecture/');
  expect(await page.locator('[data-reveal="pending"],[data-reveal-arch="pending"]').count()).toBe(0);
  await ctx.close();
});

test.describe('content features', () => {
  test('work page lists related works (not itself)', async ({ page }) => {
    await page.goto('/fa/works/persepolis/');
    const cards = page.locator('#rel-h ~ .cards article, #rel-h + * article');
    expect(await cards.count()).toBeGreaterThan(0);
    expect(await cards.count()).toBeLessThanOrEqual(3);
    await expect(page.locator('#rel-h ~ * a[href$="/works/persepolis/"], #rel-h ~ * a[href$="/works/persepolis"]')).toHaveCount(0);
  });
  test('architecture timeline is chronological and links to works', async ({ page }) => {
    await page.goto('/en/architecture/');
    const years = await page.locator('.ui-tl-label').allTextContents();
    expect(years.length).toBe(10);
    expect(years.map(Number)).toEqual([...years.map(Number)].sort((a, b) => a - b));
    await expect(page.locator('.ui-tl-item a').first()).toHaveAttribute('href', /\/en\/works\//);
  });
  test('no console errors on key pages', async ({ page }) => {
    const errors: string[] = [];
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    page.on('pageerror', (e) => errors.push(String(e)));
    for (const p of ['/fa/', '/fa/works/', '/en/gallery/', '/fa/architecture/', '/fa/explore/']) await page.goto(p, { waitUntil: 'networkidle' });
    expect(errors).toEqual([]);
  });
});
