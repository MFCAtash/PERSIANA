import { describe, expect, it } from 'vitest';
import { citeRefs, danglingCites } from '../src/lib/content/cites';

describe('cites', () => {
  it('finds every supported attribute form, in order', () => {
    const src = 'الف <Cite n={1} /> ب <Cite n="2"/> ج <Cite n={ 3 } /> د <Cite n=\'1\' />';
    expect(citeRefs(src)).toEqual([1, 2, 3, 1]);
  });
  it('ignores text that only looks like a citation', () => {
    expect(citeRefs('[1] <Citation n={9} /> <cite n={9}> Cite n={9}')).toEqual([]);
  });
  it('reports numbers with no source, sorted and unique', () => {
    expect(danglingCites('<Cite n={1} /> <Cite n={4} /> <Cite n={4} /> <Cite n={0} />', 2)).toEqual([0, 4]);
  });
  it('treats every citation as dangling when no sources are listed', () => {
    expect(danglingCites('<Cite n={1} />', 0)).toEqual([1]);
  });
  it('is clean when all citations resolve', () => {
    expect(danglingCites('<Cite n={1} /> <Cite n={2} />', 2)).toEqual([]);
  });
});
