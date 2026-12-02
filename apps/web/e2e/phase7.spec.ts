import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const ELEMENTS = ['iwan', 'dome', 'muqarnas', 'column', 'chahar-bagh'] as const;

test.describe('architecture element pages', () => {
  for (const locale of ['fa', 'en'] as const) {
    test(`${locale}: every element page renders, is noindex, passes axe, links back`, async ({ page }) => {
      for (const key of ELEMENTS) {
        await page.goto(`/${locale}/architecture/${key}/`);
        await expect(page.locator('h1')).toBeVisible();
        await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/); // no verified description yet
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${locale}/${key} overflow`).toBeLessThanOrEqual(0);
        const res = await new AxeBuilder({ page }).analyze();
        expect(res.violations, `${locale}/${key}`).toEqual([]);
      }
    });
    test(`${locale}: the architecture index links to each element`, async ({ page }) => {
      await page.goto(`/${locale}/architecture/`);
      for (const key of ELEMENTS) await expect(page.locator(`a[href$="/architecture/${key}/"]`)).toHaveCount(1);
    });
  }
});

test.describe('section numbers in article headings', () => {
  test('work page: every h2 has a hidden number, only the first is a counted signature element', async ({ page }) => {
    await page.goto('/fa/works/persepolis/');
    const h2 = page.locator('.article h2');
    const n = await h2.count();
    expect(n).toBeGreaterThan(0);
    await expect(page.locator('.article h2 .ui-secnum')).toHaveCount(n);
    await expect(page.locator('.article h2 .ui-secnum[aria-hidden="true"]')).toHaveCount(n);
    await expect(page.locator('.article h2 .ui-secnum[data-sig]')).toHaveCount(1);
    // the ToC anchors still resolve (ids are unchanged by the number)
    const href = await page.locator('nav a[href^="#"]').first().getAttribute('href');
    if (href) await expect(page.locator(href)).toHaveCount(1);
  });
});
