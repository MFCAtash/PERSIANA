import { describe, expect, it, vi } from 'vitest';
import {
  buildErrorReport,
  buildVitalsReport,
  clsFromShifts,
  inpFromEvents,
  lcpFromEntries,
  rateMetric,
  resolveMonitoringConfig,
  sanitizePath,
  sendReport,
  shouldSample,
} from '../src/lib/monitoring/vitals';

describe('monitoring config resolves fail-closed', () => {
  it('is disabled without an endpoint', () => {
    expect(resolveMonitoringConfig({})).toEqual({ enabled: false, endpoint: null, sampleRate: 1 });
    expect(resolveMonitoringConfig({ endpoint: '   ' }).enabled).toBe(false);
  });

  it('accepts same-origin paths and http(s) URLs', () => {
    expect(resolveMonitoringConfig({ endpoint: '/api/v1/vitals' })).toMatchObject({ enabled: true, endpoint: '/api/v1/vitals' });
    expect(resolveMonitoringConfig({ endpoint: 'https://example.com/v' })).toMatchObject({ enabled: true, endpoint: 'https://example.com/v' });
    expect(resolveMonitoringConfig({ endpoint: 'http://localhost:8000/api/v1/vitals' }).enabled).toBe(true);
  });

  it('rejects protocol-relative, script and malformed endpoints', () => {
    for (const bad of ['//evil.example/v', 'javascript:alert(1)', 'ftp://x/v', 'not a url']) {
      expect(resolveMonitoringConfig({ endpoint: bad }).enabled, bad).toBe(false);
    }
  });

  it('parses and clamps the sample rate, defaulting invalid values to 1', () => {
    expect(resolveMonitoringConfig({ endpoint: '/v', sampleRate: '0.25' }).sampleRate).toBe(0.25);
    expect(resolveMonitoringConfig({ endpoint: '/v', sampleRate: '7' }).sampleRate).toBe(1);
    expect(resolveMonitoringConfig({ endpoint: '/v', sampleRate: '-2' }).sampleRate).toBe(0);
    expect(resolveMonitoringConfig({ endpoint: '/v', sampleRate: 'soon' }).sampleRate).toBe(1);
  });

  it('samples deterministically at the boundaries', () => {
    expect(shouldSample(0, () => 0)).toBe(false);
    expect(shouldSample(1, () => 0.999)).toBe(true);
    expect(shouldSample(0.5, () => 0.49)).toBe(true);
    expect(shouldSample(0.5, () => 0.5)).toBe(false);
    expect(shouldSample(2, () => 0.99)).toBe(true);
  });
});

describe('path sanitization keeps reports identifier-free', () => {
  it('keeps only the pathname', () => {
    expect(sanitizePath('/fa/kings/cyrus-the-great/?q=secret#top')).toBe('/fa/kings/cyrus-the-great/');
    expect(sanitizePath('https://example.com/fa/?token=abc')).toBe('/fa/');
    expect(sanitizePath('//cdn.example.com/fa/x?y=1')).toBe('/fa/x');
    expect(sanitizePath('https://example.com')).toBe('/');
    expect(sanitizePath('fa/kings')).toBe('/fa/kings');
  });

  it('truncates overlong paths', () => {
    expect(sanitizePath(`/${'a'.repeat(300)}`)).toHaveLength(200);
  });
});

describe('metric ratings use the standard thresholds', () => {
  it.each([
    ['lcp', 2500, 'good'],
    ['lcp', 2501, 'needs-improvement'],
    ['lcp', 4000, 'needs-improvement'],
    ['lcp', 4001, 'poor'],
    ['cls', 0.1, 'good'],
    ['cls', 0.11, 'needs-improvement'],
    ['cls', 0.26, 'poor'],
    ['inp', 200, 'good'],
    ['inp', 501, 'poor'],
    ['ttfb', 800, 'good'],
    ['fcp', 3001, 'poor'],
  ] as const)('%s %s -> %s', (name, value, expected) => {
    expect(rateMetric(name, value)).toBe(expected);
  });
});

describe('CLS session windows', () => {
  it('is zero without shifts and ignores recent-input shifts', () => {
    expect(clsFromShifts([])).toBe(0);
    expect(clsFromShifts([{ value: 0.4, startTime: 100, hadRecentInput: true }])).toBe(0);
  });

  it('sums shifts inside one window and takes the largest window', () => {
    expect(
      clsFromShifts([
        { value: 0.05, startTime: 0 },
        { value: 0.07, startTime: 500 },
        { value: 0.3, startTime: 5000 },
        { value: 0.02, startTime: 5500 },
      ]),
    ).toBeCloseTo(0.32);
  });

  it('starts a new window after a 1s gap or a 5s window', () => {
    expect(
      clsFromShifts([
        { value: 0.2, startTime: 0 },
        { value: 0.2, startTime: 999 },
        { value: 0.2, startTime: 1999 },
      ]),
    ).toBeCloseTo(0.4);
    expect(
      clsFromShifts([
        { value: 0.2, startTime: 0 },
        { value: 0.2, startTime: 900 },
        { value: 0.2, startTime: 1800 },
        { value: 0.2, startTime: 2700 },
        { value: 0.2, startTime: 3600 },
        { value: 0.2, startTime: 4500 },
        { value: 0.05, startTime: 5000 },
      ]),
    ).toBeCloseTo(1.2);
  });

  it('sorts unsorted entries and drops invalid values', () => {
    expect(
      clsFromShifts([
        { value: 0.1, startTime: 100 },
        { value: Number.NaN, startTime: 50 },
        { value: 0.1, startTime: 0 },
      ]),
    ).toBeCloseTo(0.2);
  });
});

describe('LCP and INP aggregation', () => {
  it('takes the last painted LCP candidate', () => {
    expect(lcpFromEntries([{ startTime: 100 }, { startTime: 900, size: 10 }, { startTime: 1200, size: 0 }])).toBe(900);
    expect(lcpFromEntries([])).toBeUndefined();
  });

  it('takes the worst interaction (longest event per interaction)', () => {
    expect(
      inpFromEvents([
        { duration: 40, interactionId: 1 },
        { duration: 90, interactionId: 1 },
        { duration: 60, interactionId: 2 },
        { duration: 120 },
        { duration: 0, interactionId: 3 },
      ]),
    ).toBe(120);
    expect(inpFromEvents([{ duration: 0 }])).toBeUndefined();
    expect(inpFromEvents([])).toBeUndefined();
  });
});

describe('report builders', () => {
  it('drops invalid metrics and rates the rest', () => {
    const report = buildVitalsReport('/fa/?x=1', { lcp: 2600, cls: Number.NaN, ttfb: -5, inp: undefined });
    expect(report).toEqual({
      type: 'vitals',
      path: '/fa/',
      metrics: { lcp: 2600 },
      ratings: { lcp: 'needs-improvement' },
    });
  });

  it('returns null when no valid metric remains', () => {
    expect(buildVitalsReport('/fa/', {})).toBeNull();
    expect(buildVitalsReport('/fa/', { cls: -1 })).toBeNull();
  });

  it('truncates error payloads and guarantees a message', () => {
    const report = buildErrorReport({ path: '/fa/x?y=1', message: '  boom  ', stack: 's'.repeat(3000), digest: 'd'.repeat(100) });
    expect(report.path).toBe('/fa/x');
    expect(report.message).toBe('boom');
    expect(report.stack).toHaveLength(2000);
    expect(report.digest).toHaveLength(64);
    expect(buildErrorReport({ path: '/', message: '   ' }).message).toBe('Unknown error');
  });
});

describe('sendReport', () => {
  const config = resolveMonitoringConfig({ endpoint: '/api/v1/vitals' });
  const report = buildErrorReport({ path: '/fa/', message: 'boom' });

  it('never sends when disabled', () => {
    const transport = vi.fn(() => true);
    expect(sendReport(report, resolveMonitoringConfig({}), transport)).toBe(false);
    expect(transport).not.toHaveBeenCalled();
  });

  it('sends JSON through the injected transport and swallows transport failures', () => {
    const transport = vi.fn(() => true);
    expect(sendReport(report, config, transport)).toBe(true);
    const [url, body] = transport.mock.calls[0] as unknown as [string, string];
    expect(url).toBe('/api/v1/vitals');
    expect(JSON.parse(body)).toMatchObject({ type: 'error', message: 'boom' });
    expect(sendReport(report, config, () => { throw new Error('down'); })).toBe(false);
  });
});
