'use client';
import { useEffect, useState, type ComponentType, type ReactNode } from 'react';
import type { Locale } from '@persiana/shared-utils';
import type { ListingState } from '@/lib/url-state';
import { readPendingInteractions } from '@/lib/works-boot';
import type { WorksBrowserProps } from './WorksBrowser';
import type { WorkEntry } from './WorksGrid';

/**
 * Progressive-enhancement shell for the works listing.
 *
 * It renders its server-rendered children — the complete static catalogue — until the interactive
 * {@link WorksBrowser} is actually needed, then swaps to it. The `import()` is a plain dynamic
 * import (not `next/dynamic`), so the island chunk is **not** referenced by the page HTML: a reader
 * who only browses the catalogue downloads none of the listing JavaScript.
 *
 * The island loads when the URL already carries a query (so a shared filtered link applies at once)
 * or on the first interaction with the listing toolbar. Interactions made before the module arrives
 * are replayed from the inline pre-hydration buffer (lib/works-hydration.ts, lib/works-boot.ts) —
 * that includes the very event that triggered the load, because the buffer is read after the import
 * resolves.
 *
 * Listeners sit on the toolbar (`[data-works-toolbar]`), never on the whole browser: the cards and
 * their favourite buttons belong to other components and must not drag the listing island in (nor
 * cause it to re-render the grid) just because they were clicked.
 */
const TRIGGERS = ['pointerdown', 'keydown', 'focusin', 'input', 'change'] as const;

export function WorksIsland({ entries, locale, children }: { entries: WorkEntry[]; locale: Locale; children: ReactNode }) {
  const [Browser, setBrowser] = useState<ComponentType<WorksBrowserProps> | null>(null);
  const [initial, setInitial] = useState<Partial<ListingState> | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    const load = () => {
      void import('./WorksBrowser').then((m) => {
        if (!alive) return;
        // Read the buffer only now: it captures even the interaction that triggered this load.
        setInitial(readPendingInteractions());
        window.__persianaWorksHydrated = true;
        setBrowser(() => m.WorksBrowser);
      });
    };
    if (window.location.search) { load(); return () => { alive = false; }; }

    const toolbars = document.querySelectorAll('[data-works-toolbar]');
    const onFirst = () => { clean(); load(); };
    function clean() { for (const el of toolbars) for (const type of TRIGGERS) el.removeEventListener(type, onFirst, true); }
    for (const el of toolbars) for (const type of TRIGGERS) el.addEventListener(type, onFirst, true);
    // An interaction may have landed before React attached these listeners (hydration is async);
    // the inline buffer already holds it, so boot straight away rather than wait for a second one.
    if (window.__persianaWorksPending?.length) onFirst();
    return () => { alive = false; clean(); };
  }, []);

  return Browser ? <Browser entries={entries} locale={locale} initial={initial} /> : <>{children}</>;
}
