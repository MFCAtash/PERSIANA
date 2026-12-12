import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import { cache } from 'react';
import { CONTENT_DIR } from '@/lib/content/paths';
import { splitFrontmatter } from '@/lib/content/parse';
import type { Empire, EmpireMeta, King, KingMeta, RoyalBody } from './types';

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

function readBody(dir: string, preferred?: string): RoyalBody | null {
  const candidates = preferred
    ? [{ name: preferred, format: preferred.endsWith('.mdx') ? ('mdx' as const) : ('md' as const) }]
    : [
        { name: 'fa.md', format: 'md' as const },
        { name: 'fa.mdx', format: 'mdx' as const },
      ];
  for (const c of candidates) {
    const file = path.join(dir, c.name);
    if (!fs.existsSync(file)) continue;
    const source = splitFrontmatter(fs.readFileSync(file, 'utf8')).body.trim();
    return { file, format: c.format, source };
  }
  return null;
}

function folders(dir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('_') && !e.name.startsWith('.'))
    .map((e) => e.name);
}

function loadKings(): King[] {
  const kings = folders(KINGS_DIR).map((slug) => {
    const dir = path.join(KINGS_DIR, slug);
    const meta = readMeta<KingMeta>(path.join(dir, 'meta.yaml'), [
      'slug',
      'order',
      'name_fa',
      'name_en',
      'dynasty_fa',
      'reign_fa',
      'empire',
    ]);
    if (meta.slug !== slug) throw new Error(`[royal] ${rel(dir)}: slug "${meta.slug}" does not match the folder "${slug}"`);
    return { slug, meta, body: readBody(dir, meta.body_file) };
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
    const meta = readMeta<EmpireMeta>(path.join(dir, 'meta.yaml'), [
      'slug',
      'order',
      'name_fa',
      'name_en',
      'type_fa',
      'span_fa',
      'founder_fa',
    ]);
    if (meta.slug !== slug) throw new Error(`[royal] ${rel(dir)}: slug "${meta.slug}" does not match the folder "${slug}"`);
    return { slug, meta, body: readBody(dir, meta.body_file), kings: [] as string[] };
  });
  const bySlug = new Map(empires.map((e) => [e.slug, e]));
  for (const king of kings) {
    const empire = bySlug.get(king.meta.empire);
    if (!empire) throw new Error(`[royal] king "${king.slug}" points at unknown empire "${king.meta.empire}"`);
    empire.kings.push(king.slug);
  }
  return empires.sort((a, b) => a.meta.order - b.meta.order);
}

export const getRoyalArchive = cache((): { kings: King[]; empires: Empire[] } => {
  const kings = loadKings();
  return { kings, empires: loadEmpires(kings) };
});

export const getKings = (): King[] => getRoyalArchive().kings;
export const getEmpires = (): Empire[] => getRoyalArchive().empires;
export const getKingSlugs = (): string[] => getKings().map((k) => k.slug);
export const getEmpireSlugs = (): string[] => getEmpires().map((e) => e.slug);

export function getKing(slug: string): King | undefined {
  return getKings().find((k) => k.slug === slug);
}

export function getEmpire(slug: string): Empire | undefined {
  return getEmpires().find((e) => e.slug === slug);
}

export function kingsOfEmpire(slug: string): King[] {
  const ids = new Set(getEmpire(slug)?.kings ?? []);
  return getKings().filter((k) => ids.has(k.slug));
}

export function empireForKing(king: King): Empire | undefined {
  return getEmpire(king.meta.empire);
}
