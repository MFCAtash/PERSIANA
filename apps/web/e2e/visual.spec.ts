import { expect, test } from '@playwright/test';

/** 6 key pages × fa/en × page theme × 2 breakpoints. Docker only (npm run test:visual:docker); animations off. */
const PAGES = [['home', '/'], ['works', '/works/'], ['work-persepolis', '/works/persepolis/'], ['work-hyrcanian', '/works/hyrcanian-forests/'], ['explore', '/explore/'], ['gallery', '/gallery/']] as const;
const VIEWPORTS = [['m', { width: 390, height: 844 }], ['d', { width: 1440, height: 900 }]] as const;

test.skip(!process.env.VISUAL, 'visual baselines run only inside the Docker image (VISUAL=1)');
for (const locale of ['fa', 'en']) for (const [name, path] of PAGES) for (const [vp, size] of VIEWPORTS) {
  test(`${name} ${locale} ${vp}`, async ({ page }) => {
    await page.setViewportSize(size);
    await page.goto(`/${locale}${path}`);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForLoadState('networkidle');
    await expect(page).toHaveScreenshot(`${name}-${locale}-${vp}.png`, { fullPage: true });
  });
}
