import { describe, expect, it } from 'vitest';
import { loadRoyalArchive } from '../src/lib/royal/load-core';
import { ROYAL_EN_HEADINGS, WORKSHOP_MARKER, englishHeading, level2Headings } from '../src/lib/royal/en-headings';
import {
  SCAFFOLD_FILE,
  TODO_MARKER,
  checkPromotable,
  headingsOf,
  promoteBody,
  scaffoldFor,
  stripLeadingFrontmatter,
  stripScaffold,
  type WorkshopInput,
} from '../src/lib/royal/en-workshop';

const input: WorkshopInput = {
  kind: 'kings',
  slug: 'cyrus-the-great',
  name_en: 'Cyrus the Great',
  summary_en: 'Founder of the Achaemenid Empire.',
  faBody: '---\ntitle: کوروش بزرگ\n---\n\nپسر کمبوجیه.\n\n## زندگینامه و به قدرت رسیدن\n\nمتن.\n\n## جمع‌بندی\n\nپایان.\n',
};

describe('royal English heading glossary', () => {
  it('covers every level-2 heading used in the Persian royal bodies', () => {
    const { kings, empires } = loadRoyalArchive();
    const used = new Set<string>();
    for (const record of [...kings, ...empires]) {
      for (const h of level2Headings(record.bodies.fa?.source ?? '')) used.add(h);
    }
    expect(used.size).toBeGreaterThan(0);
    for (const h of used) {
      expect(englishHeading(h), `missing English heading for «${h}»`).toBeTruthy();
    }
  });

  it('has no empty or duplicate-looking entries and stays English', () => {
    const values = Object.values(ROYAL_EN_HEADINGS);
    expect(new Set(values).size).toBe(values.length);
    for (const v of values) {
      expect(v.trim().length).toBeGreaterThan(0);
      expect(/[\u0600-\u06FF]/.test(v), v).toBe(false);
    }
  });

  it('extracts level-2 headings only, in document order', () => {
    expect(level2Headings('# Title\n\n### Sub\n\n## One  \ntext\n## Two\n')).toEqual(['One', 'Two']);
  });
});

describe('royal English workshop scaffold', () => {
  it('builds a scaffold that the archive loader cannot read as a body', () => {
    const { content, faHeadings, missing } = scaffoldFor(input);
    expect(faHeadings).toEqual(['زندگینامه و به قدرت رسیدن', 'جمع‌بندی']);
    expect(missing).toEqual([]);
    expect(content).toContain(WORKSHOP_MARKER);
    expect(content).toContain(`content/kings/cyrus-the-great/fa.md`);
    expect(content).toContain('---\ntitle: Cyrus the Great\n---');
    expect(content).toContain('Founder of the Achaemenid Empire.');
    expect(headingsOf(content)).toEqual(['Biography and rise to power', 'Summary']);
    expect(content.match(new RegExp(TODO_MARKER.replace(/[()]/g, '\\$&'), 'g'))).toHaveLength(2);
    expect(SCAFFOLD_FILE).toBe('en.workshop.md');
    // The loader only reads en.mdx / en.draft.md / en.md — never the scaffold name.
    expect(['en.mdx', 'en.draft.md', 'en.md']).not.toContain(SCAFFOLD_FILE);
  });

  it('reports Persian headings that have no glossary entry instead of inventing one silently', () => {
    const { missing, content } = scaffoldFor({ ...input, faBody: '## یک عنوان تازه\n\nمتن\n' });
    expect(missing).toEqual(['یک عنوان تازه']);
    expect(content).toContain('## یک عنوان تازه');
  });

  it('omits the intro when summary_en is empty', () => {
    const { content } = scaffoldFor({ ...input, summary_en: '   ' });
    expect(content).not.toContain('Founder of the Achaemenid Empire.');
    expect(headingsOf(content)).toHaveLength(2);
  });
});

describe('royal English workshop promotion', () => {
  const filled = [
    `<!-- ${WORKSHOP_MARKER}:v1  scaffold, not a page body. -->`,
    '',
    '---',
    'title: Cyrus the Great',
    '---',
    '',
    'Founder of the Achaemenid Empire.',
    '',
    '## Biography and rise to power',
    '',
    'Cyrus came from the house of the kings of Persia.',
    '',
    '## Summary',
    '',
    'He founded an empire.',
    '',
  ].join('\n');

  it('rejects an untouched scaffold', () => {
    const verdict = checkPromotable(scaffoldFor(input).content);
    expect(verdict.ok).toBe(false);
    expect(verdict.todos).toBe(2);
    expect(verdict.emptySections).toEqual(['Biography and rise to power', 'Summary']);
  });

  it('rejects a scaffold whose sections were emptied but TODOs removed', () => {
    const edited = scaffoldFor(input).content.replace(/<!--\s*TODO\(en\)[\s\S]*?-->/g, '');
    const verdict = checkPromotable(edited);
    expect(verdict.ok).toBe(false);
    expect(verdict.emptySections).toHaveLength(2);
  });

  it('rejects a body with no sections at all', () => {
    expect(checkPromotable('Just an introduction.').ok).toBe(false);
  });

  it('accepts a filled scaffold and flags stray non-Latin letters without blocking', () => {
    const verdict = checkPromotable(filled);
    expect(verdict.ok).toBe(true);
    expect(verdict.todos).toBe(0);
    expect(verdict.nonLatin).toEqual([]);
    const withFa = checkPromotable(`${filled}\n\n## Notes\n\nیادداشت فارسی\n`);
    expect(withFa.nonLatin.length).toBeGreaterThan(0);
  });

  it('promotes to a single clean frontmatter block with no markers left', () => {
    const promoted = promoteBody(filled, 'Cyrus the Great');
    expect(promoted.startsWith('---\ntitle: Cyrus the Great\n---\n')).toBe(true);
    expect((promoted.match(/^---$/gm) ?? []).length).toBe(2);
    expect(promoted).not.toContain(WORKSHOP_MARKER);
    expect(promoted).not.toContain(TODO_MARKER);
    expect(promoted).toContain('Cyrus came from the house of the kings of Persia.');
    expect(headingsOf(promoted)).toEqual(['Biography and rise to power', 'Summary']);
  });

  it('strips banner, TODO lines and leading frontmatter independently', () => {
    expect(stripLeadingFrontmatter('---\ntitle: X\n---\n\nBody\n')).toBe('Body');
    expect(stripLeadingFrontmatter('No frontmatter')).toBe('No frontmatter');
    expect(stripScaffold(filled)).not.toContain(WORKSHOP_MARKER);
    expect(stripScaffold(scaffoldFor(input).content)).not.toContain(TODO_MARKER);
  });
});
