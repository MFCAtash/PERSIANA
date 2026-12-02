import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import type { Locale } from '@persiana/shared-utils';
import { CONTENT_DIR } from './content/paths';
import { splitFrontmatter } from './content/parse';
import { isListable, JournalFrontmatterSchema, sortArticles, type JournalFrontmatter } from './journal-model';

export interface Article { fm: JournalFrontmatter; source: string; file: string }

const DIR = path.join(CONTENT_DIR, 'journal');

/** Reads content/journal/<slug>/<locale>.mdx. Missing folder = no articles (the index shows "coming soon"). Invalid frontmatter throws with the file name. */
export function loadArticles(locale: Locale): Article[] {
  if (!fs.existsSync(DIR)) return [];
  const out: Article[] = [];
  for (const slug of fs.readdirSync(DIR, { withFileTypes: true }).filter((d) => d.isDirectory() && !d.name.startsWith('_')).map((d) => d.name)) {
    const file = path.join(DIR, slug, `${locale}.mdx`);
    if (!fs.existsSync(file)) continue;
    const { data, body } = splitFrontmatter(fs.readFileSync(file, 'utf8'));
    const parsed = JournalFrontmatterSchema.safeParse(data);
    if (!parsed.success) throw new Error(`Journal frontmatter invalid in ${file}: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
    if (parsed.data.slug !== slug) throw new Error(`Journal slug "${parsed.data.slug}" != folder "${slug}" in ${file}`);
    out.push({ fm: parsed.data, source: body, file });
  }
  return out;
}

export const listArticles = (locale: Locale): Article[] => {
  const items = loadArticles(locale).filter((a) => isListable(a.fm));
  return sortArticles(items.map((a) => ({ ...a, slug: a.fm.slug, published_at: a.fm.published_at }))).map(({ fm, source, file }) => ({ fm, source, file }));
};
export const getArticle = (locale: Locale, slug: string): Article | undefined => listArticles(locale).find((a) => a.fm.slug === slug);
