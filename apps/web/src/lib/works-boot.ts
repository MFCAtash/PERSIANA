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
 * Fold the buffered interactions into a starting state.
 *
 * **Non-destructive**: the island reads this more than once (once to seed its first render, once
 * after mount to catch a keystroke that landed mid-swap) and the buffer is only dropped by
 * {@link clearPendingInteractions} once the controlled input is live. A recorded query is only
 * adopted when the URL carries none, which keeps a shared `?q=` link winning over a stray keystroke
 * — the same precedence the old eager component used.
 */
export function readPendingInteractions(search: string = typeof window === 'undefined' ? '' : window.location.search): Partial<ListingState> {
  const pending = (typeof window === 'undefined' ? undefined : window.__persianaWorksPending) ?? [];
  const out: Partial<ListingState> = {};
  const hasUrlQuery = Boolean(new URLSearchParams(search).get('q'));
  for (const p of pending) {
    const el = p.el;
    // The search box is read from the value **snapshotted with the keystroke**, before the
    // attachment check: the island replaces the static input as it takes over, so by the time the
    // late read runs the element is detached and `el.value` is gone — but the typed text is not.
    if (p.type === 'input' && el && el.id === 'works-q') {
      if (!hasUrlQuery) out.q = p.value ?? (el as HTMLInputElement).value;
      continue;
    }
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
    }
  }
  return out;
}

/**
 * Hand the workspace over to the interactive island: stop the inline pre-hydration buffer recording
 * and drop what it holds. Call this **after** the island's final read, so no keystroke that landed
 * while the controlled input was being mounted is lost.
 */
export function clearPendingInteractions(): void {
  if (typeof window === 'undefined') return;
  window.__persianaWorksPending = [];
  window.__persianaWorksHydrated = true;
}
