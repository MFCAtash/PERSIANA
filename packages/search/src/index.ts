/**
 * Static, dependency-free Persian-aware search (ADR-0001 fallback; same normalizeFa at BUILD and at QUERY time).
 *  buildDocs(raw)  -> docs with pre-normalized fields (written to public/data/search.<locale>.json at build)
 *  search(docs, q) -> ranked hits
 * Ranking: exact name > name prefix > word prefix in name > substring in name > other fields; typo tolerance by
 * trigram overlap (Dice coefficient) only when nothing matched exactly.
 */
import { normalizeFa } from '@persiana/shared-utils';

export type FieldName = 'title' | 'aliases' | 'province' | 'period' | 'summary';
export type DocKind = 'heritage' | 'architecture' | 'article' | 'king' | 'empire';
export interface RawDoc {
  slug: string;
  kind: DocKind;
  title: string;
  aliases?: string[];
  province?: string;
  period?: string;
  summary?: string;
  category?: string;
}
export interface SearchDoc {
  slug: string;
  kind: RawDoc['kind'];
  title: string;
  category?: string;
  snippet?: string;
  /** normalized fields */
  n: Record<FieldName, string>;
}
export interface Hit { slug: string; kind: DocKind; title: string; snippet?: string; category?: string; score: number }

const WEIGHT: Record<FieldName, number> = { title: 10, aliases: 8, province: 3, period: 3, summary: 1 };

export function buildDocs(raw: RawDoc[]): SearchDoc[] {
  return raw.map((r) => ({
    slug: r.slug, kind: r.kind, title: r.title, category: r.category,
    snippet: r.summary ? r.summary.slice(0, 160) : undefined,
    n: {
      title: normalizeFa(r.title),
      aliases: normalizeFa((r.aliases ?? []).join(' | ')),
      province: normalizeFa(r.province ?? ''),
      period: normalizeFa(r.period ?? ''),
      summary: normalizeFa(r.summary ?? ''),
    },
  }));
}

function trigrams(s: string): Set<string> {
  const p = `  ${s} `;
  const out = new Set<string>();
  for (let i = 0; i < p.length - 2; i++) out.add(p.slice(i, i + 3));
  return out;
}
export function dice(a: string, b: string): number {
  if (!a || !b) return 0;
  const A = trigrams(a), B = trigrams(b);
  let inter = 0;
  for (const t of A) if (B.has(t)) inter++;
  return (2 * inter) / (A.size + B.size);
}

function fieldScore(field: string, q: string): number {
  if (!field) return 0;
  if (field === q) return 5;
  if (field.startsWith(q)) return 4;
  if (field.split(/[\s|]+/).some((w) => w.startsWith(q))) return 3;
  // Mid-word matches are useful for real words but pure noise for 1–2 letter queries
  // ("جم" must not match "مجموعه"); keep them only from three characters up.
  if (q.length >= 3 && field.includes(q)) return 2;
  return 0;
}

export interface SearchOptions { limit?: number; category?: string; fuzzy?: boolean; minFuzzy?: number }

export function search(docs: SearchDoc[], query: string, opts: SearchOptions = {}): Hit[] {
  const q = normalizeFa(query);
  if (!q) return [];
  const { limit = 10, category, fuzzy = true, minFuzzy = 0.45 } = opts;
  const terms = q.split(' ').filter(Boolean);
  const pool = category ? docs.filter((d) => d.category === category) : docs;
  const hits: Hit[] = [];
  for (const d of pool) {
    // every term must match somewhere (AND), score = sum of best weighted field score per term
    let total = 0;
    let all = true;
    for (const t of terms) {
      let best = 0;
      for (const f of Object.keys(WEIGHT) as FieldName[]) best = Math.max(best, fieldScore(d.n[f], t) * WEIGHT[f]);
      if (best === 0) { all = false; break; }
      total += best;
    }
    if (all) hits.push({ slug: d.slug, kind: d.kind, title: d.title, snippet: d.snippet, category: d.category, score: total });
  }
  if (hits.length === 0 && fuzzy && q.length >= 3) {
    for (const d of pool) {
      // Compare against the best individual alias, not the joined field: a long alias list must
      // not lower the typo score of the alias that actually matches.
      const aliases = d.n.aliases ? d.n.aliases.split(' | ') : [];
      const s = Math.max(dice(q, d.n.title), ...aliases.map((a) => dice(q, a)));
      if (s >= minFuzzy) hits.push({ slug: d.slug, kind: d.kind, title: d.title, snippet: d.snippet, category: d.category, score: Math.round(s * 10 * 100) / 100 });
    }
  }
  // Slug tie-break, not title: the API's Python ranking must produce the same order (ranking.py).
  return hits.sort((a, b) => b.score - a.score || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0)).slice(0, limit);
}

// Quality evaluation (MRR / recall / top-1) over a query→slug corpus. Kept in its own module; re-exported
// here so consumers use the single `@persiana/search` entry point.
export * from './evaluate';
