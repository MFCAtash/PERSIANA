// node scripts/test-rollback.mjs — unit tests for scripts/lib/rollback.mjs (no dependencies)
import assert from 'node:assert/strict';
import { compareVersions, parseRollbackArgs, parseVersion, pickPreviousTag, rollbackPlan, sortTags } from './lib/rollback.mjs';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};

t('parseVersion accepts v1.2.3, 1.2.3 and pre-releases, rejects other tags', () => {
  assert.deepEqual(parseVersion('v1.2.3'), { major: 1, minor: 2, patch: 3 });
  assert.deepEqual(parseVersion('1.2.3'), { major: 1, minor: 2, patch: 3 });
  assert.deepEqual(parseVersion('v1.2.3-rc.1'), { major: 1, minor: 2, patch: 3 });
  assert.equal(parseVersion('release-notes'), null);
});

t('compareVersions sorts newest first and ignores non-version tags', () => {
  assert.ok(compareVersions('v1.2.0', 'v1.1.9') < 0);
  assert.ok(compareVersions('v1.1.9', 'v1.2.0') > 0);
  assert.deepEqual(sortTags(['v1.0.0', 'nightly', 'v1.2.0', 'v1.1.0']), ['v1.2.0', 'v1.1.0', 'v1.0.0']);
});

t('pickPreviousTag returns the release immediately older than current', () => {
  const tags = ['v1.3.0', 'v1.2.0', 'v1.1.0'];
  assert.equal(pickPreviousTag(tags, 'v1.3.0'), 'v1.2.0');
  assert.equal(pickPreviousTag(tags, 'v1.2.0'), 'v1.1.0');
  assert.equal(pickPreviousTag(tags, 'v1.1.0'), null);
});

t('pickPreviousTag handles an unknown current tag and no current tag', () => {
  const tags = ['v1.3.0', 'v1.2.0', 'v1.1.0'];
  assert.equal(pickPreviousTag(tags, 'v1.2.5'), 'v1.2.0');
  assert.equal(pickPreviousTag(tags, ''), 'v1.2.0');
  assert.equal(pickPreviousTag(['v1.0.0'], 'v1.0.0'), null);
  assert.equal(pickPreviousTag([], 'v1.0.0'), null);
});

t('rollbackPlan is the production workflow dispatch for that tag', () => {
  const plan = rollbackPlan({ tag: 'v1.2.2' });
  assert.equal(plan.cmd, 'gh');
  assert.deepEqual(plan.args, ['workflow', 'run', 'deploy-production.yml', '--ref', 'main', '-f', 'tag=v1.2.2']);
  assert.match(plan.display, /gh workflow run deploy-production\.yml/);
});

t('parseRollbackArgs defaults to a dry run and reads both forms', () => {
  const dry = parseRollbackArgs([], {});
  assert.equal(dry.execute, false);
  assert.equal(dry.workflow, 'deploy-production.yml');
  const a = parseRollbackArgs(['--to=v1.1.0', '--workflow=deploy-staging.yml', '--ref', 'release', '--execute'], {});
  assert.equal(a.to, 'v1.1.0');
  assert.equal(a.workflow, 'deploy-staging.yml');
  assert.equal(a.ref, 'release');
  assert.equal(a.execute, true);
  assert.equal(parseRollbackArgs(['--current', 'v1.2.0'], {}).current, 'v1.2.0');
});

console.log(`${n} rollback checks passed`);