import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

/**
 * Axe gate over EVERY prerendered page of the static export (both locales, all king/empire
 * and work detail pages, and the global 404), not a sample: the page list is discovered from
 * `out/` at collection time, so new content is covered automatically. Internal Next.js shells
 * (`/_…`, e.g. _not-found) are excluded — they are not routable content pages.
 * Full-impact reporting (moderate/minor too) lives in scripts/a11y-audit.mjs (`npm run a11y:audit`).
 */
const OUT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'out');

function discoverPages(dir: string): string[] {
  if (!fs.existsSync(path.join(dir, 'index.html'))) {
    throw new Error(`a11y.spec: no static export at ${dir} — run npm run build first`);
  }
  const pages: string[] = [];
  const walk = (current: string): void => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
      const full = path.join(current, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name === 'index.html') {
        const rel = path.relative(dir, path.dirname(full)).split(path.sep).join('/');
        pages.push(rel ? `/${rel}/` : '/');
      }
    }
  };
  walk(dir);
  return pages.filter((p) => !p.startsWith('/_')).sort();
}

for (const route of discoverPages(OUT_DIR)) {
  test(`axe: ${route}`, async ({ page }) => {
    await page.goto(route);
    await page.waitForLoadState('domcontentloaded');
    // Settled-document guard: the legacy /video/ page redirects client-side, so axe must run
    // only after the transition settles (it previously caught a title-less mid-swap document).
    await page.waitForLoadState('networkidle', { timeout: 5_000 }).catch(() => undefined);
    await page.waitForFunction(() => document.title.trim().length > 0);
    const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
    const serious = r.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical');
    expect(serious.map((v) => `${v.id} (${v.nodes.length})`)).toEqual([]);
  });
}
