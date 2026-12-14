import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterAll, describe, expect, it } from 'vitest';
import { loadRoyalArchive, readRoyalBody } from '../src/lib/royal/load-core';

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'persiana-royal-body-'));
afterAll(() => fs.rmSync(tmp, { recursive: true, force: true }));

const write = (dir: string, name: string, source: string): void => {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, name), source);
};

describe('royal bodies are loaded per locale', () => {
  it('reads fa.md as the Persian body and en.md as the English one', () => {
    const dir = path.join(tmp, 'plain');
    write(dir, 'fa.md', '---\ntitle: x\n---\nمتن فارسی');
    write(dir, 'en.md', '# English\n\nBody text');
    const fa = readRoyalBody(dir, 'fa');
    const en = readRoyalBody(dir, 'en');
    expect(fa).toMatchObject({ locale: 'fa', format: 'md' });
    expect(fa?.source).toBe('متن فارسی'); // frontmatter stripped
    expect(en).toMatchObject({ locale: 'en', format: 'md' });
    expect(en?.source).toContain('Body text');
  });

  it('prefers a written .mdx and then a received .draft.md over a plain .md', () => {
    const dir = path.join(tmp, 'priority');
    write(dir, 'en.mdx', 'mdx body');
    write(dir, 'en.draft.md', 'draft body');
    write(dir, 'en.md', 'plain body');
    expect(readRoyalBody(dir, 'en')?.format).toBe('mdx');
    expect(readRoyalBody(dir, 'en')?.source).toBe('mdx body');

    fs.rmSync(path.join(dir, 'en.mdx'));
    expect(readRoyalBody(dir, 'en')?.file.endsWith('en.draft.md')).toBe(true);
  });

  it('returns null for a locale that has not been written yet', () => {
    const dir = path.join(tmp, 'fa-only');
    write(dir, 'fa.md', 'فقط فارسی');
    expect(readRoyalBody(dir, 'fa')).not.toBeNull();
    expect(readRoyalBody(dir, 'en')).toBeNull();
  });

  it('the real archive exposes both locales and fills the Persian body', () => {
    const { kings, empires } = loadRoyalArchive();
    for (const record of [...kings, ...empires]) {
      expect(Object.keys(record.bodies).sort(), record.slug).toEqual(['en', 'fa']);
      expect(record.bodies.fa?.locale, record.slug).toBe('fa');
      expect(record.bodies.fa?.source.length, record.slug).toBeGreaterThan(0);
      if (record.bodies.en) expect(record.bodies.en.locale, record.slug).toBe('en');
    }
  });
});