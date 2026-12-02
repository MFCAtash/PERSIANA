import { describe, expect, it } from 'vitest';
import { breadcrumbLd, placeLd, safeJson } from '@/lib/jsonld';

describe('json-ld', () => {
  it('omits geo while coordinates are approximate', () => {
    expect('geo' in placeLd({ name: 'x', url: 'u', locale: 'fa', coordinates: [52.9, 29.9], coordinatesVerified: false })).toBe(false);
    expect(placeLd({ name: 'x', url: 'u', locale: 'fa', coordinates: [52.9, 29.9], coordinatesVerified: true }).geo?.latitude).toBe(29.9);
  });
  it('breadcrumb positions start at 1 and last item may have no url', () => {
    const b = breadcrumbLd([{ name: 'a', url: 'u' }, { name: 'b' }]);
    expect(b.itemListElement.map((x) => x.position)).toEqual([1, 2]);
    expect('item' in b.itemListElement[1]!).toBe(false);
  });
  it('safeJson cannot close a script tag', () => {
    expect(safeJson({ a: '</script><b>' })).not.toContain('</script');
  });
});
