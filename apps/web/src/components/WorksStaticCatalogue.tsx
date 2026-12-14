import { getTranslations } from 'next-intl/server';
import type { Locale } from '@persiana/shared-utils';
import { facet } from '@/lib/listing';
import { DEFAULT_STATE } from '@/lib/url-state';
import { WorksGrid, type WorkEntry } from './WorksGrid';
import { WorksListing, type TFn } from './WorksListing';

/**
 * The complete works catalogue, rendered on the server with no client JavaScript: the toolbar in its
 * default state and every card. This is the first paint, the no-JS view and the SEO view. The
 * interactive {@link WorksBrowser} island (loaded on first interaction) replaces it — both render
 * through {@link WorksListing}, so the two are the same markup and the swap is invisible.
 */
export async function WorksStaticCatalogue({ entries, locale }: { entries: WorkEntry[]; locale: Locale }) {
  const [t, c] = await Promise.all([
    getTranslations({ locale, namespace: 'Works' }),
    getTranslations({ locale, namespace: 'Common' }),
  ]);
  const items = entries.map((e) => e.item);
  return (
    <WorksListing
      t={t as unknown as TFn}
      c={c as unknown as TFn}
      locale={locale}
      state={DEFAULT_STATE}
      provinces={facet(items, 'provinces', DEFAULT_STATE)}
      periods={facet(items, 'periods', DEFAULT_STATE)}
      total={items.length}
      page={1}
      pageCount={1}
    >
      <WorksGrid>
        {entries.map((e) => <div key={e.item.slug} style={{ display: 'contents' }}>{e.card}</div>)}
      </WorksGrid>
    </WorksListing>
  );
}
