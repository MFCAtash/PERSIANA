#!/usr/bin/env node
// Validates the Figma handoff (tokens integrity + plugin consistency) and writes design/figma/HANDOFF.md.
//
//   npm run figma:handoff              # validate, write the checklist, exit 1 on a structural error
//   npm run figma:handoff -- --json    # machine-readable, writes nothing extra
//   npm run figma:handoff -- --no-write
//   npm run figma:handoff -- --soft    # always exit 0 (used inside selftest:tools)
//
// What it can prove: no dangling colour alias, no missing mode value, only 6/8-digit hex, a figma-only
// plugin targeting "none" network access, and the Tokens Studio export carrying the same theme names.
// What it cannot prove: whether the file looks right — that stays a human sign-off in HANDOFF.md.
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { handoffMarkdown, loadInputs, validate } from './lib/figma-handoff.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const flag = (name) => argv.includes(`--${name}`);

const report = validate(loadInputs(root));

if (flag('json')) {
  console.log(JSON.stringify(report, null, 1));
} else {
  console.log(`figma handoff: ${report.stats.collections} collections, ${report.stats.variables} variables, ${report.stats.aliases} aliases, ${report.stats.dualMode} dual-mode`);
  for (const error of report.errors) console.log(`  FAIL ${error}`);
  for (const warning of report.warnings) console.log(`  warn ${warning}`);
  console.log(report.ok ? 'figma handoff: OK' : `figma handoff: ${report.errors.length} structural error(s)`);
}

if (!flag('no-write')) {
  const out = resolve(root, 'design/figma/HANDOFF.md');
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, handoffMarkdown(report), 'utf8');
  if (!flag('json')) console.log('written design/figma/HANDOFF.md');
}

process.exit(report.ok || flag('soft') ? 0 : 1);
