import assert from 'node:assert/strict';
import { DEFAULT_VIEWPORTS, VIEWPORTS, parseViewports } from './lib/a11y-viewports.mjs';

// defaults
assert.deepEqual(parseViewports(undefined), DEFAULT_VIEWPORTS);
assert.deepEqual(parseViewports(''), DEFAULT_VIEWPORTS);
assert.deepEqual(parseViewports('mobile,tablet,desktop'), DEFAULT_VIEWPORTS);

// explicit selection, order preserved, duplicates allowed
assert.deepEqual(parseViewports('desktop,mobile'), ['desktop', 'mobile']);
assert.deepEqual(parseViewports('mobile,mobile'), ['mobile', 'mobile']);
assert.deepEqual(parseViewports(' desktop , tablet '), ['desktop', 'tablet']);

// unknown name fails loudly
assert.throws(() => parseViewports('mobile,wide'), /unknown viewport: wide/);

// the parsed names are the defined viewports with the designed sizes
for (const name of DEFAULT_VIEWPORTS) {
  assert.ok(name in VIEWPORTS, name);
  assert.equal(typeof VIEWPORTS[name].width, 'number');
  assert.equal(typeof VIEWPORTS[name].height, 'number');
}

console.log('a11y-viewports: ok');
