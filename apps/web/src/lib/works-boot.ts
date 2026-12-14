/**
 * Boot-side helpers for the works listing island. The inline {@link WORKS_PREHYDRATION_SCRIPT}
 * records the reader's first clicks/keystrokes (with element references) while the page is still
 * the static server catalogue; here those records are translated into the state the island starts
 * with. Pure DOM reads — kept out of the React island so they are testable on their own.
 */
import type { ListingState } from './url-state';

export interface PendingInteraction { el: HTMLElement; type: 'click' | 'input' | 'change'; value?: string }

declare global {
  interface Window { __persianaWorksPending?: PendingInteraction[]; __persianaWorksHydrated?: boolean }
}

/**
 * Read (and clear) the buffered interactions and fold them into a starting state.
 *
 * The wrapper reads this at the moment the island module arrives, so even the interaction that
 * triggered the load is included. A recorded query is only adopted when the URL carries none, which
 * keeps a shared `?q=` link winning over a stray keystroke — the same precedence the old eager
 * component used.
 */
export function readPendingInteractions(search: string = typeof window === 'undefined' ? '' : window.location.search): Partial<ListingState> {
  const pending = (typeof window === 'undefined' ? undefined : window.__persianaWorksPending) ?? [];
  if (typeof window !== 'undefined') window.__persianaWorksPending = [];
  const out: Partial<ListingState> = {};
  const hasUrlQuery = Boolean(new URLSearchParams(search).get('q'));
  for (const p of pending) {
    const el = p.el;
    if (!el || !el.isConnected) continue;
    if (p.type === 'click') {
      const facet = el.getAttribute('data-facet');
      const value = el.getAttribute('data-value') ?? '';
      if (facet === 'category') out.category = value as ListingState['category'];
      else if (facet === 'type') out.type = value as ListingState['type'];
      else if (facet === 'era') out.era = value as ListingState['era'];
      else if (facet === 'unesco') out.unesco = true;
      else if (facet === 'near') out.near = true;
    } else if (p.type === 'change' || (p.type === 'input' && el.hasAttribute('data-select'))) {
      // A `<select>` emits `input` before `change`; honour either, so a selection made in the gap
      // between the module's arrival and its first render is still applied (the element already
      // carries the chosen value when `input` fires).
      const select = el.getAttribute('data-select');
      const value = (el as HTMLSelectElement).value;
      if (select === 'province') out.province = value;
      else if (select === 'period') out.period = value;
      else if (select === 'sort') out.sort = value as ListingState['sort'];
    } else if (p.type === 'input' && el.id === 'works-q' && !hasUrlQuery) {
      out.q = (el as HTMLInputElement).value;
    }
  }
  return out;
}
