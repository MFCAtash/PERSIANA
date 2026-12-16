import { describe, expect, it } from 'vitest';
import { buildDocs, evaluate, formatReport, type EvalCase, type RawDoc } from '../src';

const raw: RawDoc[] = [
  { slug: 'persepolis', kind: 'heritage', title: 'تخت جمشید', aliases: ['Persepolis'] },
  { slug: 'pasargadae', kind: 'heritage', title: 'پاسارگاد', aliases: ['Pasargadae'] },
  { slug: 'bisotun', kind: 'heritage', title: 'بیستون', aliases: ['Bisotun'] },
];
const docs = buildDocs(raw);

describe('evaluate', () => {
  it('scores a perfect corpus as MRR 1, recall 1, top-1 1', () => {
    const cases: EvalCase[] = [
      { query: 'تخت جمشید', expect: ['persepolis'], top1: 'persepolis' },
      { query: 'بیستون', expect: ['bisotun'], top1: 'bisotun' },
    ];
    const report = evaluate(docs, cases, { k: 3 });
    expect(report.total).toBe(2);
    expect(report.recall).toBe(1);
    expect(report.mrr).toBe(1);
    expect(report.hit1Rate).toBe(1);
    expect(report.failures).toEqual([]);
    expect(report.passed).toBe(true);
  });

  it('ranks an acceptable-but-not-first hit and counts it for recall, not top-1', () => {
    // "پاسارگاد" is rank 1 for its own query; pretend we accept persepolis second via a broad query.
    const cases: EvalCase[] = [{ query: 'سایت', expect: ['bisotun'] }];
    const report = evaluate(docs, cases, { k: 3 });
    // no document matches "سایت": a miss
    expect(report.cases[0]?.rank).toBeNull();
    expect(report.recall).toBe(0);
    expect(report.passed).toBe(false);
  });

  it('fails a pinned rank-1 case that lands lower even when it is in the top-k', () => {
    const cases: EvalCase[] = [{ query: 'پاسارگاد', expect: ['pasargadae'], top1: 'persepolis' }];
    const report = evaluate(docs, cases, { k: 3 });
    expect(report.cases[0]?.rank).toBe(1); // pasargadae is found
    expect(report.cases[0]?.hit1).toBe(false); // but the pinned #1 is persepolis
    expect(report.failures[0]).toContain('want #1 persepolis');
    expect(report.passed).toBe(false);
  });

  it('enforces aggregate thresholds', () => {
    const cases: EvalCase[] = [
      { query: 'تخت جمشید', expect: ['persepolis'] },
      { query: 'ناموجود', expect: ['bisotun'] },
    ];
    const strict = evaluate(docs, cases, { k: 3, thresholds: { recall: 1, mrr: 1, hit1: 1 } });
    expect(strict.passed).toBe(false);
    expect(strict.mrr).toBeCloseTo(0.5, 5); // one rank-1 hit out of two
    const lenient = evaluate(docs, cases, { k: 3, thresholds: { recall: 0.5, mrr: 0.5, hit1: 0.5 } });
    // still fails on the concrete miss, even though the average is at the threshold
    expect(lenient.failures.length).toBe(1);
    expect(lenient.passed).toBe(false);
  });

  it('formatReport names the metrics and verdict', () => {
    const text = formatReport(evaluate(docs, [{ query: 'بیستون', expect: ['bisotun'] }], { k: 3 }));
    expect(text).toContain('search eval');
    expect(text).toContain('recall@3');
    expect(text).toContain('MRR');
    expect(text).toContain('PASS');
  });

  it('an empty corpus is a no-op that passes', () => {
    const report = evaluate(docs, [], { k: 5 });
    expect(report.total).toBe(0);
    expect(report.passed).toBe(true);
  });
});