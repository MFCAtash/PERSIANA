import fs from 'node:fs';
import path from 'node:path';
import type { Locale } from '@persiana/shared-utils';
import { CONTENT_DIR, HERITAGE_DIR, workDir } from './paths';
import { parseYamlFile, splitFrontmatter } from './parse';
import { FrontmatterSchema, GeoSchema, MediaSchema, PilotSchema, WorkMetaSchema } from './schema';
import { danglingCites } from './cites';
import type { Body, ContentIssue, Work } from './types';

const rel = (f: string): string => path.relative(CONTENT_DIR, f).split(path.sep).join('/');
const read = (f: string): string => fs.readFileSync(f, 'utf8');

function zodIssues(file: string, err: { issues: { path: PropertyKey[]; message: string }[] }): ContentIssue[] {
  return err.issues.map((i) => ({ file: rel(file), path: i.path.map(String).join('.'), message: i.message, level: 'error' as const }));
}

/** Body file candidates in priority order: written MDX first, received draft second. */
function bodyCandidates(slug: string, locale: Locale): { file: string; format: 'mdx' | 'md' }[] {
  const d = workDir(slug);
  return [
    { file: path.join(d, `${locale}.mdx`), format: 'mdx' },
    { file: path.join(d, `${locale}.draft.md`), format: 'md' },
  ];
}

export function loadBody(slug: string, locale: Locale, issues: ContentIssue[] = []): Body | null {
  for (const { file, format } of bodyCandidates(slug, locale)) {
    if (!fs.existsSync(file)) continue;
    const { data, body } = splitFrontmatter(read(file));
    const parsed = FrontmatterSchema.safeParse(data);
    if (!parsed.success) {
      issues.push(...zodIssues(file, parsed.error));
      return null;
    }
    if (parsed.data.slug !== slug) {
      issues.push({ file: rel(file), path: 'slug', message: `frontmatter slug "${parsed.data.slug}" ≠ folder "${slug}"`, level: 'error' });
    }
    if (parsed.data.locale !== locale) {
      issues.push({ file: rel(file), path: 'locale', message: `frontmatter locale "${parsed.data.locale}" ≠ file locale "${locale}"`, level: 'error' });
    }
    const dangling = danglingCites(body, parsed.data.sources?.length ?? 0);
    if (dangling.length > 0) {
      issues.push({ file: rel(file), path: 'sources', message: `<Cite n={${dangling.join('}, n={')}}> has no matching entry in frontmatter sources (${parsed.data.sources?.length ?? 0} listed)`, level: 'error' });
    }
    return { locale, file, format, frontmatter: parsed.data, source: body };
  }
  return null;
}

export interface LoadResult {
  works: Work[];
  issues: ContentIssue[];
}

/** Loads and validates every pilot work. Never throws for content problems: they come back as issues. */
export function loadAll(): LoadResult {
  const issues: ContentIssue[] = [];
  const pilotFile = path.join(HERITAGE_DIR, '_pilot.yaml');
  const pilot = PilotSchema.safeParse(parseYamlFile(read(pilotFile)));
  if (!pilot.success) return { works: [], issues: zodIssues(pilotFile, pilot.error) };

  let geo: { works: Record<string, [number, number]>; verified: boolean } = { works: {}, verified: false };
  const geoFile = path.join(HERITAGE_DIR, '_geo.yaml');
  if (fs.existsSync(geoFile)) {
    const g = GeoSchema.safeParse(parseYamlFile(read(geoFile)));
    if (g.success) geo = g.data;
    else issues.push(...zodIssues(geoFile, g.error));
  }

  const works: Work[] = [];
  for (const entry of [...pilot.data.works].sort((a, b) => a.order - b.order)) {
    const slug = entry.slug;
    const metaFile = path.join(workDir(slug), 'meta.yaml');
    const mediaFile = path.join(workDir(slug), 'media.yaml');
    if (!fs.existsSync(metaFile)) {
      issues.push({ file: rel(metaFile), path: '', message: 'meta.yaml missing', level: 'error' });
      continue;
    }
    const meta = WorkMetaSchema.safeParse(parseYamlFile(read(metaFile)));
    if (!meta.success) { issues.push(...zodIssues(metaFile, meta.error)); continue; }
    if (meta.data.slug !== slug) issues.push({ file: rel(metaFile), path: 'slug', message: `meta slug "${meta.data.slug}" ≠ folder "${slug}"`, level: 'error' });

    let media = { work_slug: slug, images: [] as Work['media']['images'] } as Work['media'];
    if (fs.existsSync(mediaFile)) {
      const m = MediaSchema.safeParse(parseYamlFile(read(mediaFile)));
      if (m.success) media = m.data;
      else issues.push(...zodIssues(mediaFile, m.error));
    }
    for (const im of media.images) {
      if (!fs.existsSync(path.join(workDir(slug), 'images', im.file_name))) {
        issues.push({ file: rel(mediaFile), path: `images.${im.file_name}`, message: 'image file missing on disk', level: 'error' });
      }
    }

    // The pilot list carries the owner-supplied period/civilization text (from the supplied
    // texts); meta.yaml wins when it fills the same fields itself. Nothing is inferred here.
    const pilotEntry = entry as Record<string, unknown>;
    const pilotString = (key: string): string | undefined => {
      const value = pilotEntry[key];
      return typeof value === 'string' && value.trim() ? value : undefined;
    };
    const period = meta.data.period ?? pilotString('period');
    const civilization = meta.data.civilization ?? pilotString('civilization');
    const metaWithPeriod = {
      ...meta.data,
      ...(period ? { period } : {}),
      ...(civilization ? { civilization } : {}),
    };

    works.push({
      slug,
      order: entry.order,
      meta: metaWithPeriod,
      media,
      coordinates: geo.works[slug] ?? null,
      coordinatesVerified: geo.verified,
      bodies: { fa: loadBody(slug, 'fa', issues), en: loadBody(slug, 'en', issues) },
    });
  }
  return { works, issues };
}
