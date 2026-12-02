import { expect, test } from '@playwright/test';

test.describe('routing, direction and fixed themes', () => {
  test('root redirects to /fa/', async ({ page }) => {
    await page.goto('/');
    await page.waitForURL('**/fa/');
  });
  test('fa is RTL dark on home; en is LTR', async ({ page }) => {
    await page.goto('/fa/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa');
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl');
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    await page.goto('/en/');
    await expect(page.locator('html')).toHaveAttribute('dir', 'ltr');
  });
  test('work pages use the editorial theme (rendered server-side, no flash)', async ({ page }) => {
    const res = await page.request.get('/fa/works/persepolis/');
    expect(await res.text()).toContain('data-theme="editorial"');
  });
  test('language switch keeps the page', async ({ page }) => {
    await page.goto('/fa/works/');
    await page.locator('a.lang').click();
    await page.waitForURL('**/en/works/');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  });
  test('skip link is the first focusable element and targets main', async ({ page }) => {
    await page.goto('/fa/');
    await page.keyboard.press('Tab');
    await expect(page.locator('a.skip')).toBeFocused();
    await expect(page.locator('main#main')).toBeVisible();
  });
  test('header navigation reaches works and explore', async ({ page }) => {
    await page.goto('/fa/');
    await page.getByRole('navigation', { name: /ناوبری اصلی/ }).getByRole('link', { name: 'آثار میراث' }).click();
    await expect(page).toHaveURL(/\/fa\/works\/$/);
    await page.getByRole('navigation', { name: /ناوبری اصلی/ }).getByRole('link', { name: 'کاوش ایران' }).click();
    await expect(page).toHaveURL(/\/fa\/explore\/$/);
  });
  test('unknown address serves the static 404 page', async ({ page }) => {
    const res = await page.goto('/fa/no-such-page/');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('پیدا نشد');
  });
});
