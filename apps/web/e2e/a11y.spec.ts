import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

import routes from '../src/lib/routes.json' with { type: 'json' };

// every static route + one work page
const PAGES = [...routes.map((r) => r.path), '/works/persepolis/', '/kings/cyrus-the-great/', '/empires/sasanian/'];
for (const locale of ['fa', 'en']) {
  for (const p of PAGES) {
    test(`axe: ${locale}${p}`, async ({ page }) => {
      await page.goto(`/${locale}${p}`);
      await page.waitForLoadState('domcontentloaded');
      const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
      const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
      expect(serious.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
    });
  }
}
