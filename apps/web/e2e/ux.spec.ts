import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/** Phase 6b UX features: global search, reading UX on work pages, print. */
test.describe('global search', () => {
  test('button opens the dialog, finds a work, Enter-follow navigates', async ({ page }) => {
    await page.goto('/fa/');
    const btn = page.getByRole('button', { name: 'جست‌وجو' });
    await btn.click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByRole('searchbox')).toBeFocused();
    await dlg.getByRole('searchbox').fill('تخت جمشید');
    const first = dlg.locator('a.ui-sr-link').first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page).toHaveURL(/\/fa\/works\/persepolis\/?$/);
  });
  test('"/" opens it, arrows move through results, Esc closes and restores focus', async ({ page }) => {
    await page.goto('/en/works/');
    await page.keyboard.press('/');
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await dlg.getByRole('searchbox').fill('Persepolis');
    await expect(dlg.locator('a.ui-sr-link').first()).toBeVisible();
    await page.keyboard.press('ArrowDown');
    await expect(dlg.locator('a.ui-sr-link').first()).toBeFocused();
    await page.keyboard.press('ArrowUp');
    await expect(dlg.getByRole('searchbox')).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(page.getByRole('button', { name: 'Search' })).toBeFocused();
  });
  test('"/" typed inside a field does not hijack the key', async ({ page }) => {
    await page.goto('/fa/works/');
    await page.locator('#works-q').fill('a/b');
    await expect(page.getByRole('dialog')).toHaveCount(0);
  });
  test('dialog with results is axe-clean (fa and en)', async ({ page }) => {
    for (const [loc, q, name] of [['fa', 'تخت', 'جست‌وجو'], ['en', 'Persepolis', 'Search']] as const) {
      await page.goto(`/${loc}/`);
      await page.getByRole('button', { name }).click();
      await page.getByRole('searchbox').fill(q);
      await expect(page.locator('a.ui-sr-link').first()).toBeVisible();
      const r = await new AxeBuilder({ page }).include('[role="dialog"]').analyze();
      expect(r.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
    }
  });
  test('no results is said plainly', async ({ page }) => {
    await page.goto('/en/');
    await page.getByRole('button', { name: 'Search' }).click();
    await page.getByRole('searchbox').fill('zzzzzzzz');
    await expect(page.getByText('No results found.')).toBeVisible();
  });
});

test.describe('work page reading UX', () => {
  test('desktop: ToC highlights the section being read', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/fa/works/persepolis/');
    const links = page.locator('nav.toc a');
    expect(await links.count()).toBeGreaterThan(1);
    const target = await links.nth(1).getAttribute('href');
    await page.locator(String(target)).scrollIntoViewIfNeeded();
    await page.evaluate((id) => document.querySelector(id!)?.scrollIntoView({ block: 'start' }), target);
    await expect(page.locator('nav.toc a.on')).toHaveCount(1);
  });
  test('phone: contents block opens, closes after choosing', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/en/works/persepolis/');
    await expect(page.locator('nav.toc')).toBeHidden();
    const d = page.locator('details.ui-toc-m');
    await d.locator('summary').click();
    await expect(d).toHaveAttribute('open', '');
    await d.locator('a').first().click();
    await expect(d).not.toHaveAttribute('open', '');
  });
  test('reading progress grows with scrolling and is hidden from assistive tech', async ({ page }) => {
    await page.goto('/fa/works/persepolis/');
    const bar = page.locator('.ui-progress');
    await expect(bar).toHaveAttribute('aria-hidden', 'true');
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await expect.poll(async () => Number(await bar.evaluate((el) => getComputedStyle(el).getPropertyValue('--progress')))).toBeGreaterThan(0.9);
  });
  test('section markers: decorative, in order, matching the ToC', async ({ page }) => {
    await page.goto('/fa/works/persepolis/');
    const marks = page.locator('.prose-body h2 .ui-secnum');
    const n = await marks.count();
    expect(n).toBeGreaterThan(1);
    expect(await page.locator('nav.toc a').count()).toBe(n);
    for (let i = 0; i < n; i++) await expect(marks.nth(i)).toHaveAttribute('aria-hidden', 'true');
    expect((await marks.first().textContent())?.trim()).toBe('۰۱');
  });
  test('copy link reports success', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await page.goto('/en/works/persepolis/');
    await page.getByRole('button', { name: 'Copy link' }).click();
    await expect(page.getByRole('status')).toHaveText('Link copied');
    expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('/en/works/persepolis');
  });
  test('print view drops the site chrome and keeps the article', async ({ page }) => {
    await page.goto('/fa/works/persepolis/');
    await page.emulateMedia({ media: 'print' });
    await expect(page.locator('.site-hdr')).toBeHidden();
    await expect(page.locator('.site-ftr')).toBeHidden();
    await expect(page.locator('article.article')).toBeVisible();
  });
});
