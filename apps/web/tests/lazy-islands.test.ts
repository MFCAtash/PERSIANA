import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { LazyHeritageMap } from '../src/components/LazyHeritageMap';
import { HomeShowcaseLazy } from '../src/components/HomeShowcaseLazy';
import { ExploreMapLive, WorkFactsLive } from '../src/lib/live-islands-off';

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
    // Reserve matches the rendered `.hw` height (~700px at 375px, ~1050px from ~1280px) so the
    // section does not grow when the island renders. The old `58vw/640px` under-reserved it.
    expect(html).toContain('min-height:clamp(700px, 100vw, 1050px)');
    // The island's own root is `class="hw ..."`; the placeholder never carries it.
    expect(html).not.toContain('hw-layout');
    expect(html).not.toContain('hw-caption');
  });

  it('reserves the full home map (stage + aside), not just the image', () => {
    const html = renderToStaticMarkup(
      createElement(LazyHeritageMap, { pins: [], label: 'map', locale: 'fa' }),
    );
    // The home map renders the antique stage AND the aside list of every work; a stage-only clamp
    // under-reserved it by ~360px, so the section grew when the (warm) chunk rendered — real CLS.
    expect(html).toContain('aspect-ratio:1080 / 1088');
    expect(html).toContain('he-heritage-aside');
    // The island's own interactive markup is never in the placeholder.
    expect(html).not.toContain('he-heritage-tools');
    expect(html).not.toContain('he-heritage-pin');
  });

  it('keeps the API-backed islands undefined when NEXT_PUBLIC_USE_API is off', () => {
    expect(ExploreMapLive).toBeUndefined();
    expect(WorkFactsLive).toBeUndefined();
  });

  it('reserves the full-width work map with its true aspect ratio and no aside', () => {
    const html = renderToStaticMarkup(
      createElement(LazyHeritageMap, { pins: [], label: 'map', locale: 'fa', compact: true }),
    );
    // The compact work-page map shows the ≈1:1 antique image at the container width, so a fixed
    // clamp under-reserved it. An aspect-ratio placeholder tracks the real height at any width.
    expect(html).toContain('aspect-ratio:1080 / 1088');
    expect(html).toContain('he-heritage-map-compact');
    expect(html).not.toContain('he-heritage-aside');
  });
});
