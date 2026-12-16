#!/usr/bin/env node
// Roll back a static release by redeploying the previous version tag through the same production gate.
//
//   node scripts/rollback.mjs --list                 # show the release tags newest first
//   node scripts/rollback.mjs                        # dry run: print the command for the previous tag
//   node scripts/rollback.mjs --to=v1.2.2            # dry run for an explicit tag
//   node scripts/rollback.mjs --execute              # run `gh workflow run … -f tag=<previous>`
//
// The production workflow runs on a tag push *and* on workflow_dispatch with a `tag` input, checks that
// tag out and re-runs the full release gate (content, licences, audits, CSP, approval). This is safer
// than mutating a live deployment, and works for the static site where the previous export is also kept
// as a Cloudflare Pages deployment. `--execute` needs the GitHub CLI authenticated; the default is a
// dry run. See docs/phase-9/DEVOPS.fa.md.
import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseRollbackArgs, pickPreviousTag, rollbackPlan, sortTags } from './lib/rollback.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const options = parseRollbackArgs(process.argv.slice(2), process.env);
const git = (args) => spawnSync('git', args, { cwd: root, encoding: 'utf8' });

const listed = git(['tag', '--sort=-v:refname']);
if (listed.status !== 0) {
  console.error(`rollback: git tag failed: ${(listed.stderr || '').trim()}`);
  process.exit(2);
}
const tags = listed.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
const versions = sortTags(tags);

if (options.list) {
  if (!versions.length) console.log('rollback: no release tags (vX.Y.Z) exist yet');
  else console.log(versions.join('\n'));
  process.exit(0);
}

const current = options.current || versions[0] || '';
const tag = options.to || pickPreviousTag(tags, current);
if (!tag) {
  console.error(`rollback: no release older than ${current || '(none)'} — nothing to roll back to`);
  process.exit(2);
}
if (!versions.includes(tag)) {
  console.error(`rollback: ${tag} is not an existing release tag`);
  process.exit(2);
}

const plan = rollbackPlan({ tag, workflow: options.workflow, ref: options.ref, reason: options.reason });
if (!options.execute) {
  console.log(`rollback (dry run): ${current || '(latest)'} -> ${tag}`);
  console.log(`  ${plan.display}`);
  console.log('  pass --execute to run it; the production environment still requires its reviewer approval');
  process.exit(0);
}

console.log(`rollback: redeploying ${tag} via ${options.workflow}`);
const run = spawnSync(plan.cmd, plan.args, { cwd: root, stdio: 'inherit' });
process.exit(run.status ?? 1);