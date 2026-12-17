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
  test('en page shows the English draft body with its draft notice', async ({ page }) => {
    await page.goto('/en/works/persepolis/', { waitUntil: 'domcontentloaded' });
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Persepolis');
    await expect(page.locator('.note').first()).toContainText('draft text');
    await expect(page.locator('article.prose-body')).toContainText('Ceremonial Capital');
    await expect(page.getByText('English text of this work will be published after review')).toHaveCount(0);
  });
  test('SEO: hreflang alternates, noindex before release, JSON-LD', async ({ page }) => {
    await page.goto('/fa/works/persepolis/', { waitUntil: 'domcontentloaded' });
    await expect(page.locator('link[rel="alternate"][hreflang="en"]')).toHaveAttribute('href', /\/en\/works\/persepolis\//);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    const ld = await page.locator('script[type="application/ld+json"]').first().textContent();
    expect(JSON.parse(ld ?? '{}')['@type']).toBeDefined();
  });
  test('explore: keyboard focus previews the pin; the list is an equivalent', async ({ page }) => {
    // Focus-preview is a hydrated interaction, so wait for the client bundle (networkidle) before
    // tabbing — otherwise the static HTML is focused before React has attached the onFocus handler.
    await page.goto('/fa/explore/', { waitUntil: 'networkidle' });
    // The shipped map (HeritageImageMap) makes each pin a real link to its work; focusing it
    // previews the work in the card, and the ordered list below is its accessible equivalent.
    const pin = page.locator('.he-heritage-pin[aria-label="پاسارگاد"]');
    await expect(pin).toHaveCount(1);
    await pin.focus();
    await expect(page.locator('.he-heritage-card h2')).toHaveText('پاسارگاد');
    const listItem = page.locator('.he-heritage-list a').filter({ hasText: 'تخت سلیمان' });
    await listItem.focus();
    await expect(page.locator('.he-heritage-card h2')).toHaveText('تخت سلیمان');
    await expect(page.locator('.he-heritage-card a')).toHaveAttribute('href', /\/fa\/works\/takht-e-soleyman\/$/);
  });
});
