/**
 * Next.js 16 client instrumentation: runs before hydration (see
 * node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/instrumentation-client.md).
 * Starts the opt-in monitoring base; disabled unless NEXT_PUBLIC_VITALS_ENDPOINT is set at
 * build time, and wrapped so a monitoring failure can never affect the app.
 */
import { initMonitoring } from './lib/monitoring/client';

try {
  initMonitoring();
} catch {
  /* monitoring is fire-and-forget by design */
}
