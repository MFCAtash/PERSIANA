/**
 * Search quality evaluation: a query → expected-slug corpus scored with MRR, recall@k and top-1 accuracy.
 *
 * It measures the *shipped* ranking against the *shipped* documents (the same buildDocs/search the site
 * uses), so a change to weights, normalization or the index shows up as a number, not an opinion. Pure:
 * no I/O, no network; the corpus lives in fixtures/eval.json and the runner loads the real content.
 */
import { search, type SearchDoc } from './index';

export interface EvalCase {
  query: string;
  /** Acceptable result slugs. The first one found in the top-k sets the rank. */
  expect: string[];
  /** When set, this slug must be rank 1 (a stricter claim than "somewhere in the top-k"). */
  top1?: string;
  note?: string;
}

export interface EvalThresholds {
  /** Minimum mean reciprocal rank (0..1). */
  mrr: number;
  /** Minimum share of queries with an acceptable hit in the top-k (0..1). */
  recall: number;
  /** Minimum share of queries whose rank-1 result is correct (0..1). */
  hit1: number;
}

export interface EvalCaseResult {
  query: string;
  /** 1-based rank of the first acceptable slug, or null when none made the top-k. */
  rank: number | null;
  hit: boolean;
  hit1: boolean;
  /** The actual rank-1 slug (for diagnosing a miss). */
  top: string | null;
  note?: string;
}

export interface EvalReport {
  k: number;
  total: number;
  hits: number;
  hit1: number;
  recall: number;
  mrr: number;
  hit1Rate: number;
  thresholds: EvalThresholds;
  passed: boolean;
  failures: string[];
  cases: EvalCaseResult[];
}

export function evaluate(
  docs: SearchDoc[],
  cases: EvalCase[],
  opts: { k?: number; thresholds?: Partial<EvalThresholds> } = {},
): EvalReport {
  const k = opts.k ?? 5;
  const thresholds: EvalThresholds = { mrr: 0, recall: 0, hit1: 0, ...opts.thresholds };
  const results: EvalCaseResult[] = cases.map((c) => {
    const hits = search(docs, c.query, { limit: k });
    const index = hits.findIndex((h) => c.expect.includes(h.slug));
    const rank = index >= 0 ? index + 1 : null;
    const top = hits[0]?.slug ?? null;
    const hit1 = c.top1 ? top === c.top1 : rank === 1;
    return { query: c.query, rank, hit: rank !== null, hit1, top, ...(c.note ? { note: c.note } : {}) };
  });
  const total = results.length;
  const hits = results.filter((r) => r.hit).length;
  const hit1 = results.filter((r) => r.hit1).length;
  const mrr = total ? results.reduce((sum, r) => sum + (r.rank ? 1 / r.rank : 0), 0) / total : 0;
  const recall = total ? hits / total : 0;
  const hit1Rate = total ? hit1 / total : 0;

  // A case fails when nothing acceptable reaches the top-k, or when a case that pins rank 1 (`top1`)
  // does not get it. Cases without `top1` only guard recall, so a tie-order change does not fail them.
  const failures = results.flatMap((r, i) => {
    const c = cases[i];
    if (!c) return [];
    const miss = !r.hit;
    const topMiss = c.top1 !== undefined && r.top !== c.top1;
    if (!miss && !topMiss) return [];
    const want = c.top1 ? ` (want #1 ${c.top1})` : '';
    return [`"${r.query}" → top=${r.top ?? '∅'} rank=${r.rank ?? '∅'}${want}`];
  });

  const passed =
    recall >= thresholds.recall &&
    mrr >= thresholds.mrr &&
    hit1Rate >= thresholds.hit1 &&
    failures.length === 0;

  return { k, total, hits, hit1, recall, mrr, hit1Rate, thresholds, passed, failures, cases: results };
}

/** One-line-per-case report for the CLI. */
export function formatReport(report: EvalReport): string {
  const pct = (n: number) => `${(n * 100).toFixed(1)}%`;
  const lines = [
    `search eval — k=${report.k} · ${report.total} queries`,
    `  recall@${report.k}: ${pct(report.recall)} (${report.hits}/${report.total})`,
    `  MRR:          ${report.mrr.toFixed(3)}`,
    `  top-1:        ${pct(report.hit1Rate)} (${report.hit1}/${report.total})`,
    `  thresholds:   MRR ≥ ${report.thresholds.mrr} · recall ≥ ${report.thresholds.recall} · top-1 ≥ ${report.thresholds.hit1}`,
  ];
  if (report.failures.length) {
    lines.push('  misses:');
    for (const f of report.failures) lines.push(`    ✘ ${f}`);
  } else {
    lines.push('  all cases within the top-k');
  }
  lines.push(report.passed ? 'PASS' : 'FAIL');
  return lines.join('\n');
}