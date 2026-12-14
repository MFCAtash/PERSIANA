/**
 * Next.js 16 client instrumentation: runs before hydration (see
 * node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation-client.md).
 *
 * The monitoring base is opt-in and OFF by default. `NEXT_PUBLIC_VITALS_ENDPOINT` is inlined at
 * build time, so on the default build this module is a no-op AND the monitoring client stays a
 * lazy chunk the browser never requests — it is out of every page's first-render JS (see
 * docs/MONITORING.fa.md). When an endpoint IS configured the client is pulled in on demand, still
 * wrapped so a monitoring failure can never affect the app.
 */
const endpoint = process.env.NEXT_PUBLIC_VITALS_ENDPOINT;

if (endpoint && endpoint.trim()) {
  void import('./lib/monitoring/client')
    .then(({ initMonitoring }) => {
      try {
        initMonitoring();
      } catch {
        /* monitoring is fire-and-forget by design */
      }
    })
    .catch(() => {
      /* a failed lazy load must never surface to the page */
    });
}
