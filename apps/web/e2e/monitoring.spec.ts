import { expect, test } from '@playwright/test';

/**
 * The monitoring base is opt-in and fails closed: with no NEXT_PUBLIC_VITALS_ENDPOINT
 * at build time `initMonitoring()` is a silent no-op, so no page may ever send a vitals
 * report. This is the browser-level regression guard for that default — it runs against
 * the normal export, which is built without the endpoint (docs/MONITORING.fa.md).
 */
test.describe('monitoring is fail-closed on the default build', () => {
  test('no vitals report leaves the page', async ({ page }) => {
    const vitals: string[] = [];
    page.on('request', (request) => {
      if (/vitals/i.test(request.url())) vitals.push(request.url());
    });

    for (const path of ['/fa/', '/fa/kings/cyrus-the-great/', '/fa/works/', '/en/']) {
      await page.goto(path, { waitUntil: 'load' });
    }
    // Navigating away fires the pagehide flush of the previous page; settle, then assert.
    await page.goto('about:blank');
    expect(vitals).toEqual([]);
  });
});
