/**
 * Filesystem half of the royal archive loader. Kept free of `server-only` so the
 * build-time search-index generator (`scripts/build-search-docs.ts`, plain Node)
 * can reuse exactly the same reading rules as the pages.
 */
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { LOCALES, type Locale } from '@persiana/shared-utils';
import { CONTENT_DIR } from '../content/paths';
import { splitFrontmatter } from '../content/parse';
import { royalResponsive } from '../responsive';
import type { Empire, EmpireMeta, King, KingMeta, RoyalBody, RoyalImage } from './types';

const KINGS_DIR = path.join(CONTENT_DIR, 'kings');
const EMPIRES_DIR = path.join(CONTENT_DIR, 'empires');

const rel = (f: string): string => path.relative(CONTENT_DIR, f).split(path.sep).join('/');

function readMeta<T>(file: string, required: string[]): T {
  if (!fs.existsSync(file)) throw new Error(`[royal] missing ${rel(file)}`);
  const raw = YAML.parse(fs.readFileSync(file, 'utf8')) as Record<string, unknown>;
  for (const key of required) {
    if (raw[key] === undefined || raw[key] === null || raw[key] === '') {
      throw new Error(`[royal] ${rel(file)}: "${key}" is required`);
    }
  }
  return raw as T;
}

/** Body file candidates for one locale, in priority order (a written .mdx first, a received .md second). */
function bodyCandidates(dir: string, locale: Locale): { file: string; format: 'md' | 'mdx' }[] {
  return [
    { file: path.join(dir, `${locale}.mdx`), format: 'mdx' },
    { file: path.join(dir, `${locale}.draft.md`), format: 'md' },
    { file: path.join(dir, `${locale}.md`), format: 'md' },
  ];
}

/** Reads the body for one locale, or null when the text has not been written yet. */
export function readRoyalBody(dir: string, locale: Locale): RoyalBody | null {
  for (const c of bodyCandidates(dir, locale)) {
    if (!fs.existsSync(c.file)) continue;
    const source = splitFrontmatter(fs.readFileSync(c.file, 'utf8')).body.trim();
    return { locale, file: c.file, format: c.format, source };
  }
  return null;
}

/** Every language of one record; a locale without a file stays null and its page shows a notice. */
function readBodies(dir: string): Record<Locale, RoyalBody | null> {
  return Object.fromEntries(LOCALES.map((locale) => [locale, readRoyalBody(dir, locale)])) as Record<Locale, RoyalBody | null>;
}

function folders(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('.'))
    .map((e) => e.name);
}

/**
 * Attaches the generated responsive srcsets to a record's cover and gallery
 * images. A missing manifest (before `sync`) just leaves the field undefined, so
 * the loader stays usable in unit tests and on a fresh checkout.
 */
function withResponsive<T extends KingMeta | EmpireMeta>(meta: T): T {
  const cover: RoyalImage | undefined = meta.cover ? { ...meta.cover, responsive: royalResponsive(meta.cover.src) } : meta.cover;
  const gallery: RoyalImage[] | undefined = meta.gallery?.map((g) => ({ ...g, responsive: royalResponsive(g.src) }));
  return { ...meta, cover, gallery };
}

function loadKings(): King[] {
  const kings = folders(KINGS_DIR).map((slug) => {
    const dir = path.join(KINGS_DIR, slug);
    const meta = withResponsive(readMeta<KingMeta>(path.join(dir, 'meta.yaml'), [
      'slug',
      'order',
      'name_fa',
      'name_en',
      'dynasty_fa',
      'reign_fa',
      'empire',
    ]));
    if (meta.slug !== slug) throw new Error(`[royal] ${rel(dir)}: slug "${meta.slug}" does not match the folder "${slug}"`);
    return { slug, meta, bodies: readBodies(dir) };
  });
  const seen = new Set<string>();
  for (const k of kings) {
    if (seen.has(k.slug)) throw new Error(`[royal] duplicate king slug "${k.slug}"`);
    seen.add(k.slug);
  }
  return kings.sort((a, b) => a.meta.order - b.meta.order);
}

function loadEmpires(kings: King[]): Empire[] {
  const empires = folders(EMPIRES_DIR).map((slug) => {
    const dir = path.join(EMPIRES_DIR, slug);
    const meta = withResponsive(readMeta<EmpireMeta>(path.join(dir, 'meta.yaml'), [
      'slug',
      'order',
      'name_fa',
      'name_en',
      'type_fa',
      'span_fa',
      'founder_fa',
    ]));
    if (meta.slug !== slug) throw new Error(`[royal] ${rel(dir)}: slug "${meta.slug}" does not match the folder "${slug}"`);
    return { slug, meta, bodies: readBodies(dir), kings: [] as string[] };
  });
  const bySlug = new Map(empires.map((e) => [e.slug, e]));
  for (const king of kings) {
    const empire = bySlug.get(king.meta.empire);
    if (!empire) throw new Error(`[royal] king "${king.slug}" points at unknown empire "${king.meta.empire}"`);
    empire.kings.push(king.slug);
  }
  return empires.sort((a, b) => a.meta.order - b.meta.order);
}

/** Reads every king and empire from `content/`. Pure filesystem, callers cache it. */
export function loadRoyalArchive(): { kings: King[]; empires: Empire[] } {
  const kings = loadKings();
  return { kings, empires: loadEmpires(kings) };
}
