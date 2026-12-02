import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { FrontmatterSchema } from '@/lib/content/schema';

interface Case { name: string; expect: 'ok' | 'error'; path?: string; frontmatter: unknown }
const file = path.resolve(__dirname, '../../../content-schema/fixtures/cases.json');
const { cases } = JSON.parse(fs.readFileSync(file, 'utf8')) as { cases: Case[] };

describe('Zod schema agrees with the shared fixtures (and scripts/validate-content.py)', () => {
  for (const c of cases) {
    it(c.name, () => {
      const r = FrontmatterSchema.safeParse(c.frontmatter);
      expect(r.success).toBe(c.expect === 'ok');
      if (!r.success && c.path) expect(r.error.issues.some((i) => String(i.path[0]) === c.path)).toBe(true);
    });
  }
});
