// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { initMonitoring, reportClientError, resetMonitoringForTests } from '../src/lib/monitoring/client';
import { buildErrorReport, resolveMonitoringConfig, sendReport } from '../src/lib/monitoring/vitals';

/**
 * The browser defaults of the monitoring client: the config is read from the build-time
 * env, the window/document targets are discovered from the globals, and the
 * PerformanceObserver factory is used when none is injected. Everything stays fail-closed.
 */
let sent: string[];
const transport = (_endpoint: string, body: string): boolean => {
  sent.push(body);
  return true;
};

beforeEach(() => {
  resetMonitoringForTests();
  sent = [];
  vi.stubEnv('NEXT_PUBLIC_VITALS_ENDPOINT', '/api/v1/vitals');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('monitoring defaults', () => {
  it('reads the endpoint from the environment and starts in the browser', () => {
    class FakeObserver {
      constructor(public cb: (list: { getEntries: () => unknown[] }) => void) {
        this.cb({ getEntries: () => [] });
      }
      observe(): void {}
    }
    (globalThis as unknown as { PerformanceObserver: unknown }).PerformanceObserver = FakeObserver;

    expect(initMonitoring({ transport, random: () => 0, navigationEntries: () => [{ responseStart: 111 }] })).toBe(true);
    window.dispatchEvent(new Event('pagehide'));

    expect(sent).toHaveLength(1);
    expect(JSON.parse(sent[0]!)).toMatchObject({ type: 'vitals', path: '/', metrics: { ttfb: 111 } });
  });

  it('starts without a PerformanceObserver (unsupported browser) and still flushes TTFB', () => {
    (globalThis as unknown as { PerformanceObserver?: unknown }).PerformanceObserver = undefined;
    expect(initMonitoring({ transport, random: () => 0, navigationEntries: () => [{ responseStart: 42 }] })).toBe(true);
    window.dispatchEvent(new Event('pagehide'));
    expect(JSON.parse(sent[0]!)).toMatchObject({ metrics: { ttfb: 42 } });
  });

  it('collects nothing without an endpoint (fail-closed)', () => {
    vi.stubEnv('NEXT_PUBLIC_VITALS_ENDPOINT', '');
    expect(initMonitoring({ transport })).toBe(false);
    expect(sent).toEqual([]);
  });

  it('reportClientError uses the window location, and is off with no endpoint', () => {
    expect(reportClientError(new Error('boom'), undefined, { config: { enabled: true, endpoint: '/v', sampleRate: 1 }, transport })).toBe(true);
    expect(JSON.parse(sent[0]!)).toMatchObject({ type: 'error', path: '/', message: 'boom' });

    resetMonitoringForTests();
    vi.stubEnv('NEXT_PUBLIC_VITALS_ENDPOINT', '');
    expect(reportClientError(new Error('quiet'), undefined, { transport })).toBe(false);
  });

  it('wires the window error and rejection handlers when it starts', () => {
    expect(initMonitoring({ transport, random: () => 0 })).toBe(true);

    window.dispatchEvent(new ErrorEvent('error', { error: new Error('render boom'), message: 'render boom' }));
    const rejection = new Event('unhandledrejection');
    Object.defineProperty(rejection, 'reason', { value: new Error('promise boom') });
    window.dispatchEvent(rejection);

    expect(sent.map((b) => JSON.parse(b))).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: 'error', message: 'render boom' }),
        expect.objectContaining({ type: 'error', message: 'promise boom' }),
      ]),
    );
  });

  it('survives a navigation-timing probe that throws', () => {
    expect(
      initMonitoring({
        transport,
        random: () => 0,
        navigationEntries: () => {
          throw new Error('no timings');
        },
      }),
    ).toBe(true);
    window.dispatchEvent(new Event('pagehide'));
    // No valid metric remains, so nothing is sent — but it must not have thrown.
    expect(sent).toEqual([]);
  });
});

describe('sendReport transport defaults', () => {
  const config = resolveMonitoringConfig({ endpoint: '/api/v1/vitals' });

  it('prefers navigator.sendBeacon when no transport is injected', () => {
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, 'sendBeacon', { value: beacon, configurable: true });
    const report = buildErrorReport({ path: '/fa/', message: 'boom' });

    expect(sendReport(report, config)).toBe(true);
    expect(beacon).toHaveBeenCalledWith('/api/v1/vitals', expect.any(Blob));
  });

  it('falls back to a keepalive fetch when sendBeacon is unavailable', async () => {
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    const fetchMock = vi.fn(async () => ({ ok: true }));
    vi.stubGlobal('fetch', fetchMock);
    const report = buildErrorReport({ path: '/fa/', message: 'boom' });

    expect(await sendReport(report, config)).toBe(true);
    expect(fetchMock).toHaveBeenCalledWith('/api/v1/vitals', expect.objectContaining({ method: 'POST', keepalive: true }));
  });

  it('returns false when the keepalive fetch rejects', async () => {
    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new Error('offline'))));
    const report = buildErrorReport({ path: '/fa/', message: 'boom' });

    expect(await sendReport(report, config)).toBe(false);
  });

  it('returns false when the beacon throws, and when no transport exists at all', () => {
    const report = buildErrorReport({ path: '/fa/', message: 'boom' });
    Object.defineProperty(navigator, 'sendBeacon', {
      value: () => {
        throw new Error('blocked');
      },
      configurable: true,
    });
    expect(sendReport(report, config)).toBe(false);

    Object.defineProperty(navigator, 'sendBeacon', { value: undefined, configurable: true });
    vi.stubGlobal('fetch', undefined);
    expect(sendReport(report, config)).toBe(false);
  });
});
