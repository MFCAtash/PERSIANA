/**
 * Search quality gate: loads the real content, builds the shipped documents, and scores the
 * query→slug corpus (packages/search/fixtures/eval.json) with MRR, recall@k and top-1.
 *
 *   npm run search:eval
 *
 * Exit 1 when any locale falls below the corpus thresholds or misses a pinned rank-1 case.
 */
import fs from 'node:fs';
import path from 'node:path';
import { buildDocs, evaluate, formatReport, type EvalCase } from '@persiana/search';
import { LOCALES, type Locale } from '@persiana/shared-utils';
import { loadAll } from '../src/lib/content/load';
import { loadRoyalArchive } from '../src/lib/royal/load-core';
import { buildRawDocs } from '../src/lib/search/raw-docs';

interface Corpus {
  version: number;
  k: number;
  thresholds: { mrr: number; recall: number; hit1: number };
  cases: (EvalCase & { locale: Locale })[];
}

const corpusPath = path.resolve(import.meta.dirname, '..', '..', '..', 'packages', 'search', 'fixtures', 'eval.json');
const corpus = JSON.parse(fs.readFileSync(corpusPath, 'utf8')) as Corpus;

const { works } = loadAll();
const { kings, empires } = loadRoyalArchive();

let ok = true;
for (const locale of LOCALES) {
  const cases = corpus.cases.filter((c) => c.locale === locale);
  const docs = buildDocs(buildRawDocs(locale, works, kings, empires));
  const report = evaluate(docs, cases, { k: corpus.k, thresholds: corpus.thresholds });
  console.log(`\n[${locale}] ${docs.length} docs`);
  console.log(formatReport(report));
  if (!report.passed) ok = false;
}

process.exit(ok ? 0 : 1);