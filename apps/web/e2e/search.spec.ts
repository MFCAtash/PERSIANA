import { expect, test } from '@playwright/test';

const cards = (page: import('@playwright/test').Page) => page.locator('.cards article.card');

test.describe('Persian-aware static search on /fa/works/', () => {
  test.beforeEach(async ({ page }) => { await page.goto('/fa/works/', { waitUntil: 'domcontentloaded' }); await expect(cards(page)).toHaveCount(10); });

  test('prefix match ranks the right work first', async ({ page }) => {
    await page.getByLabel('جست‌وجو در آثار').pressSequentially('تخت جم');
    await expect(cards(page)).toHaveCount(1);
    await expect(cards(page).first()).toContainText('تخت جمشید');
  });
  test('Arabic letterforms, diacritics and missing ZWNJ still match', async ({ page }) => {
    await page.getByLabel('جست‌وجو در آثار').pressSequentially('جنگلهاي هيركاني');
    await expect(cards(page).first()).toContainText('هیرکانی');
  });
  test('Latin name works on the Persian page (alias)', async ({ page }) => {
    await page.getByLabel('جست‌وجو در آثار').pressSequentially('persepolis');
    await expect(cards(page).first()).toContainText('تخت جمشید');
  });
  test('no result message is announced and the query is shareable', async ({ page }) => {
    await page.getByLabel('جست‌وجو در آثار').pressSequentially('زززززز');
    await expect(page.getByText('اثری یافت نشد')).toBeVisible();
    await expect(page).toHaveURL(/\?q=/);
    await page.reload({ waitUntil: 'domcontentloaded' });
    await expect(page.getByLabel('جست‌وجو در آثار')).toHaveValue('زززززز');
  });
  test('category chip filters', async ({ page }) => {
    await page.getByRole('button', { name: 'طبیعی' }).click();
    await expect(page.getByRole('button', { name: 'طبیعی' })).toHaveAttribute('aria-pressed', 'true');
    await expect(cards(page)).toHaveCount(1);
  });
  test('clear restores the full list', async ({ page }) => {
    await page.getByLabel('جست‌وجو در آثار').pressSequentially('پاسارگاد');
    await expect(cards(page)).toHaveCount(1);
    await page.getByRole('button', { name: 'پاک‌کردن' }).click();
    await expect(cards(page)).toHaveCount(10);
  });
});
