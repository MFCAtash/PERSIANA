import { describe, expect, it } from 'vitest';
import { SHOWCASE_CANDIDATES } from '@/lib/stories/showcase';

describe('showcase thumbnails', () => {
  it('uses the 240 px heritage step or the dedicated 320 px editorial thumb', () => {
    expect(SHOWCASE_CANDIDATES.length).toBe(30);
    for (const image of SHOWCASE_CANDIDATES) {
      expect(image.thumb).toMatch(/(?:-240|-thumb)\.jpg$/);
    }
  });
});
