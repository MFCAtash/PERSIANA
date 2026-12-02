import { describe, expect, it } from 'vitest';
import { IRAN_OUTLINE, MAP_VIEWBOX, insideOutline, outlinePath, project } from '@/lib/map';

describe('schematic map', () => {
  it('projects the outline inside the viewBox', () => {
    for (const [lng, lat] of IRAN_OUTLINE) {
      const [x, y] = project(lng, lat);
      expect(x).toBeGreaterThanOrEqual(0); expect(x).toBeLessThanOrEqual(MAP_VIEWBOX.width);
      expect(y).toBeGreaterThanOrEqual(0); expect(y).toBeLessThanOrEqual(MAP_VIEWBOX.height);
    }
  });
  it('path is closed and non-trivial', () => {
    const d = outlinePath();
    expect(d.startsWith('M')).toBe(true); expect(d.endsWith('Z')).toBe(true);
  });
  it('point-in-outline works', () => {
    expect(insideOutline(52.9, 29.9)).toBe(true); // Fars
    expect(insideOutline(2.35, 48.85)).toBe(false); // Paris
  });
});
