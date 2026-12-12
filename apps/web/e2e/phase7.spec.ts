import { expect, test } from '@playwright/test';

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
