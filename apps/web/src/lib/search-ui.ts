/** UI-side helpers for the global search dialog. Pure. */
import type { Hit } from '@persiana/search';

/**
 * Inlined on every page in the server-rendered `<head>` (see LocaleShell), before React hydrates.
 * It buffers a `/` pressed while the client bundle is still loading so the search dialog can open
 * once the key handler is attached. Kept in a pure module (not a client component) so the server
 * layout can render it without re-rendering it on client-side navigation.
 */
export const SITE_SEARCH_PREHYDRATION_SCRIPT = `(function () {
  if (window.__persianaSiteSearchKeyBuffer) return;
  window.__persianaSiteSearchKeyBuffer = true;
  document.addEventListener('keydown', function (e) {
    if (window.__persianaSiteSearchHydrated) return;
    if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
    var t = e.target;
    if (t && (/^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) || t.isContentEditable)) return;
    window.__persianaPendingSlash = true;
  }, true);
})();`;

/** Kinds that have a page in the archive. Architecture dropped its page with the section; articles are journal-only. */
const HREF: Partial<Record<Hit['kind'], string>> = {
  heritage: '/works',
  king: '/kings',
  empire: '/empires',
};

export const hasPage = (h: Pick<Hit, 'kind'>): boolean => h.kind in HREF;
export const hitHref = (h: Pick<Hit, 'kind' | 'slug'>): string => `${HREF[h.kind] ?? '/works'}/${h.slug}`;
export const linkable = (hits: Hit[]): Hit[] => hits.filter(hasPage);

/** Next index when moving through `count` results with arrow keys; -1 means "back to the input". No wrap-around past the ends. */
export function moveIndex(current: number, dir: 1 | -1, count: number): number {
  if (count === 0) return -1;
  const next = current + dir;
  if (next < 0) return -1;
  return Math.min(next, count - 1);
}
