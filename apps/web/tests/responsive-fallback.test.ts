import { describe, expect, it, vi } from 'vitest';

/**
 * The graceful degradations of `lib/responsive.ts`: when the generated manifest is
 * absent, unreadable, or simply has no entry for the file, the caller must get
 * `undefined` (and fall back to the single committed original) — never a throw.
 */
const h = vi.hoisted(() => ({ exists: false, content: '{}' }));

vi.mock('node:fs', () => ({
  default: {
    existsSync: () => h.exists,
    readFileSync: () => h.content,
  },
}));

import { heroResponsive, mapsResponsive, royalResponsive } from '../src/lib/responsive';

describe('responsive fallbacks', () => {
  it('returns undefined when the manifest file is absent', () => {
    h.exists = false;
    expect(royalResponsive('/royal/kings/cyrus-the-great/cover.jpg')).toBeUndefined();
    expect(heroResponsive('/hero/cover.jpg')).toBeUndefined();
    expect(mapsResponsive('/maps/cover.jpg')).toBeUndefined();
  });

  it('returns undefined when the manifest is not valid JSON', () => {
    h.exists = true;
    h.content = '{not valid json';
    expect(heroResponsive('/hero/cover.jpg')).toBeUndefined();
  });

  it('returns undefined when the file has no manifest entry', () => {
    h.exists = true;
    h.content = JSON.stringify({ 'other.jpg': { width: 1, height: 1, blur: '', variants: { avif: [], webp: [], jpeg: [] } } });
    expect(mapsResponsive('/maps/cover.jpg')).toBeUndefined();
    expect(royalResponsive('/royal/kings/cyrus-the-great/cover.jpg')).toBeUndefined();
  });
});
