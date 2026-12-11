import { expect, test } from '@playwright/test';

test.describe('Persepolis vertical slice', () => {
  test('fa page: title, facts, draft notice, TOC anchors, credits', async ({ page }) => {
    await page.goto('/fa/works/persepolis/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('تخت جمشید');
    await expect(page.getByRole('complementary', { name: 'اطلاعات کلیدی' })).toBeVisible();
    await expect(page.locator('.note').first()).toContainText('پیش‌نویس');
    const first = page.locator('nav.toc a').first();
    if (await first.isVisible()) { const href = await first.getAttribute('href'); await first.click(); await expect(page).toHaveURL(new RegExp(`${href}$`)); }
    await expect(page.getByText('منبع و مجوز: در دست تکمیل').first()).toBeVisible();
  });
  test('en page shows the translation notice, never machine text', async ({ page }) => {
    await page.goto('/en/works/persepolis/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Persepolis');
    await expect(page.getByText('English text of this work will be published after review')).toBeVisible();
  });
  test('SEO: hreflang alternates, noindex before release, JSON-LD', async ({ page }) => {
    await page.goto('/fa/works/persepolis/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en\/works\/persepolis\//);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(ld ?? '{}')['@type']).toBeDefined();
  });
  test('explore: keyboard selection updates the panel; list is an equivalent', async ({ page }) => {
    await page.goto('/fa/explore/', { waitUntil: 'domcontentloaded' });
    const pin = page.getByRole('button', { name: 'پاسارگاد' });
    await pin.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { level: 2, name: 'پاسارگاد' })).toBeVisible();
    await page.getByRole('link', { name: /تخت سلیمان/ }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'تخت سلیمان' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'خواندن اثر' })).toHaveAttribute('href', /\/fa\/works\/takht-e-soleyman\/$/);
  });
});
