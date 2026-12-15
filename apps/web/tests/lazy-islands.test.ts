import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LazyHeritageMap } from '../src/components/LazyHeritageMap';
import { HomeShowcaseLazy } from '../src/components/HomeShowcaseLazy';

/**
 * The home page's showcase and map teaser are below-the-fold dynamic islands. Mounting
 * them at hydration was the page's single biggest main-thread task (~420 ms of React
 * work; desktop TBT ~630 ms against a 200 ms budget). They are now only rendered once
 * they near the viewport, so the server-rendered HTML the browser hydrates must hold
 * the reserved-height placeholders and none of the islands' own markup — otherwise the
 * work sneaks back into the load window.
 *
 * The islands are `next/dynamic ssr:false`, so a client-only static render is exactly
 * the no-intersection-yet state (the hook has not fired without a DOM). The chunk is
 * still warmed by a side-effect import, which this markup cannot observe.
 */
describe('below-the-fold islands are viewport-gated in the static HTML', () => {
  it('renders the showcase placeholder, not the slideshow', () => {
    const html = renderToStaticMarkup(createElement(HomeShowcaseLazy, { images: [], locale: 'fa' }));
    expect(html).toContain('min-height:clamp(340px, 58vw, 640px)');
    // The island's own root is `class="hw ..."`; the placeholder never carries it.
    expect(html).not.toContain('hw-layout');
    expect(html).not.toContain('hw-caption');
  });

  it('renders the map placeholder, not the interactive map', () => {
    const html = renderToStaticMarkup(
      createElement(LazyHeritageMap, { pins: [], label: 'map', locale: 'fa' }),
    );
    expect(html).toContain('min-height:clamp(260px, 56vw, 540px)');
    // `he-heritage-map` is shared by the placeholder; the stage only exists in the island.
    expect(html).not.toContain('he-heritage-stage');
    expect(html).not.toContain('he-heritage-tools');
  });
});
