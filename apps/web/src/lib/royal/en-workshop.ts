/**
 * English-body workshop for the royal archive (pure helpers, no filesystem).
 *
 * The Persian royal bodies were written by the owner; the English ones are not. A scaffold
 * turns one Persian body into a pre-titled English starting point so the owner only has to
 * write the prose:
 *
 *   - the title and intro come from the English fields the owner already wrote in `meta.yaml`
 *     (`name_en`, `summary_en`);
 *   - the section headings are the approved translations from `./en-headings`;
 *   - each empty section carries a machine-readable `TODO(en)` marker.
 *
 * A scaffold is written to `en.workshop.md`, which is deliberately **not** one of the filenames
 * the archive loader reads (`en.mdx` / `en.draft.md` / `en.md`), so a scaffold can never render
 * as a page body. `--promote` converts a fully written scaffold into `en.md`.
 */
import { WORKSHOP_MARKER, englishHeading, level2Headings } from './en-headings';

export const SCAFFOLD_FILE = 'en.workshop.md';
export const TODO_MARKER = 'TODO(en)';
export const EN_BODY_FILES = ['en.mdx', 'en.draft.md', 'en.md'] as const;

export interface WorkshopInput {
  kind: 'kings' | 'empires';
  slug: string;
  name_en: string;
  summary_en?: string;
  /** the Persian body with frontmatter already stripped */
  faBody: string;
}

export interface Scaffold {
  /** Persian headings, in document order */
  faHeadings: string[];
  /** Persian headings with no entry in the glossary (must stay empty) */
  missing: string[];
  content: string;
}

const banner = (input: WorkshopInput): string =>
  [
    `<!-- ${WORKSHOP_MARKER}:v1  scaffold, not a page body.`,
    '     Write the English text under each heading, delete that section’s TODO line, then run:',
    `       npm run royal:en -- --promote ${input.slug}`,
    '     Heading wording is the approved glossary in src/lib/royal/en-headings.ts.',
    `     The Persian original is content/${input.kind}/${input.slug}/fa.md. -->`,
  ].join('\n');

/** Builds the scaffold text for one record. */
export function scaffoldFor(input: WorkshopInput): Scaffold {
  const faHeadings = level2Headings(input.faBody);
  const missing = faHeadings.filter((h) => englishHeading(h) === undefined);
  const parts: string[] = [banner(input), '', '---', `title: ${input.name_en}`, '---', ''];
  if (input.summary_en?.trim()) parts.push(input.summary_en.trim(), '');
  for (const fa of faHeadings) {
    parts.push(`## ${englishHeading(fa) ?? fa}`, '', `<!-- ${TODO_MARKER}: add the English text for this section, then delete this line. -->`, '');
  }
  return { faHeadings, missing, content: `${parts.join('\n').replace(/\n+$/, '')}\n` };
}

/** The `##` headings a scaffold (or any body) contains, in document order. */
export const headingsOf = (markdown: string): string[] => level2Headings(markdown);

/** Removes a leading YAML frontmatter block (`--- … ---`), BOM/CRLF tolerant. */
export function stripLeadingFrontmatter(markdown: string): string {
  return markdown.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/^---\n[\s\S]*?\n---\n?/, '').trim();
}

/** Removes the scaffold banner and every TODO line, leaving a publishable body. */
export function stripScaffold(markdown: string): string {
  return markdown
    .replace(/^<!--\s*royal-en-workshop[\s\S]*?-->\s*/m, '')
    .replace(/^.*<!--\s*TODO\(en\)[\s\S]*?-->\s*$/gm, '')
    .replace(/([^\n])\n(## )/g, '$1\n\n$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export interface PromoteCheck {
  ok: boolean;
  /** English headings whose section has no text yet */
  emptySections: string[];
  /** number of TODO lines still present */
  todos: number;
  /** non-Latin (e.g. Persian) letters found in the written text, a likely paste mistake */
  nonLatin: string[];
}

/** Decides whether a scaffold has been filled in enough to become an `en.md`. */
export function checkPromotable(markdown: string): PromoteCheck {
  const todos = (markdown.match(/<!--\s*TODO\(en\)/g) ?? []).length;
  const body = stripScaffold(markdown);
  const sections = body.split(/^##[ \t]+/m).slice(1);
  const emptySections = sections.filter((s) => s.split('\n').slice(1).join('\n').trim().length === 0).map((s) => (s.split('\n')[0] ?? '').trim());
  // Persian/Arabic script block — an English body should not contain it (quoted titles aside).
  const nonLatin = [...new Set(body.match(/[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFF]/g) ?? [])];
  const ok = todos === 0 && sections.length > 0 && emptySections.length === 0 && body.trim().length > 0;
  return { ok, emptySections, todos, nonLatin };
}

/** The `en.md` body a filled scaffold promotes to: frontmatter title + clean body. */
export function promoteBody(markdown: string, name_en: string): string {
  const clean = stripLeadingFrontmatter(stripScaffold(markdown));
  return `---\ntitle: ${name_en}\n---\n\n${clean}\n`;
}
