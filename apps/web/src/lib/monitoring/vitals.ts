/**
 * Dependency-free Web Vitals collection + reporting payloads (pure, no globals at import time).
 *
 * Design constraints from the project itself:
 *  - **Off by default.** The public build sets no endpoint, so nothing is collected or sent and
 *    the privacy page ("no telemetry") stays true. Enabling collection is a deliberate build-time
 *    decision (`NEXT_PUBLIC_VITALS_ENDPOINT`), documented in `docs/MONITORING.fa.md`. Turning it
 *    on also requires updating the privacy page text first — see that doc.
 *  - **No identifiers.** Reports carry only the page path (never query/hash), metric numbers and,
 *    for errors, a truncated message/stack. No cookies, no user ids, no fingerprinting.
 *  - **Never breaks the page.** Every entry point is guarded; a monitoring failure is silent.
 *
 * Metric definitions follow the web-vitals model (session-window CLS, last-candidate LCP,
 * per-interaction max for INP) without the library: the INP figure here is the worst
 * interaction's longest event duration, a close approximation (see docs/MONITORING.fa.md).
 */

export type MetricName = 'ttfb' | 'fcp' | 'lcp' | 'cls' | 'inp';
export type MetricRating = 'good' | 'needs-improvement' | 'poor';

export const METRIC_NAMES: readonly MetricName[] = ['ttfb', 'fcp', 'lcp', 'cls', 'inp'];

/** Google's standard thresholds (good / poor boundaries). CLS is unitless, the rest are ms. */
export const METRIC_THRESHOLDS: Record<MetricName, { good: number; poor: number }> = {
  ttfb: { good: 800, poor: 1800 },
  fcp: { good: 1800, poor: 3000 },
  lcp: { good: 2500, poor: 4000 },
  cls: { good: 0.1, poor: 0.25 },
  inp: { good: 200, poor: 500 },
};

export function rateMetric(name: MetricName, value: number): MetricRating {
  const t = METRIC_THRESHOLDS[name];
  if (value <= t.good) return 'good';
  if (value <= t.poor) return 'needs-improvement';
  return 'poor';
}

export interface MonitoringConfig {
  enabled: boolean;
  /** absolute http(s) URL or same-origin path starting with `/` (never protocol-relative) */
  endpoint: string | null;
  sampleRate: number;
}

export interface MonitoringEnvLike {
  endpoint?: string | null;
  sampleRate?: string | null;
}

/**
 * Resolves the build-time monitoring config. Disabled unless a valid endpoint is present;
 * an invalid endpoint disables collection rather than guessing (fail closed, privacy-first).
 */
export function resolveMonitoringConfig(env: MonitoringEnvLike = {}): MonitoringConfig {
  const rawRate = Number.parseFloat(env.sampleRate ?? '');
  const sampleRate = Number.isFinite(rawRate) ? Math.min(1, Math.max(0, rawRate)) : 1;
  const endpoint = (env.endpoint ?? '').trim();
  if (!endpoint) return { enabled: false, endpoint: null, sampleRate };
  if (endpoint.startsWith('/') && !endpoint.startsWith('//')) return { enabled: true, endpoint, sampleRate };
  try {
    const url = new URL(endpoint);
    if (url.protocol === 'http:' || url.protocol === 'https:') return { enabled: true, endpoint: url.toString(), sampleRate };
  } catch {
    /* fall through: invalid endpoint disables monitoring */
  }
  return { enabled: false, endpoint: null, sampleRate };
}

/** True when this page view belongs to the sampled fraction. `random` is injectable for tests. */
export function shouldSample(sampleRate: number, random: () => number = Math.random): boolean {
  if (sampleRate <= 0) return false;
  if (sampleRate >= 1) return true;
  const r = random();
  return Number.isFinite(r) && r >= 0 && r < sampleRate;
}

/** Path-only form of a URL/location: no query, no hash, no origin. Always starts with `/`. */
export function sanitizePath(input: string): string {
  let path = input;
  // Strip scheme+authority (or protocol-relative authority) by hand: the result must never
  // be fetched, and an invented absolute base URL would trip the offline net:audit.
  const schemeAt = input.indexOf('://');
  const authorityEnd = schemeAt !== -1 ? schemeAt + 3 : input.startsWith('//') ? 2 : -1;
  if (authorityEnd !== -1) {
    const pathAt = input.indexOf('/', authorityEnd);
    path = pathAt === -1 ? '/' : input.slice(pathAt);
  }
  path = (path.split(/[?#]/)[0] ?? path).trim();
  if (!path.startsWith('/')) path = `/${path}`;
  return path.length > 200 ? path.slice(0, 200) : path;
}

const truncate = (value: string, max: number): string => (value.length > max ? value.slice(0, max) : value);

/** CLS via the official session-window rule: shifts <1s apart belong to one window capped at 5s. */
export interface LayoutShiftLike {
  value: number;
  startTime: number;
  hadRecentInput?: boolean;
}

export function clsFromShifts(entries: readonly LayoutShiftLike[]): number {
  const sorted = entries.filter((e) => Number.isFinite(e.value) && e.value >= 0).sort((a, b) => a.startTime - b.startTime);
  let max = 0;
  let windowSum = 0;
  let windowStart = 0;
  let lastStart = 0;
  let open = false;
  for (const entry of sorted) {
    if (entry.hadRecentInput) continue;
    if (!open || entry.startTime - lastStart >= 1000 || entry.startTime - windowStart >= 5000) {
      windowSum = entry.value;
      windowStart = entry.startTime;
      open = true;
    } else {
      windowSum += entry.value;
    }
    lastStart = entry.startTime;
    if (windowSum > max) max = windowSum;
  }
  return max;
}

/** LCP = startTime of the last candidate that actually painted (size > 0). */
export function lcpFromEntries(entries: readonly { startTime: number; size?: number }[]): number | undefined {
  let last: number | undefined;
  for (const e of entries) {
    if (Number.isFinite(e.startTime) && e.startTime >= 0 && (e.size ?? 1) > 0) last = e.startTime;
  }
  return last;
}

/**
 * INP approximation: group event-timing entries by interaction, take each interaction's longest
 * event duration, then the worst interaction wins. Entries without an interactionId are treated
 * as standalone interactions. This skips web-vitals' percentile trimming for very long sessions,
 * so treat the figure as a conservative (pessimistic) INP.
 */
export interface EventTimingLike {
  duration: number;
  interactionId?: number;
}

export function inpFromEvents(entries: readonly EventTimingLike[]): number | undefined {
  const worstByInteraction = new Map<number, number>();
  entries.forEach((e, i) => {
    if (!Number.isFinite(e.duration) || e.duration <= 0) return;
    const id = e.interactionId && e.interactionId > 0 ? e.interactionId : -1 - i;
    worstByInteraction.set(id, Math.max(worstByInteraction.get(id) ?? 0, e.duration));
  });
  if (worstByInteraction.size === 0) return undefined;
  return Math.max(...worstByInteraction.values());
}

export interface VitalsReport {
  type: 'vitals';
  path: string;
  metrics: Partial<Record<MetricName, number>>;
  ratings: Partial<Record<MetricName, MetricRating>>;
}

export interface ErrorReport {
  type: 'error';
  path: string;
  message: string;
  stack?: string;
  digest?: string;
}

export type MonitoringReport = VitalsReport | ErrorReport;

/** Builds a vitals payload, dropping invalid metric values; `null` when nothing valid remains. */
export function buildVitalsReport(path: string, metrics: Partial<Record<MetricName, number | undefined>>): VitalsReport | null {
  const clean: Partial<Record<MetricName, number>> = {};
  const ratings: Partial<Record<MetricName, MetricRating>> = {};
  for (const name of METRIC_NAMES) {
    const value = metrics[name];
    if (value === undefined || !Number.isFinite(value) || value < 0) continue;
    clean[name] = value;
    ratings[name] = rateMetric(name, value);
  }
  if (Object.keys(clean).length === 0) return null;
  return { type: 'vitals', path: sanitizePath(path), metrics: clean, ratings };
}

/** Builds an error payload with hard caps (the server enforces the same caps). */
export function buildErrorReport(input: { path: string; message: string; stack?: string; digest?: string }): ErrorReport {
  const report: ErrorReport = { type: 'error', path: sanitizePath(input.path), message: truncate(input.message.trim() || 'Unknown error', 300) };
  if (input.stack?.trim()) report.stack = truncate(input.stack, 2000);
  if (input.digest?.trim()) report.digest = truncate(input.digest.trim(), 64);
  return report;
}

export type ReportTransport = (endpoint: string, body: string) => boolean | Promise<boolean>;

/**
 * Sends one report via `sendBeacon` (text/plain, so no CORS preflight) with a keepalive-`fetch`
 * fallback. Returns false — without throwing — when disabled or no transport exists, so callers
 * can fire-and-forget. `transport` is injectable for tests and for non-browser runtimes.
 */
export function sendReport(report: MonitoringReport, config: MonitoringConfig, transport?: ReportTransport): boolean | Promise<boolean> {
  if (!config.enabled || !config.endpoint) return false;
  const body = JSON.stringify(report);
  const endpoint: string = config.endpoint;
  if (transport) {
    try {
      return transport(endpoint, body);
    } catch {
      return false;
    }
  }
  try {
    const nav = (globalThis as { navigator?: Navigator }).navigator;
    if (nav && typeof nav.sendBeacon === 'function') {
      return nav.sendBeacon(endpoint, new Blob([body], { type: 'text/plain' }));
    }
    if (typeof fetch === 'function') {
      return fetch(endpoint, { method: 'POST', body, keepalive: true, headers: { 'Content-Type': 'text/plain' } })
        .then((r) => r.ok)
        .catch(() => false);
    }
  } catch {
    return false;
  }
  return false;
}
