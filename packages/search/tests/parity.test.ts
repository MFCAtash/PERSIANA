import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildDocs, search, type SearchOptions } from '../src';

interface Case {
  name: string;
  query: string;
  options?: SearchOptions;
  expected: Array<{ slug: string; score: number }>;
}
interface Fixture {
  docs: Parameters<typeof buildDocs>[0];
  cases: Case[];
}

const fixture = JSON.parse(
  readFileSync(new URL('../fixtures/ranking-parity.json', import.meta.url), 'utf8'),
) as Fixture;
const docs = buildDocs(fixture.docs);

describe('ranking parity with the API (apps/api/persiana_api/ranking.py)', () => {
  for (const c of fixture.cases) {
    it(c.name, () => {
      const got = search(docs, c.query, c.options ?? {}).map((h) => ({ slug: h.slug, score: h.score }));
      expect(got).toEqual(c.expected);
    });
  }
});
