#!/usr/bin/env node
// Uptime probe for the static site and the API readiness endpoint.
//   node scripts/uptime-check.mjs [--url=URL ...] [--timeout=ms] [--retries=n] [--json]
//   node scripts/uptime-check.mjs --webhook=https://… [--alert-on=down|always]
// Targets come from --url, else $UPTIME_URLS, else $UPTIME_SITE_URL + $UPTIME_API_URL,
// else the local dev defaults (site :3000, API :8000/health/ready). Exit 1 when any target is down.
// A webhook (or $ALERT_WEBHOOK_URL) is POSTed a compact JSON summary when a probe fails (or always with
// --alert-on=always); a failed alert never changes the exit code. See docs/MONITORING.fa.md.
import { buildAlertBody, checkAll, parseArgs, sendAlert } from './lib/uptime.mjs';

const options = parseArgs(process.argv.slice(2), process.env);
const { results, ok } = await checkAll(options.targets, { timeoutMs: options.timeoutMs, retries: options.retries });
const checkedAt = new Date().toISOString();

if (options.json) {
  console.log(JSON.stringify({ ok, checkedAt, configured: options.configured, results }, null, 1));
} else {
  for (const r of results) {
    const attempts = r.attempts > 1 ? ` (attempt ${r.attempts})` : '';
    console.log(
      r.ok
        ? `OK   ${String(r.status).padEnd(3)} ${String(r.latencyMs).padStart(5)}ms  ${r.url}${attempts}`
        : `DOWN ${String(r.status ?? '---').padEnd(3)} ${String(r.latencyMs).padStart(5)}ms  ${r.url}  ${r.error || 'non-2xx/3xx'}${attempts}`,
    );
  }
  console.log(`uptime-check: ${results.filter((r) => r.ok).length}/${results.length} target(s) up${options.configured ? '' : ' (local defaults — set UPTIME_SITE_URL/UPTIME_API_URL)'}`);
}

if (options.webhook && (options.alertOn === 'always' || !ok)) {
  const alert = await sendAlert(options.webhook, buildAlertBody({ ok, results, configured: options.configured, checkedAt }), { timeoutMs: options.timeoutMs });
  // the URL is deliberately not printed: webhooks are credentials
  console.log(alert.ok ? `uptime-check: alert sent (HTTP ${alert.status})` : `uptime-check: alert FAILED (${alert.error || `HTTP ${alert.status}`})`);
}

process.exit(ok ? 0 : 1);