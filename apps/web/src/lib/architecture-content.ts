import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import type { Locale } from '@persiana/shared-utils';
import { CONTENT_DIR } from './content/paths';
import { splitFrontmatter } from './content/parse';
import { ElementFrontmatterSchema, isElementPublishable, type ElementFrontmatter } from './architecture-model';

export interface ElementDoc { fm: ElementFrontmatter; source: string; file: string }

const DIR = path.join(CONTENT_DIR, 'architecture');

/** Reads content/architecture/<key>/<locale>.mdx; missing file = no description yet. Invalid frontmatter throws with the file name. */
export function loadElementDoc(key: string, locale: Locale): ElementDoc | undefined {
  const file = path.join(DIR, key, `${locale}.mdx`);
  if (!fs.existsSync(file)) return undefined;
  const { data, body } = splitFrontmatter(fs.readFileSync(file, 'utf8'));
  const parsed = ElementFrontmatterSchema.safeParse(data);
  if (!parsed.success) throw new Error(`Architecture frontmatter invalid in ${file}: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`);
  if (parsed.data.key !== key) throw new Error(`Architecture key "${parsed.data.key}" != folder "${key}" in ${file}`);
  if (parsed.data.locale !== locale) throw new Error(`Architecture locale "${parsed.data.locale}" != file name "${locale}" in ${file}`);
  return { fm: parsed.data, source: body, file };
}

/** The description to show: only a published + verified + sourced one. */
export const getElementDoc = (key: string, locale: Locale): ElementDoc | undefined => {
  const doc = loadElementDoc(key, locale);
  return doc && isElementPublishable(doc.fm) ? doc : undefined;
};
