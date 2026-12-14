import { describe, expect, it } from 'vitest';
import { DEFAULT_VARIANTS, applyVariants, readVariants } from '../src/lib/stories/variant';

describe('story variants without a DOM (SSR)', () => {
  it('returns the defaults when there is no window', () => {
    expect(readVariants()).toEqual(DEFAULT_VARIANTS);
  });

  it('applyVariants is a no-op without a document', () => {
    expect(() => applyVariants({ hero: 'b', card: 'c', layout: 'd' })).not.toThrow();
  });
});
