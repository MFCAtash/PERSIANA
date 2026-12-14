import { expect, test } from '@playwright/test';

/**
 * Royal archive — the critical reading paths across kings, empires, compare and
 * dynasties. The pure logic is unit-tested; this proves the server-rendered HTML
 * actually wires together in a browser (links, facts, pager, shareable compare URL).
 * Assertions rely on structure and on real content (the Persian name of Cyrus the
 * Great) rather than on translated UI strings, so they stay stable across copy edits.
 */
test.describe('royal archive', () => {
  test('kings index lists the archive and opens a record', async ({ page }) => {
    await page.goto('/fa/kings/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const cyrus = page.locator('a[href="/fa/kings/cyrus-the-great/"]').first();
    await expect(cyrus).toBeVisible();
    await cyrus.click();

    await expect(page).toHaveURL(/\/fa\/kings\/cyrus-the-great\/$/);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('کوروش بزرگ');
  });

  test('a king record shows facts, the empire link and a pager to the next king', async ({ page }) => {
    await page.goto('/fa/kings/cyrus-the-great/');
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('کوروش بزرگ');
    await expect(page.getByText('هخامنشی').first()).toBeVisible();
    await expect(page.locator('a[href="/fa/empires/achaemenid/"]').first()).toBeVisible();
    await expect(page.locator('.royal-pager a[rel]').first()).toBeVisible();
  });

  test('empires index opens an empire that lists its kings', async ({ page }) => {
    await page.goto('/fa/empires/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

    const achaemenid = page.locator('a[href="/fa/empires/achaemenid/"]').first();
    await expect(achaemenid).toBeVisible();
    await achaemenid.click();

    await expect(page).toHaveURL(/\/fa\/empires\/achaemenid\/$/);
    await expect(page.locator('a[href="/fa/kings/cyrus-the-great/"]').first()).toBeVisible();
  });

  test('compare mirrors the chosen pair into a shareable URL', async ({ page }) => {
    await page.goto('/fa/compare/');
    const selects = page.locator('.rcmp-field select');
    await expect(selects).toHaveCount(2);
    expect(await selects.first().locator('option').count()).toBeGreaterThan(1);

    const second = await selects.first().locator('option').nth(1).getAttribute('value');
    await selects.first().selectOption(second!);
    await expect(page).toHaveURL(new RegExp(`[?&]a=${second}`));

    // Switching the family swaps the option source and is recorded as kind=empires.
    await page.locator('.rcmp-kinds button').nth(1).click();
    await expect(page).toHaveURL(/[?&]kind=empires/);
  });

  test('dynasties page renders', async ({ page }) => {
    await page.goto('/fa/dynasties/');
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });
});
