'use client';

import { useLayoutEffect, useRef } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
import { SITE_SEARCH_PREHYDRATION_SCRIPT } from '@/lib/search-ui';
import { WORKS_PREHYDRATION_SCRIPT } from '@/lib/works-hydration';

/**
 * Pre-hydration scripts, written into the document `<head>` on the server.
 *
 * These must run while the browser parses the HTML — before the first paint and before React
 * hydrates — so they cannot live in a `useEffect`. Rendering a `<script>` directly from JSX makes
 * React log "Encountered a script tag while rendering React component" whenever the owner
 * re-renders (e.g. a locale change) and the script never runs on its own. `useServerInsertedHTML`
 * injects them once, server-side, and is silent on client navigations.
 *
 * See node_modules/next/dist/docs/01-app/03-api-reference/04-functions/use-server-inserted-html.md
 */
export function EarlyScripts({ themeBoot, storyBoot }: { themeBoot: string; storyBoot: string }) {
  const inserted = useRef(false);
  useServerInsertedHTML(() => {
    if (inserted.current) return null;
    inserted.current = true;
    return (
      <>
        {/* Apply the visitor's locally saved theme + story variant before first paint (static export, no flash). */}
        <script dangerouslySetInnerHTML={{ __html: themeBoot }} />
        <script dangerouslySetInnerHTML={{ __html: storyBoot }} />
        {/* Fonts: apply via a non-render-blocking media swap (media="print" → "all" on load). */}
        <script dangerouslySetInnerHTML={{ __html: `(function(){var l=document.querySelectorAll('link[rel="stylesheet"][media="print"]');for(var i=0;i<l.length;i++){l[i].addEventListener('load',function(){this.media='all';});}})();` }} />
        {/* One-time interaction buffers (idempotent). */}
        <script dangerouslySetInnerHTML={{ __html: SITE_SEARCH_PREHYDRATION_SCRIPT }} />
        <script dangerouslySetInnerHTML={{ __html: WORKS_PREHYDRATION_SCRIPT }} />
      </>
    );
  });
  // Safety net: React Strict Mode (dev) resets <head> on its remount, undoing the inline media swap
  // above; and a cached stylesheet can finish loading before the inline listeners attach. Re-apply
  // before paint. This is a no-op in production.
  useLayoutEffect(() => {
    for (const link of document.querySelectorAll<HTMLLinkElement>('link[rel="stylesheet"][media="print"]')) {
      link.media = 'all';
    }
  }, []);
  return null;
}
