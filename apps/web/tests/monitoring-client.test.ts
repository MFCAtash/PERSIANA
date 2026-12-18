import { describe, expect, it, vi } from 'vitest';
import { initMonitoring, reportClientError, resetMonitoringForTests, type MonitoringDeps } from '../src/lib/monitoring/client';
import { resolveMonitoringConfig } from '../src/lib/monitoring/vitals';

interface FakeObserver {
  callback: (entries: readonly unknown[]) => void;
  observedType?: string;
}

function fakeTarget(pathname = '/fa/kings/cyrus-the-great/', visibilityState = 'visible') {
  const handlers = new Map<string, ((event: never) => void)[]>();
  return {
    visibilityState,
    location: { pathname },
    addEventListener: vi.fn((type: string, handler: (event: never) => void) => {
      handlers.set(type, [...(handlers.get(type) ?? []), handler]);
    }),
    dispatch(type: string, event: unknown = {}) {
      for (const h of handlers.get(type) ?? []) h(event as never);
    },
    handlers,
  };
}

function setup(overrides: Partial<MonitoringDeps> = {}) {
  resetMonitoringForTests();
  const observers: FakeObserver[] = [];
  const sent: { endpoint: string; body: string }[] = [];
  const win = fakeTarget();
  const doc = fakeTarget();
  const deps: MonitoringDeps = {
    config: resolveMonitoringConfig({ endpoint: '/api/v1/vitals' }),
    transport: (endpoint, body) => {
      sent.push({ endpoint, body });
      return true;
    },
    observerFactory: (callback) => {
      const observer: FakeObserver = { callback };
      observers.push(observer);
      return {
        observe: (options: Record<string, unknown>) => {
          observer.observedType = String(options.type);
        },
      };
    },
    navigationEntries: () => [{ responseStart: 320 }],
    windowTarget: win,
    documentTarget: doc,
    doNotTrack: null,
    random: () => 0,
    now: () => 1000,
    ...overrides,
  };
  const emit = (type: string, entries: readonly unknown[]) => {
    for (const o of observers) if (o.observedType === type) o.callback(entries);
  };
  return { deps, win, doc, sent, emit, observers };
}

describe('initMonitoring gating', () => {
  it('does nothing when disabled, sampled out, or Do-Not-Track', () => {
    const a = setup({ config: resolveMonitoringConfig({}) });
    expect(initMonitoring(a.deps)).toBe(false);
    expect(a.observers).toHaveLength(0);

    const b = setup({ config: resolveMonitoringConfig({ endpoint: '/v', sampleRate: '0' }) });
    expect(initMonitoring(b.deps)).toBe(false);

    const c = setup({ doNotTrack: '1' });
    expect(initMonitoring(c.deps)).toBe(false);
  });

  it('starts once and refuses a second start', () => {
    const s = setup();
    expect(initMonitoring(s.deps)).toBe(true);
    expect(initMonitoring(s.deps)).toBe(false);
    expect(s.observers.map((o) => o.observedType)).toEqual(['paint', 'largest-contentful-paint', 'layout-shift', 'event']);
  });

  it('survives an observer factory that throws', () => {
    const s = setup({
      observerFactory: () => {
        throw new Error('no observers today');
      },
    });
    expect(() => initMonitoring(s.deps)).not.toThrow();
    expect(initMonitoring(s.deps)).toBe(false);
  });

  it('fails closed (no throw) when a target refuses to listen', () => {
    const s = setup({
      documentTarget: {
        visibilityState: 'visible',
        location: { pathname: '/fa/' },
        addEventListener: () => {
          throw new Error('no listen');
        },
      },
    });
    expect(() => initMonitoring(s.deps)).not.toThrow();
    expect(initMonitoring(s.deps)).toBe(false);
  });

  it('fails closed when the global window/document targets are unavailable', () => {
    const s = setup();
    const deps: MonitoringDeps = { ...s.deps };
    delete deps.windowTarget;
    delete deps.documentTarget;
    expect(initMonitoring(deps)).toBe(false);
  });

  it('survives a factory that returns null (unsupported browser)', () => {
    const s = setup({ observerFactory: () => null });
    expect(initMonitoring(s.deps)).toBe(true);
    s.doc.visibilityState = 'hidden';
    s.doc.dispatch('visibilitychange');
    expect(s.sent).toHaveLength(1);
    expect(JSON.parse(s.sent[0]!.body)).toMatchObject({ type: 'vitals', metrics: { ttfb: 320 } });
  });
});

describe('vitals flush', () => {
  it('aggregates observers and sends exactly once on hidden', () => {
    const s = setup();
    expect(initMonitoring(s.deps)).toBe(true);
    s.emit('paint', [{ name: 'first-paint', startTime: 50 }, { name: 'first-contentful-paint', startTime: 410 }]);
    s.emit('largest-contentful-paint', [{ startTime: 900, size: 42 }]);
    s.emit('layout-shift', [
      { value: 0.05, startTime: 100, hadRecentInput: false },
      { value: 0.4, startTime: 150, hadRecentInput: true },
    ]);
    s.emit('event', [{ duration: 80, interactionId: 7 }]);

    s.doc.visibilityState = 'hidden';
    s.doc.dispatch('visibilitychange');
    s.doc.dispatch('visibilitychange');
    s.win.dispatch('pagehide');

    expect(s.sent).toHaveLength(1);
    const payload = JSON.parse(s.sent[0]!.body);
    expect(payload).toMatchObject({ type: 'vitals', path: '/fa/kings/cyrus-the-great/' });
    expect(payload.metrics.ttfb).toBe(320);
    expect(payload.metrics.fcp).toBe(410);
    expect(payload.metrics.lcp).toBe(900);
    expect(payload.metrics.cls).toBeCloseTo(0.05);
    expect(payload.metrics.inp).toBe(80);
    expect(payload.ratings.cls).toBe('good');
  });

  it('reports a zero CLS when layout shifts are supported but none occurred', () => {
    const s = setup();
    initMonitoring(s.deps);
    s.win.dispatch('pagehide');
    const payload = JSON.parse(s.sent[0]!.body);
    expect(payload.metrics.cls).toBe(0);
    expect(payload.metrics.inp).toBeUndefined();
  });
});

describe('error reporting', () => {
  it('forwards window error and rejection events as truncated payloads', () => {
    const s = setup();
    initMonitoring(s.deps);
    s.win.dispatch('error', { error: new Error('render boom'), message: 'render boom' });
    s.win.dispatch('unhandledrejection', { reason: new Error('promise boom') });

    expect(s.sent).toHaveLength(2);
    expect(JSON.parse(s.sent[0]!.body)).toMatchObject({ type: 'error', message: 'render boom' });
    expect(JSON.parse(s.sent[1]!.body)).toMatchObject({ type: 'error', message: 'promise boom' });
  });

  it('dedupes identical errors within 5 seconds', () => {
    const s = setup();
    const err = new Error('same again');
    expect(reportClientError(err, 'digest-1', s.deps)).toBe(true);
    expect(reportClientError(err, 'digest-1', s.deps)).toBe(false);
    expect(s.sent).toHaveLength(1);
    expect(JSON.parse(s.sent[0]!.body)).toMatchObject({ digest: 'digest-1' });
  });

  it('sends nothing when monitoring is disabled', () => {
    const s = setup({ config: resolveMonitoringConfig({}) });
    expect(reportClientError(new Error('quiet'), undefined, s.deps)).toBe(false);
    expect(s.sent).toHaveLength(0);
  });

  it('handles non-Error values without throwing', () => {
    const s = setup();
    expect(() => reportClientError({ weird: true }, undefined, s.deps)).not.toThrow();
    expect(() => reportClientError(undefined, undefined, s.deps)).not.toThrow();
  });

  it('reports string errors and survives an object whose string conversion throws', () => {
    const s = setup();
    expect(reportClientError('plain failure', undefined, s.deps)).toBe(true);
    expect(JSON.parse(s.sent[0]!.body)).toMatchObject({ type: 'error', message: 'plain failure' });
    const hostile = { toString: () => { throw new Error('no string'); } };
    expect(reportClientError(hostile, undefined, s.deps)).toBe(true);
    expect(JSON.parse(s.sent[1]!.body)).toMatchObject({ type: 'error', message: 'Unknown error' });
  });
});
