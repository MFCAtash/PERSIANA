/**
 * Browser wiring for the monitoring base: registers PerformanceObservers, flushes one vitals
 * report when the page is hidden, and forwards window errors / unhandled rejections.
 *
 * Everything is opt-in (see `./vitals`): with no endpoint configured at build time this module
 * is a silent no-op, and every failure path is swallowed — monitoring must never break a page.
 * Started once from `src/instrumentation-client.ts` (Next.js 16 client instrumentation, which
 * runs before hydration) and by the segment error boundaries via `reportClientError`.
 */
import {
  buildErrorReport,
  buildVitalsReport,
  clsFromShifts,
  inpFromEvents,
  lcpFromEntries,
  resolveMonitoringConfig,
  sendReport,
  shouldSample,
  type EventTimingLike,
  type LayoutShiftLike,
  type MetricName,
  type MonitoringConfig,
  type ReportTransport,
} from './vitals';

type ObserverLike = { observe: (options: Record<string, unknown>) => void };
type ObserverFactory = (callback: (entries: readonly unknown[]) => void) => ObserverLike | null;
type EventTargetLike = {
  addEventListener: (type: string, handler: (event: never) => void) => void;
  removeEventListener?: (type: string, handler: (event: never) => void) => void;
  location?: { pathname: string };
  visibilityState?: string;
};

export interface MonitoringDeps {
  config?: MonitoringConfig;
  transport?: ReportTransport;
  observerFactory?: ObserverFactory;
  /** navigation-timing entries (`responseStart` = TTFB), defaults to performance.getEntriesByType */
  navigationEntries?: () => readonly { responseStart?: number }[];
  windowTarget?: EventTargetLike;
  documentTarget?: EventTargetLike;
  doNotTrack?: string | null;
  random?: () => number;
  now?: () => number;
}

function defaultConfig(): MonitoringConfig {
  return resolveMonitoringConfig({
    endpoint: process.env.NEXT_PUBLIC_VITALS_ENDPOINT,
    sampleRate: process.env.NEXT_PUBLIC_VITALS_SAMPLE_RATE,
  });
}

function defaultObserverFactory(): ObserverFactory {
  return (callback) => {
    const PO = (globalThis as { PerformanceObserver?: typeof PerformanceObserver }).PerformanceObserver;
    if (typeof PO !== 'function') return null;
    return new PO((list) => callback(list.getEntries())) as unknown as ObserverLike;
  };
}

function defaultTarget(which: 'window' | 'document'): EventTargetLike | undefined {
  const g = globalThis as unknown as Record<string, unknown>;
  const value = g[which];
  return value && typeof value === 'object' ? (value as EventTargetLike) : undefined;
}

let started = false;
const recentErrors = new Map<string, number>();

const errorParts = (error: unknown): { message: string; stack?: string } => {
  if (error instanceof Error) return error.stack ? { message: error.message, stack: error.stack } : { message: error.message };
  if (typeof error === 'string') return { message: error };
  try {
    return { message: String(error) };
  } catch {
    return { message: 'Unknown error' };
  }
};

/**
 * Reports one client error (used by the segment error boundaries and the window handlers).
 * Disabled configurations collect nothing. Identical errors within 5s are reported once.
 */
export function reportClientError(error: unknown, digest?: string, deps: MonitoringDeps = {}): boolean | Promise<boolean> {
  try {
    const config = deps.config ?? defaultConfig();
    if (!config.enabled) return false;
    const now = deps.now ?? Date.now;
    const target = deps.windowTarget ?? defaultTarget('window');
    const path = target?.location?.pathname ?? '/';
    const { message, stack } = errorParts(error);
    const key = `${path} ${message}`;
    const last = recentErrors.get(key);
    const at = now();
    if (last !== undefined && at - last < 5000) return false;
    recentErrors.set(key, at);
    return sendReport(buildErrorReport({ path, message, stack, digest }), config, deps.transport);
  } catch {
    return false;
  }
}

/**
 * Starts collection. Returns true only when this call actually started it (enabled, sampled in,
 * not Do-Not-Track, first call). Safe to call repeatedly and outside a browser.
 */
export function initMonitoring(deps: MonitoringDeps = {}): boolean {
  try {
    if (started) return false;
    const config = deps.config ?? defaultConfig();
    if (!config.enabled) return false;
    const nav = (globalThis as { navigator?: { doNotTrack?: string | null } }).navigator;
    const doNotTrack = deps.doNotTrack ?? nav?.doNotTrack ?? null;
    if (doNotTrack === '1') return false;
    if (!shouldSample(config.sampleRate, deps.random)) return false;

    const win = deps.windowTarget ?? defaultTarget('window');
    const doc = deps.documentTarget ?? defaultTarget('document');
    if (!win || !doc) return false;
    started = true;

    const path = (): string => win.location?.pathname ?? '/';
    const shifts: LayoutShiftLike[] = [];
    const lcpEntries: { startTime: number; size?: number }[] = [];
    const eventEntries: EventTimingLike[] = [];
    let fcp: number | undefined;
    let clsSupported = false;
    let inpSupported = false;
    let flushed = false;

    const navigationEntries =
      deps.navigationEntries ??
      ((): readonly { responseStart?: number }[] => {
        const perf = (globalThis as { performance?: Performance }).performance;
        return (perf?.getEntriesByType('navigation') as PerformanceNavigationTiming[] | undefined) ?? [];
      });
    let ttfb: number | undefined;
    try {
      const first = navigationEntries()[0];
      if (first && typeof first.responseStart === 'number' && first.responseStart >= 0) ttfb = first.responseStart;
    } catch {
      /* navigation timing is best-effort */
    }

    const factory = deps.observerFactory ?? defaultObserverFactory();
    const observe = (type: string, onEntries: (entries: readonly Record<string, unknown>[]) => void): boolean => {
      try {
        const observer = factory((entries) => onEntries(entries as readonly Record<string, unknown>[]));
        if (!observer) return false;
        observer.observe(type === 'event' ? { type, buffered: true, durationThreshold: 0 } : { type, buffered: true });
        return true;
      } catch {
        return false;
      }
    };

    observe('paint', (entries) => {
      for (const e of entries) if (e.name === 'first-contentful-paint' && typeof e.startTime === 'number') fcp = e.startTime;
    });
    observe('largest-contentful-paint', (entries) => {
      for (const e of entries) {
        if (typeof e.startTime === 'number') lcpEntries.push({ startTime: e.startTime, size: typeof e.size === 'number' ? e.size : undefined });
      }
    });
    clsSupported = observe('layout-shift', (entries) => {
      for (const e of entries) {
        if (typeof e.value === 'number' && typeof e.startTime === 'number') {
          shifts.push({ value: e.value, startTime: e.startTime, hadRecentInput: e.hadRecentInput === true });
        }
      }
    });
    inpSupported = observe('event', (entries) => {
      for (const e of entries) {
        if (typeof e.duration === 'number') eventEntries.push({ duration: e.duration, interactionId: typeof e.interactionId === 'number' ? e.interactionId : undefined });
      }
    });

    const flush = (): void => {
      if (flushed) return;
      flushed = true;
      try {
        const metrics: Partial<Record<MetricName, number>> = {
          ttfb,
          fcp,
          lcp: lcpFromEntries(lcpEntries),
          ...(clsSupported ? { cls: clsFromShifts(shifts) } : {}),
          ...(inpSupported ? { inp: inpFromEvents(eventEntries) } : {}),
        };
        const report = buildVitalsReport(path(), metrics);
        if (report) void sendReport(report, config, deps.transport);
      } catch {
        /* a failed report must never surface to the page */
      }
    };

    doc.addEventListener('visibilitychange', (() => {
      if (doc.visibilityState === 'hidden') flush();
    }) as never);
    win.addEventListener('pagehide', flush as never);
    win.addEventListener(
      'error',
      ((event: { error?: unknown; message?: string }) => {
        void reportClientError(event.error ?? event.message ?? 'Unknown error', undefined, {
          config,
          transport: deps.transport,
          windowTarget: win,
          now: deps.now,
        });
      }) as never,
    );
    win.addEventListener(
      'unhandledrejection',
      ((event: { reason?: unknown }) => {
        void reportClientError(event.reason ?? 'Unhandled rejection', undefined, {
          config,
          transport: deps.transport,
          windowTarget: win,
          now: deps.now,
        });
      }) as never,
    );
    return true;
  } catch {
    return false;
  }
}

/** Test hook: clears the started flag and the error dedupe memory between cases. */
export function resetMonitoringForTests(): void {
  started = false;
  recentErrors.clear();
}
