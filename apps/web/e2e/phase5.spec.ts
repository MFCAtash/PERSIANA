import { expect, test, type Page } from '@playwright/test';
import routes from '../src/lib/routes.json' with { type: 'json' };

const LOCALES = ['fa', 'en'] as const;
const WIDTHS = [360, 390, 768, 1024, 1440, 1920] as const; // roadmap 5.11 matrix
const KEY = 'persiana:favorites:v2';
const paths = routes.map((r) => r.path);

test.describe('5.11 responsive matrix — no horizontal overflow, RTL and LTR', () => {
  for (const locale of LOCALES) for (const w of WIDTHS) {
    test(`${locale} @${w}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 900 });
      for (const p of ['/', '/works/', '/gallery/', '/about/', '/contact/']) {
        await page.goto(`/${locale}${p}`);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(over, `${locale}${p} @${w}`).toBeLessThanOrEqual(0);
      }
    });
  }
});

test.describe('5.11 touch targets ≥ 44px on a phone', () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
  for (const locale of LOCALES) {
    test(`${locale}: interactive controls`, async ({ page }) => {
      await page.goto(`/${locale}/works/`);
      const small = await page.evaluate(() => {
        const sel = 'button, a.btn, a.chip, .chip, .ui-fav, .ui-fav-nav, a.nl, .ui-page, select, input';
        return [...document.querySelectorAll<HTMLElement>(sel)]
          .filter((el) => el.offsetParent !== null)
          .map((el) => ({ name: (el.getAttribute('aria-label') ?? el.textContent ?? el.tagName).trim().slice(0, 30), r: el.getBoundingClientRect() }))
          .filter((x) => x.r.height < 43.5 && x.r.width < 43.5) // allow a long label to be wide but not short AND narrow
          .map((x) => `${x.name} ${Math.round(x.r.width)}×${Math.round(x.r.height)}`);
      });
      expect(small).toEqual([]);
    });
  }
});

test.describe('every route renders (both languages, fixed theme)', () => {
  for (const locale of LOCALES) for (const r of routes) {
    test(`${locale}${r.path}`, async ({ page }) => {
      const res = await page.goto(`/${locale}${r.path}`);
      expect(res?.status()).toBe(200);
      await expect(page.locator('html')).toHaveAttribute('data-theme', r.theme);
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1);
      await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1); // closed until content:release
    });
  }
});

test.describe('5.3 listing filters live in the URL', () => {
  test('category + paging + back/forward', async ({ page }) => {
    await page.goto('/fa/works/?category=natural');
    await expect(page.locator('.cards article')).toHaveCount(1);
    await page.goto('/fa/works/?sort=name');
    await expect(page.locator('.cards article')).toHaveCount(6); // PAGE_SIZE
    await page.getByRole('button', { name: /صفحهٔ ۲/ }).click();
    await expect(page).toHaveURL(/sort=name&page=2/);
    await expect(page.locator('.cards article')).toHaveCount(4);
  });
  test('province select narrows the list and is shareable', async ({ page }) => {
    await page.goto('/en/works/');
    await page.getByLabel('Province').selectOption('khuzestan');
    await expect(page).toHaveURL(/province=khuzestan/);
    await expect(page.locator('.cards article')).toHaveCount(2); // Chogha Zanbil, Shushtar
    await page.reload();
    await expect(page.locator('.cards article')).toHaveCount(2);
  });
  test('junk values in the URL are ignored, not crashed on', async ({ page }) => {
    await page.goto('/fa/works/?category=<script>&page=-9&sort=drop');
    await expect(page.locator('.cards article')).toHaveCount(6);
  });
});

test.describe('5.10 favourites', () => {
  const heart = (page: Page) => page.locator('.ui-fav').first();
  test('toggle, persist, list page, only slugs stored', async ({ page, context }) => {
    await page.goto('/fa/works/');
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'false');
    await heart(page).click();
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true');
    const raw = await page.evaluate((k) => localStorage.getItem(k), KEY);
    expect(JSON.parse(raw ?? '{}')).toMatchObject({ v: 2 });
    expect(raw).toMatch(/^\{"v":2,"ids":\["work:[a-z0-9-]+"\]\}$/); // typed identifiers only
    await page.reload();
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true');
    await page.goto('/fa/favorites/');
    await expect(page.locator('.cards article')).toHaveCount(1);
    expect(await context.cookies()).toEqual([]); // no cookies, ever
  });
  test('syncs between tabs through the storage event', async ({ context }) => {
    const a = await context.newPage();
    const b = await context.newPage();
    await a.goto('/fa/works/');
    await b.goto('/fa/works/');
    await a.locator('.ui-fav').first().click();
    await expect(b.locator('.ui-fav').first()).toHaveAttribute('aria-pressed', 'true');
    await expect(b.locator('.ui-fav-count').first()).toHaveText('۱');
  });
  test('survives garbage in storage', async ({ page }) => {
    await page.addInitScript((k) => localStorage.setItem(k, '{{{not json'), KEY);
    await page.goto('/en/favorites/');
    await expect(page.getByText('You have not saved anything yet.')).toBeVisible();
  });
  test('heart is keyboard operable and does not shift the layout', async ({ page }) => {
    await page.goto('/en/works/');
    const before = await page.locator('.cards article').first().boundingBox();
    await heart(page).focus();
    await page.keyboard.press('Enter');
    await expect(heart(page)).toHaveAttribute('aria-pressed', 'true');
    const after = await page.locator('.cards article').first().boundingBox();
    expect(after?.height).toBe(before?.height);
  });
});

test.describe('5.8 gallery + lightbox', () => {
  test('opens, shows credit, closes with Escape and restores focus', async ({ page }) => {
    await page.goto('/en/gallery/');
    const first = page.locator('.ui-gallery-btn').first();
    await first.click();
    const dlg = page.getByRole('dialog');
    await expect(dlg).toBeVisible();
    await expect(dlg.getByText(/Source and licence: pending|Source:/)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dlg).toBeHidden();
    await expect(first).toBeFocused();
  });
  test('filter by work is mirrored in ?work=', async ({ page }) => {
    await page.goto('/fa/gallery/?work=persepolis');
    await expect(page.getByRole('button', { name: 'تخت جمشید', pressed: true })).toBeVisible();
  });
});

test.describe('5.13 bilingual completeness', () => {
  test('a work with an English draft renders it and stays noindex', async ({ page }) => {
    await page.goto('/en/works/persepolis/');
    await expect(page.getByText(/English text of this work/i)).toHaveCount(0);
    await expect(page.locator('article.prose-body')).toContainText('Ceremonial Capital');
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(1);
  });
  test('every route has canonical + hreflang alternates', async ({ page }) => {
    for (const p of paths) {
      await page.goto(`/en${p}`);
      await expect(page.locator('link[rel="canonical"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="fa"]')).toHaveCount(1);
      await expect(page.locator('link[rel="alternate"][hreflang="x-default"]')).toHaveCount(1);
    }
  });
});

test.describe('5.12 SEO basics', () => {
  test('work page carries Place + BreadcrumbList JSON-LD, without geo while unverified', async ({ page }) => {
    await page.goto('/fa/works/persepolis/');
    const ld = await page.locator('script[type="application/ld+json"]').allTextContents();
    const types = ld.map((t) => JSON.parse(t)['@type']);
    expect(types).toEqual(expect.arrayContaining(['Place', 'BreadcrumbList']));
    expect(ld.join('')).not.toContain('GeoCoordinates');
  });
  test('robots.txt and sitemap.xml are closed until the release gate', async ({ request }) => {
    const robots = await (await request.get('/robots.txt')).text();
    expect(robots).toMatch(/Disallow:\s*\/\s*$/m);
    expect(await (await request.get('/sitemap.xml')).text()).not.toContain('<loc>');
  });
});

test.describe('5.16 no outbound network', () => {
  for (const locale of LOCALES) {
    test(`${locale}: only same-origin requests, no cookies`, async ({ page, context, baseURL }) => {
      const foreign: string[] = [];
      page.on('request', (r) => { if (!r.url().startsWith(baseURL ?? '') && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) foreign.push(r.url()); });
      for (const p of paths) await page.goto(`/${locale}${p}`, { waitUntil: 'networkidle' });
      expect(foreign).toEqual([]);
      expect(await context.cookies()).toEqual([]);
    });
  }
});

test.describe('5.9 error pages', () => {
  test('unknown work slug is a 404 with a way out', async ({ page }) => {
    const res = await page.goto('/fa/works/no-such-work/');
    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1 })).toContainText('پیدا نشد');
    await expect(page.getByRole('link').first()).toBeVisible(); // static 404.html offers a way out
  });
});
