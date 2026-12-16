// Uptime probing logic for scripts/uptime-check.mjs (no dependencies, injectable fetch/sleep for tests).

export const DEFAULT_TARGETS = ['http://localhost:3000/', 'http://localhost:8000/health/ready'];

const positiveInt = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : fallback;
};

const nonNegativeInt = (value, fallback) => {
  const n = Number(value);
  return Number.isFinite(n) && n >= 0 ? Math.floor(n) : fallback;
};

/**
 * Resolves probe targets and options from CLI args + environment.
 * Precedence: --url (repeatable) > UPTIME_URLS (comma-separated) > UPTIME_SITE_URL/UPTIME_API_URL > local defaults.
 */
export function parseArgs(argv, env = {}) {
  const urls = [];
  let timeoutMs = 5000;
  let retries = 2;
  let json = false;
  let webhook = (env.ALERT_WEBHOOK_URL || '').trim();
  let alertOn = (env.ALERT_ON || 'down').trim().toLowerCase() === 'always' ? 'always' : 'down';
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--json') json = true;
    else if (arg === '--url') urls.push(argv[++i]);
    else if (arg.startsWith('--url=')) urls.push(arg.slice('--url='.length));
    else if (arg.startsWith('--timeout=')) timeoutMs = positiveInt(arg.slice('--timeout='.length), timeoutMs);
    else if (arg.startsWith('--retries=')) retries = nonNegativeInt(arg.slice('--retries='.length), retries);
    else if (arg === '--timeout') timeoutMs = positiveInt(argv[++i], timeoutMs);
    else if (arg === '--retries') retries = nonNegativeInt(argv[++i], retries);
    else if (arg === '--webhook') webhook = (argv[++i] || '').trim();
    else if (arg.startsWith('--webhook=')) webhook = arg.slice('--webhook='.length).trim();
    else if (arg === '--alert-on') alertOn = (argv[++i] || 'down').trim().toLowerCase() === 'always' ? 'always' : 'down';
    else if (arg.startsWith('--alert-on=')) alertOn = arg.slice('--alert-on='.length).trim().toLowerCase() === 'always' ? 'always' : 'down';
  }
  const fromEnv = (env.UPTIME_URLS || '')
    .split(',')
    .map((u) => u.trim())
    .filter(Boolean);
  const named = [env.UPTIME_SITE_URL, env.UPTIME_API_URL].map((u) => (u || '').trim()).filter(Boolean);
  const configured = urls.length > 0 || fromEnv.length > 0 || named.length > 0;
  const targets = urls.length > 0 ? urls : fromEnv.length > 0 ? fromEnv : named.length > 0 ? named : [...DEFAULT_TARGETS];
  return { targets, timeoutMs, retries, json, configured, webhook, alertOn };
}

const defaultSleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** One probe attempt. `ok` means HTTP 2xx/3xx (redirects are followed by fetch first). */
export async function checkOnce(url, { timeoutMs = 5000, fetchImpl = fetch, now = Date.now } = {}) {
  const started = now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(url, { signal: controller.signal, redirect: 'follow' });
    return { url, ok: response.status >= 200 && response.status < 400, status: response.status, latencyMs: now() - started };
  } catch (error) {
    return { url, ok: false, status: null, latencyMs: now() - started, error: error?.name === 'AbortError' ? `timeout after ${timeoutMs}ms` : String(error?.message || error) };
  } finally {
    clearTimeout(timer);
  }
}

/** Probes with retries and linear backoff (250ms, 500ms, …) until success or attempts exhausted. */
export async function checkTarget(url, { timeoutMs = 5000, retries = 2, fetchImpl = fetch, sleep = defaultSleep, now = Date.now } = {}) {
  let last;
  for (let attempt = 1; attempt <= retries + 1; attempt++) {
    last = await checkOnce(url, { timeoutMs, fetchImpl, now });
    if (last.ok) return { ...last, attempts: attempt };
    if (attempt <= retries) await sleep(250 * attempt);
  }
  return { ...last, attempts: retries + 1 };
}

/** Probes every target (sequentially, so latency numbers stay honest) and summarises. */
export async function checkAll(targets, options = {}) {
  const results = [];
  for (const url of targets) results.push(await checkTarget(url, options));
  return { results, ok: results.every((r) => r.ok), down: results.filter((r) => !r.ok).length };
}

/** The JSON body posted to an alert webhook. The webhook URL itself is never included. */
export function buildAlertBody({ ok, results, configured = true, checkedAt = new Date().toISOString() }) {
  const down = results.filter((r) => !r.ok);
  return {
    event: 'persiana.uptime',
    ok,
    checkedAt,
    configured,
    total: results.length,
    down: down.length,
    failed: down.map((r) => ({ url: r.url, status: r.status ?? null, error: r.error ?? null, latencyMs: r.latencyMs })),
  };
}

/**
 * POSTs an alert to a webhook (Slack/Discord/generic). Never throws: an unreachable alert endpoint must not
 * change the probe's own exit code. Returns {ok, status} or {ok:false, error}.
 */
export async function sendAlert(webhookUrl, body, { fetchImpl = fetch, timeoutMs = 5000, now = Date.now } = {}) {
  if (!webhookUrl) return { ok: false, skipped: true };
  const started = now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetchImpl(webhookUrl, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    return { ok: response.ok, status: response.status, latencyMs: now() - started };
  } catch (error) {
    return { ok: false, status: null, latencyMs: now() - started, error: error?.name === 'AbortError' ? `timeout after ${timeoutMs}ms` : String(error?.message || error) };
  } finally {
    clearTimeout(timer);
  }
}
