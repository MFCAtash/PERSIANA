import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The error paths of the work loader (`lib/content/load.ts`). `content.load.test.ts`
 * proves the real corpus validates clean; this pins the diagnostics the loader must
 * raise for a broken corpus (and that it never throws for content problems).
 */
const h = vi.hoisted(() => {
  const norm = (p: unknown): string => String(p).replace(/\\/g, '/');
  const files = new Map<string, string>();
  const dirs = new Set<string>();
  return { norm, files, dirs };
});

vi.mock('node:fs', () => ({
  default: {
    existsSync: (p: string) => h.dirs.has(h.norm(p)) || h.files.has(h.norm(p)),
    readFileSync: (p: string) => {
      const v = h.files.get(h.norm(p));
      if (v === undefined) throw new Error(`ENOENT ${String(p)}`);
      return v;
    },
  },
}));

import { loadAll, loadBody, type LoadResult } from '../src/lib/content/load';
import type { ContentIssue } from '../src/lib/content/types';

const CONTENT_DIR = process.env.PERSIANA_CONTENT_DIR ? path.resolve(process.env.PERSIANA_CONTENT_DIR) : path.resolve(process.cwd(), '..', '..', 'content');
/** Virtual-filesystem keys are normalised (forward slashes) to match the mock's lookup. */
const key = (...parts: string[]): string => path.join(CONTENT_DIR, 'heritage', ...parts).replace(/\\/g, '/');

/** Frontmatter is emitted as JSON — a valid YAML document — so a fixture is one line. */
const mdx = (fm: Record<string, unknown>, body = 'بدنه'): string => `---\n${JSON.stringify(fm)}\n---\n${body}\n`;
const draftFm = (over: Record<string, unknown> = {}): Record<string, unknown> => ({
  slug: 'demo',
  locale: 'fa',
  name_fa: 'نمونه',
  name_en: 'Demo',
  category: 'cultural',
  status: 'draft',
  verified: false,
  confidence: 'unverified',
  ...over,
});

beforeEach(() => {
  h.files.clear();
  h.dirs.clear();
});

describe('loadBody', () => {
  it('returns the parsed body when a written .mdx exists', () => {
    h.files.set(key('demo', 'fa.mdx'), mdx(draftFm(), 'متن اصلی'));
    const body = loadBody('demo', 'fa');
    expect(body).toMatchObject({ locale: 'fa', format: 'mdx' });
    expect(body?.source.trim()).toBe('متن اصلی');
    expect(body?.frontmatter.slug).toBe('demo');
  });

  it('prefers the written .mdx over a received draft .md', () => {
    h.files.set(key('demo', 'fa.mdx'), mdx(draftFm(), 'نوشته‌شده'));
    h.files.set(key('demo', 'fa.draft.md'), mdx(draftFm(), 'دریافتی'));
    expect(loadBody('demo', 'fa')?.format).toBe('mdx');
    expect(loadBody('demo', 'fa')?.source.trim()).toBe('نوشته‌شده');
  });

  it('returns null when no candidate file exists', () => {
    expect(loadBody('absent', 'fa')).toBeNull();
  });

  it('reports a slug mismatch but still returns the body', () => {
    h.files.set(key('demo', 'fa.mdx'), mdx(draftFm({ slug: 'other' })));
    const issues: ContentIssue[] = [];
    expect(loadBody('demo', 'fa', issues)?.frontmatter.slug).toBe('other');
    expect(issues.some((i) => i.path === 'slug' && i.level === 'error')).toBe(true);
  });

  it('reports a locale mismatch', () => {
    h.files.set(key('demo', 'fa.mdx'), mdx(draftFm({ locale: 'en' })));
    const issues: ContentIssue[] = [];
    loadBody('demo', 'fa', issues);
    expect(issues.some((i) => i.path === 'locale')).toBe(true);
  });

  it('reports a <Cite> that points at no source', () => {
    h.files.set(key('demo', 'fa.mdx'), mdx(draftFm({ sources: [{ title: 's', tier: 1 }] }), 'متن <Cite n={9} />'));
    const issues: ContentIssue[] = [];
    loadBody('demo', 'fa', issues);
    expect(issues.some((i) => i.path === 'sources' && /Cite/.test(i.message))).toBe(true);
  });

  it('reports invalid frontmatter and returns null', () => {
    h.files.set(key('demo', 'fa.mdx'), '---\nslug: demo\n---\nmissing required fields\n');
    const issues: ContentIssue[] = [];
    expect(loadBody('demo', 'fa', issues)).toBeNull();
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.every((i) => i.level === 'error')).toBe(true);
  });
});

describe('loadAll diagnostics', () => {
  const pilot = (works: unknown[]): string => JSON.stringify({ works });

  it('returns a pilot error and no works when _pilot.yaml is invalid', () => {
    h.files.set(key('_pilot.yaml'), JSON.stringify({ works: [] }));
    const r: LoadResult = loadAll();
    expect(r.works).toEqual([]);
    expect(r.issues.some((i) => i.file.endsWith('_pilot.yaml'))).toBe(true);
  });

  it('reports a work whose meta.yaml is missing', () => {
    h.files.set(key('_pilot.yaml'), pilot([{ order: 1, slug: 'demo', name_fa: 'ن', name_en: 'D' }]));
    const r = loadAll();
    expect(r.works).toEqual([]);
    expect(r.issues.some((i) => i.message === 'meta.yaml missing' && i.file.includes('demo'))).toBe(true);
  });

  it('reports an out-of-range coordinate file', () => {
    h.files.set(key('_pilot.yaml'), pilot([{ order: 1, slug: 'demo', name_fa: 'ن', name_en: 'D' }]));
    h.files.set(key('_geo.yaml'), JSON.stringify({ version: 1, verified: true, works: { demo: [10, 10] } }));
    const r = loadAll();
    expect(r.issues.some((i) => i.file.endsWith('_geo.yaml'))).toBe(true);
  });

  it('reports a media image whose file is missing on disk', () => {
    h.files.set(key('_pilot.yaml'), pilot([{ order: 1, slug: 'demo', name_fa: 'ن', name_en: 'D' }]));
    h.files.set(key('demo', 'meta.yaml'), JSON.stringify(draftFm()));
    h.files.set(key('demo', 'media.yaml'), JSON.stringify({ work_slug: 'demo', images: [{ file_name: 'gone.jpg', width: 10, height: 10, role: 'gallery', status: 'approved' }] }));
    const r = loadAll();
    expect(r.issues.some((i) => i.message === 'image file missing on disk')).toBe(true);
  });

  it('reports invalid media.yaml and keeps the work', () => {
    h.files.set(key('_pilot.yaml'), pilot([{ order: 1, slug: 'demo', name_fa: 'ن', name_en: 'D' }]));
    h.files.set(key('demo', 'meta.yaml'), JSON.stringify(draftFm()));
    h.files.set(key('demo', 'media.yaml'), JSON.stringify({ work_slug: 'demo', images: [{ file_name: 'x.jpg' }] }));
    const r = loadAll();
    expect(r.issues.some((i) => i.file.endsWith('media.yaml'))).toBe(true);
    expect(r.works).toHaveLength(1);
    expect(r.works[0]!.media.images).toEqual([]);
  });
});
