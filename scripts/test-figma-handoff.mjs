// node scripts/test-figma-handoff.mjs — tests for scripts/lib/figma-handoff.mjs and the real inputs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectionStats, handoffMarkdown, loadInputs, validate } from './lib/figma-handoff.mjs';

let n = 0;
const t = (name, fn) => {
  fn();
  n++;
  console.log('ok', name);
};
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const primitives = {
  name: 'Primitives',
  modes: ['Value'],
  variables: [
    { name: 'color/black', type: 'COLOR', values: { Value: '#101010' } },
    { name: 'color/gold', type: 'COLOR', values: { Value: '#C5A15B' } },
    { name: 'color/goldA', type: 'COLOR', values: { Value: '#C5A15B38' } },
  ],
};
const theme = {
  name: 'Theme',
  modes: ['Dark Luxury', 'Editorial'],
  variables: [
    { name: 'bg/canvas', type: 'COLOR', values: { 'Dark Luxury': { alias: 'color/black' }, Editorial: { alias: 'color/gold' } } },
    { name: 'bg/overlay', type: 'COLOR', values: { 'Dark Luxury': '#101010B8', Editorial: '#25221DA8' } },
  ],
};
const baseDoc = (extra = []) => ({
  version: '1.1.0',
  collections: [
    structuredClone(primitives),
    structuredClone(theme),
    { name: 'Spacing', modes: ['Value'], variables: [{ name: 'space/0', type: 'FLOAT', values: { Value: 0 } }] },
    { name: 'Radius', modes: ['Value'], variables: [{ name: 'radius/sm', type: 'FLOAT', values: { Value: 4 } }] },
    { name: 'Typography', modes: ['Mobile', 'Desktop'], variables: [{ name: 'body/size', type: 'FLOAT', values: { Mobile: 16, Desktop: 16 } }, { name: 'family/fa', type: 'STRING', values: { Mobile: 'Gulzar', Desktop: 'Gulzar' } }] },
    { name: 'Motion', modes: ['Value'], variables: [{ name: 'easing/linear', type: 'STRING', values: { Value: 'linear' } }] },
    { name: 'Breakpoints', modes: ['Value'], variables: [{ name: 'breakpoint/lg', type: 'FLOAT', values: { Value: 1280 } }] },
    ...structuredClone(extra),
  ],
});
const baseManifest = { name: 'PERSIANA Variables Import', api: '1.0.0', main: 'code.js', editorType: ['figma'], networkAccess: { allowedDomains: ['none'] } };
const tsBase = { global: {}, dark: {}, editorial: {}, $themes: [{ name: 'Dark Luxury', selectedTokenSets: { global: 'enabled', dark: 'enabled' } }, { name: 'Editorial', selectedTokenSets: { global: 'enabled', editorial: 'enabled' } }] };
const ok = (vars, extra = {}) => validate({ variables: vars, tokensStudio: tsBase, manifest: baseManifest, pluginSource: '"version":"1.1.0"', pluginExists: true, ...extra });

t('a coherent document passes with no errors or warnings', () => {
  const report = ok(baseDoc());
  assert.equal(report.ok, true);
  assert.deepEqual(report.errors, []);
  assert.deepEqual(report.warnings, []);
});

t('collectionStats counts variables per type', () => {
  const stats = collectionStats(primitives);
  assert.deepEqual(stats, { name: 'Primitives', modes: ['Value'], variables: 3, color: 3, float: 0, string: 0 });
});

t('stats summarise the document', () => {
  const { stats } = ok(baseDoc());
  assert.equal(stats.collections, 7);
  assert.equal(stats.primitives, 3);
  assert.equal(stats.aliases, 2);
  assert.equal(stats.dualMode, 4); // 2 Theme variables + 2 Typography variables
});

t('a missing collection is an error', () => {
  const doc = baseDoc();
  doc.collections = doc.collections.filter((c) => c.name !== 'Breakpoints');
  assert.ok(ok(doc).errors.some((e) => /missing collection: Breakpoints/.test(e)));
});

t('wrong theme modes are an error', () => {
  const doc = baseDoc();
  doc.collections[1].modes = ['Dark Luxury'];
  assert.ok(ok(doc).errors.some((e) => /Theme modes are/.test(e)));
});

t('a dangling alias is an error', () => {
  const doc = baseDoc();
  doc.collections[1].variables[0].values['Dark Luxury'] = { alias: 'color/nope' };
  assert.ok(ok(doc).errors.some((e) => /dangling alias 'color\/nope'/.test(e)));
});

t('malformed hex is an error and unknown colours are too', () => {
  const doc = baseDoc();
  doc.collections[1].variables[1].values['Dark Luxury'] = '#abc';
  assert.ok(ok(doc).errors.some((e) => /malformed colour '#abc'/.test(e)));
  const doc2 = baseDoc();
  doc2.collections[1].variables[1].values['Dark Luxury'] = 42;
  assert.ok(ok(doc2).errors.some((e) => /unrecognised colour value/.test(e)));
});

t('a mode without a value, an undeclared mode and a duplicate are errors', () => {
  const doc = baseDoc();
  doc.collections[1].variables[0].values = { 'Dark Luxury': { alias: 'color/black' } };
  assert.ok(ok(doc).errors.some((e) => /missing value for mode 'Editorial'/.test(e)));

  const doc2 = baseDoc();
  doc2.collections[2].variables[0].values.Ghost = 7;
  assert.ok(ok(doc2).errors.some((e) => /undeclared mode 'Ghost'/.test(e)));

  const doc3 = baseDoc();
  doc3.collections[2].variables.push({ name: 'space/0', type: 'FLOAT', values: { Value: 1 } });
  assert.ok(ok(doc3).errors.some((e) => /duplicate variable: Spacing::space\/0/.test(e)));
});

t('a non-numeric FLOAT and an empty STRING are errors', () => {
  const doc = baseDoc();
  doc.collections[2].variables[0].values.Value = 'nope';
  assert.ok(ok(doc).errors.some((e) => /non-numeric FLOAT 'nope'/.test(e)));
  const doc2 = baseDoc();
  doc2.collections[5].variables[0].values.Value = '   ';
  assert.ok(ok(doc2).errors.some((e) => /empty STRING/.test(e)));
});

t('the plugin manifest must be figma-only with a real main and no network', () => {
  assert.ok(ok(baseDoc(), { manifest: { ...baseManifest, editorType: ['figma', 'dev'] }, pluginExists: true }).errors.some((e) => /target the figma editor/.test(e)) === false);
  assert.ok(ok(baseDoc(), { manifest: { ...baseManifest, main: 'plugin.txt' } }).errors.some((e) => /main is not a \.js file/.test(e)));
  assert.ok(ok(baseDoc(), { pluginExists: false }).errors.some((e) => /does not exist next to the manifest/.test(e)));
  assert.ok(ok(baseDoc(), { manifest: { ...baseManifest, networkAccess: { allowedDomains: ['api.example.com'] } } }).warnings.some((w) => /requests network access/.test(w)));
});

t('a Tokens Studio theme mismatch is a warning, not an error', () => {
  const report = ok(baseDoc(), { tokensStudio: { ...tsBase, $themes: [{ name: 'Other', selectedTokenSets: { global: 'enabled' } }] } });
  assert.equal(report.ok, true);
  assert.ok(report.warnings.some((w) => /theme names differ/.test(w)));
});

t('handoffMarkdown renders the inventory, the checklist and stays honest', () => {
  const text = handoffMarkdown(ok(baseDoc()));
  assert.match(text, /Figma ↔ کد/);
  assert.match(text, /151|collections|مجموعه/);
  assert.match(text, /- \[ \] Button/);
  assert.match(text, /- \[ \] Lightbox/);
  assert.match(text, /فقط انسان/);
});

t('the real repository inputs validate cleanly and load without throwing', () => {
  const inputs = loadInputs(root);
  assert.ok(inputs.variables.collections.length >= 7);
  assert.ok(inputs.pluginSource.includes('figma.variables'));
  const report = validate(inputs);
  assert.deepEqual(report.errors, [], report.errors.join('; '));
});

t('loadInputs tolerates a directory with no files', () => {
  const inputs = loadInputs(resolve(root, 'does-not-exist-' + Date.now()));
  assert.deepEqual(inputs.variables, {});
  assert.equal(validate(inputs).ok, false);
});

console.log(`${n} figma-handoff checks passed`);
