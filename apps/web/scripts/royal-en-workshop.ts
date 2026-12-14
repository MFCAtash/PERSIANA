/**
 * English-body workshop for the royal archive (kings + governments).
 *
 * The Persian bodies are written; the English ones are not. This command turns every Persian
 * body into a pre-titled English scaffold (`en.workshop.md`) so the owner only writes prose.
 * It invents nothing: the title and intro come from the owner's `name_en`/`summary_en`, the
 * headings from the approved glossary (`src/lib/royal/en-headings.ts`).
 *
 *   npm run royal:en                 # create the scaffolds that are still missing
 *   npm run royal:en -- --force      # rewrite every scaffold (discards edits!)
 *   npm run royal:en -- --report     # translation-coverage table
 *   npm run royal:en -- --check      # gate: glossary coverage + no fake body (test + CI)
 *   npm run royal:en -- --promote <slug>   # promote a filled scaffold into en.md
 */
import fs from 'node:fs';
import path from 'node:path';
import { CONTENT_DIR } from '../src/lib/content/paths';
import { loadRoyalArchive } from '../src/lib/royal/load-core';
import { WORKSHOP_MARKER } from '../src/lib/royal/en-headings';
import {
  EN_BODY_FILES,
  SCAFFOLD_FILE,
  TODO_MARKER,
  checkPromotable,
  headingsOf,
  promoteBody,
  scaffoldFor,
  stripScaffold,
  type WorkshopInput,
} from '../src/lib/royal/en-workshop';

interface RecordRef extends WorkshopInput {
  dir: string;
}

const read = (file: string): string => fs.readFileSync(file, 'utf8');
const exists = (file: string): boolean => fs.existsSync(file);

function records(): RecordRef[] {
  const { kings, empires } = loadRoyalArchive();
  const fromKings: RecordRef[] = kings.map((k) => ({
    kind: 'kings',
    slug: k.slug,
    dir: path.join(CONTENT_DIR, 'kings', k.slug),
    name_en: k.meta.name_en,
    summary_en: k.meta.summary_en,
    faBody: k.bodies.fa?.source ?? '',
  }));
  const fromEmpires: RecordRef[] = empires.map((e) => ({
    kind: 'empires',
    slug: e.slug,
    dir: path.join(CONTENT_DIR, 'empires', e.slug),
    name_en: e.meta.name_en,
    summary_en: e.meta.summary_en,
    faBody: e.bodies.fa?.source ?? '',
  }));
  return [...fromKings, ...fromEmpires];
}

const scaffoldPath = (r: RecordRef): string => path.join(r.dir, SCAFFOLD_FILE);
const bodyPath = (r: RecordRef): string | null => EN_BODY_FILES.map((f) => path.join(r.dir, f)).find(exists) ?? null;

function writeScaffolds(force: boolean): void {
  let created = 0;
  let kept = 0;
  let skipped = 0;
  let missingHeadings = 0;
  for (const r of records()) {
    if (bodyPath(r)) {
      skipped += 1;
      continue;
    }
    const { missing, content } = scaffoldFor(r);
    missingHeadings += missing.length;
    for (const h of missing) console.error(`  ✘ ${r.kind}/${r.slug}: no English heading for «${h}»`);
    const file = scaffoldPath(r);
    if (exists(file) && !force) {
      kept += 1;
      continue;
    }
    fs.writeFileSync(file, content, 'utf8');
    created += 1;
  }
  console.log(
    `royal:en — ${created} scaffold(s) written, ${kept} kept, ${skipped} skipped (English body exists)${force ? ' (--force)' : ''}, ${missingHeadings} unmapped heading(s)`,
  );
  if (missingHeadings > 0) process.exit(1);
}

function report(): void {
  const rows = records().map((r) => {
    const body = bodyPath(r);
    const scaffold = exists(scaffoldPath(r));
    const state = body ? 'body ✓' : scaffold ? 'scaffold' : 'none ✘';
    return `${r.kind}/${r.slug.padEnd(24)} ${String(headingsOf(r.faBody).length).padStart(2)} headings   ${state}`;
  });
  const bodies = rows.filter((r) => r.includes('body ✓')).length;
  console.log(rows.join('\n'));
  console.log(`\nroyal:en — ${bodies}/${rows.length} records have an English body; ${rows.filter((r) => r.includes('scaffold')).length} have a scaffold to fill.`);
}

function check(): void {
  const problems: string[] = [];
  const recs = records();
  for (const r of recs) {
    const scaffold = scaffoldFor(r);
    for (const h of scaffold.missing) problems.push(`${r.kind}/${r.slug}: heading has no English entry — «${h}»`);
    const file = scaffoldPath(r);
    const body = bodyPath(r);
    if (body && exists(file)) {
      problems.push(`${r.kind}/${r.slug}: ${SCAFFOLD_FILE} sits next to a real English body — promote finished scaffolds and remove the leftover`);
    } else if (exists(file)) {
      // Compare the English headings only; prose edits belong in the scaffold, not the glossary.
      const onDisk = headingsOf(read(file));
      const expectedHeadings = headingsOf(scaffold.content);
      if (onDisk.join('␟') !== expectedHeadings.join('␟')) {
        problems.push(`${r.kind}/${r.slug}: ${SCAFFOLD_FILE} headings drifted — run \`npm run royal:en -- --force\``);
      }
    } else if (!body) {
      problems.push(`${r.kind}/${r.slug}: neither an English body nor a scaffold — run \`npm run royal:en\``);
    }
    if (body) {
      const text = read(body);
      if (text.includes(WORKSHOP_MARKER)) {
        problems.push(`${r.kind}/${r.slug}: ${path.basename(body)} still contains the workshop marker — it is not real English text`);
      }
      if (text.includes(TODO_MARKER)) {
        problems.push(`${r.kind}/${r.slug}: ${path.basename(body)} still contains a TODO marker`);
      }
    }
  }
  for (const p of problems) console.error(`  ✘ ${p}`);
  console.log(`royal:en --check — ${recs.length} records, ${problems.length} problem(s)`);
  if (problems.length > 0) process.exit(1);
}

function promote(slug: string): void {
  const matches = records().filter((r) => r.slug === slug);
  if (matches.length === 0) {
    console.error(`royal:en --promote: no king or government named "${slug}"`);
    process.exit(1);
  }
  if (matches.length > 1) {
    console.error(`royal:en --promote: "${slug}" matches ${matches.length} records`);
    process.exit(1);
  }
  const r = matches[0] as RecordRef;
  const file = scaffoldPath(r);
  if (!exists(file)) {
    console.error(`royal:en --promote: ${r.kind}/${slug} has no ${SCAFFOLD_FILE}`);
    process.exit(1);
  }
  const source = read(file);
  const verdict = checkPromotable(source);
  if (!verdict.ok) {
    if (verdict.todos > 0) console.error(`  ✘ ${verdict.todos} section(s) still hold a ${TODO_MARKER} marker`);
    if (verdict.emptySections.length > 0) console.error(`  ✘ empty section(s): ${verdict.emptySections.join(' | ')}`);
    console.error('royal:en --promote: the scaffold is not finished yet');
    process.exit(1);
  }
  if (verdict.nonLatin.length > 0) {
    console.warn(`  ! ${verdict.nonLatin.length} non-Latin letter(s) in the English body (${verdict.nonLatin.slice(0, 8).join(' ')}) — check that this is not pasted Persian`);
  }
  const target = path.join(r.dir, 'en.md');
  fs.writeFileSync(target, promoteBody(source, r.name_en), 'utf8');
  fs.rmSync(file);
  console.log(`royal:en --promote: wrote ${path.relative(process.cwd(), target)} (${stripScaffold(source).split('\n').length} lines) and removed the scaffold`);
}

const args = process.argv.slice(2);
if (args.includes('--check')) check();
else if (args.includes('--report')) report();
else if (args.includes('--promote')) {
  const slug = args[args.indexOf('--promote') + 1];
  if (!slug || slug.startsWith('--')) {
    console.error('usage: npm run royal:en -- --promote <slug>');
    process.exit(1);
  }
  promote(slug);
} else writeScaffolds(args.includes('--force'));
