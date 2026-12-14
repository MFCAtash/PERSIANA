import path from 'node:path';
import { beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * The journal *loader* (`lib/journal.ts`) reads content/journal/<slug>/<locale>.mdx.
 * The model (schema + sorting) is covered by journal.test.ts; here the filesystem
 * behaviour is pinned with a virtual tree: missing folder, per-locale selection,
 * folder filtering, and the two loud failures (bad frontmatter, slug mismatch).
 */
const h = vi.hoisted(() => {
  const norm = (p: unknown): string => String(p).replace(/\\/g, '/');
  return { norm, files: new Map<string, string>(), dirs: new Set<string>() };
});

vi.mock('node:fs', () => ({
  default: {
    existsSync: (p: string) => h.dirs.has(h.norm(p)) || h.files.has(h.norm(p)),
    readdirSync: (p: string) => {
      const prefix = `${h.norm(p)}/`;
      const entries: { name: string; isDirectory: () => boolean }[] = [];
      for (const d of h.dirs) if (d.startsWith(prefix) && !d.slice(prefix.length).includes('/')) entries.push({ name: d.slice(prefix.length), isDirectory: () => true });
      for (const f of h.files.keys()) if (f.startsWith(prefix) && !f.slice(prefix.length).includes('/')) entries.push({ name: f.slice(prefix.length), isDirectory: () => false });
      return entries;
    },
    readFileSync: (p: string) => {
      const v = h.files.get(h.norm(p));
      if (v === undefined) throw new Error(`ENOENT ${String(p)}`);
      return v;
    },
  },
}));

import { getArticle, listArticles, loadArticles } from '../src/lib/journal';

const CONTENT_DIR = process.env.PERSIANA_CONTENT_DIR ? path.resolve(process.env.PERSIANA_CONTENT_DIR) : path.resolve(process.cwd(), '..', '..', 'content');
/** Keys are stored normalised (forward slashes) to match the mock's lookup. */
const J = path.join(CONTENT_DIR, 'journal').replace(/\\/g, '/');
const at = (...parts: string[]): string => path.join(J, ...parts).replace(/\\/g, '/');

/** A journal file body: frontmatter is JSON (valid YAML) so the fixture stays one line. */
const doc = (fm: Record<string, unknown>, body = 'متن مقاله'): string => `---\n${JSON.stringify(fm)}\n---\n${body}\n`;

const fm = (slug: string, over: Record<string, unknown> = {}): Record<string, unknown> => ({
  slug,
  locale: 'fa',
  title: 'عنوان',
  status: 'published',
  verified: true,
  sources: [{ title: 'منبع', tier: 1 }],
  ...over,
});

beforeEach(() => {
  h.files.clear();
  h.dirs.clear();
});

describe('journal loader', () => {
  it('returns no articles when the journal folder is absent', () => {
    expect(loadArticles('fa')).toEqual([]);
    expect(listArticles('fa')).toEqual([]);
  });

  it('reads each article folder for the requested locale and strips the frontmatter', () => {
    h.dirs.add(J);
    h.dirs.add(at('alpha'));
    h.files.set(at('alpha', 'fa.mdx'), doc(fm('alpha')));
    h.dirs.add(at('beta'));
    h.files.set(at('beta', 'fa.mdx'), doc(fm('beta'), 'بدنه ب'));

    const arts = loadArticles('fa');
    expect(arts.map((a) => a.fm.slug)).toEqual(['alpha', 'beta']);
    expect(arts[0]!.source.trim()).toBe('متن مقاله');
    expect(arts[1]!.source.trim()).toBe('بدنه ب');
    expect(arts[0]!.file).toContain('alpha');
  });

  it('skips underscore folders, plain files and records without the locale file', () => {
    h.dirs.add(J);
    h.dirs.add(at('_wip'));
    h.dirs.add(at('only-en'));
    h.files.set(at('only-en', 'en.mdx'), doc(fm('only-en', { locale: 'en' })));
    h.dirs.add(at('ready'));
    h.files.set(at('ready', 'fa.mdx'), doc(fm('ready')));
    h.files.set(at('notes.txt'), 'not an article');

    expect(loadArticles('fa').map((a) => a.fm.slug)).toEqual(['ready']);
    expect(loadArticles('en').map((a) => a.fm.slug)).toEqual(['only-en']);
  });

  it('throws with the file name when the frontmatter is invalid', () => {
    h.dirs.add(J);
    h.dirs.add(at('broken'));
    h.files.set(at('broken', 'fa.mdx'), '---\nslug: broken\n---\nno locale/title\n');
    expect(() => loadArticles('fa')).toThrow(/Journal frontmatter invalid/);
    expect(() => loadArticles('fa')).toThrow(/broken/);
  });

  it('throws when the frontmatter slug does not match its folder', () => {
    h.dirs.add(J);
    h.dirs.add(at('folder'));
    h.files.set(at('folder', 'fa.mdx'), doc(fm('other')));
    expect(() => loadArticles('fa')).toThrow(/!= folder/);
  });

  it('lists only published, verified, sourced articles, newest first, and can fetch one', () => {
    h.dirs.add(J);
    h.dirs.add(at('newest'));
    h.files.set(at('newest', 'fa.mdx'), doc(fm('newest', { published_at: '2024-06-01' })));
    h.dirs.add(at('older'));
    h.files.set(at('older', 'fa.mdx'), doc(fm('older', { published_at: '2023-01-01' })));
    h.dirs.add(at('review'));
    h.files.set(at('review', 'fa.mdx'), doc(fm('review', { status: 'reviewed' })));
    h.dirs.add(at('unsourced'));
    h.files.set(at('unsourced', 'fa.mdx'), doc(fm('unsourced', { sources: [] })));

    const list = listArticles('fa');
    expect(list.map((a) => a.fm.slug)).toEqual(['newest', 'older']);
    expect(getArticle('fa', 'older')?.fm.title).toBe('عنوان');
    expect(getArticle('fa', 'review')).toBeUndefined();
    expect(getArticle('fa', 'missing')).toBeUndefined();
  });
});
