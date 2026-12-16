import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDocs, evaluate, formatReport, type EvalCase } from '@persiana/search';
import type { Locale } from '@persiana/shared-utils';
import { loadAll } from '../src/lib/content/load';
import { loadRoyalArchive } from '../src/lib/royal/load-core';
import { buildRawDocs } from '../src/lib/search/raw-docs';

interface Corpus {
  version: number;
  k: number;
  thresholds: { mrr: number; recall: number; hit1: number };
  cases: (EvalCase & { locale: Locale })[];
}

const corpus = JSON.parse(
  fs.readFileSync(new URL('../../../packages/search/fixtures/eval.json', import.meta.url), 'utf8'),
) as Corpus;

const { works } = loadAll();
const { kings, empires } = loadRoyalArchive();

describe('search quality corpus (query → expected slug)', () => {
  it('has a balanced, non-trivial corpus with typo and synonym cases', () => {
    expect(corpus.version).toBe(1);
    expect(corpus.k).toBeGreaterThanOrEqual(3);
    const fa = corpus.cases.filter((c) => c.locale === 'fa');
    const en = corpus.cases.filter((c) => c.locale === 'en');
    expect(fa.length).toBeGreaterThanOrEqual(15);
    expect(en.length).toBeGreaterThanOrEqual(8);
    // every expected slug must exist in the built documents (a typo in the corpus would be a silent no-op)
    for (const locale of ['fa', 'en'] as const) {
      const slugs = new Set(buildRawDocs(locale, works, kings, empires).map((d) => d.slug));
      for (const c of corpus.cases.filter((x) => x.locale === locale)) {
        for (const slug of c.expect) expect(slugs.has(slug), `${locale}:${c.query}→${slug}`).toBe(true);
      }
    }
  });

  for (const locale of ['fa', 'en'] as const) {
    it(`${locale}: meets the MRR / recall / top-1 thresholds`, () => {
      const docs = buildDocs(buildRawDocs(locale, works, kings, empires));
      const cases = corpus.cases.filter((c) => c.locale === locale);
      const report = evaluate(docs, cases, { k: corpus.k, thresholds: corpus.thresholds });
      expect(report.failures, formatReport(report)).toEqual([]);
      expect(report.passed, formatReport(report)).toBe(true);
      expect(report.recall).toBeGreaterThanOrEqual(corpus.thresholds.recall);
      expect(report.mrr).toBeGreaterThanOrEqual(corpus.thresholds.mrr);
      expect(report.hit1Rate).toBeGreaterThanOrEqual(corpus.thresholds.hit1);
    });
  }

  it('tolerates spacing and typos in Persian', () => {
    const docs = buildDocs(buildRawDocs('fa', works, kings, empires));
    for (const query of ['تختجمشید', 'بستون']) {
      expect(evaluate(docs, [{ query, expect: [query === 'بستون' ? 'bisotun' : 'persepolis'], top1: query === 'بستون' ? 'bisotun' : 'persepolis' }]).passed, query).toBe(true);
    }
  });
});