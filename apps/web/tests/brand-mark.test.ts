import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { BrandMark } from '../src/components/BrandMark';

/**
 * The brand mark is the only image React hoists into a `<link rel="preload" as="image">`
 * on the homepage, so its weight sits on the LCP critical path. Guards that it advertises
 * the right-sized renditions produced by `scripts/build-brand-mark.mjs` instead of forcing
 * the 880 px source into a 96 px header, and that it stays decorative.
 */
describe('BrandMark', () => {
  const html = renderToStaticMarkup(createElement(BrandMark, {}));

  it('offers the 240/480 px renditions and lets the browser choose', () => {
    expect(html).toContain('persiana-faravahar-240.webp 240w');
    expect(html).toContain('persiana-faravahar-480.webp 480w');
    // Default hint is the header mark (112 px desktop / 78 px small), so a 2x
    // screen resolves to the 240 px file — not the 880 px one.
    expect(html).toContain('sizes="(min-width: 1024px) 112px, 78px"');
  });

  it('accepts a per-use sizes hint (the design-page 192 px stage)', () => {
    const big = renderToStaticMarkup(createElement(BrandMark, { sizes: '192px' }));
    expect(big).toContain('sizes="192px"');
  });

  it('keeps the 880 px original as the src/fallback and the 3x+ source', () => {
    expect(html).toContain('src="/logo/persiana-faravahar.webp"');
    expect(html).toContain('persiana-faravahar.webp 880w');
    expect(html).toContain('width="880"');
    expect(html).toContain('height="412"');
  });

  it('stays decorative (no announced alt text)', () => {
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('alt=""');
  });
});