import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { DEFAULT_VARIANTS, applyVariants, readVariants, useStoryVariants } from '../src/lib/stories/variant';

describe('story variants without a DOM (SSR)', () => {
  it('returns the defaults when there is no window', () => {
    expect(readVariants()).toEqual(DEFAULT_VARIANTS);
  });

  it('applyVariants is a no-op without a document', () => {
    expect(() => applyVariants({ hero: 'b', card: 'c', layout: 'd' })).not.toThrow();
  });

  it('useStoryVariants renders the default server snapshot', () => {
    const Probe = () => createElement('span', null, useStoryVariants().hero);
    expect(renderToStaticMarkup(createElement(Probe))).toBe(`<span>${DEFAULT_VARIANTS.hero}</span>`);
  });
});
