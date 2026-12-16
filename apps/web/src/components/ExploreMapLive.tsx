'use client';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import type { ResponsiveSources } from '@/lib/media';
import { pinsFromGeo } from '@/lib/pins-from-geo';
import { HeritageImageMap, type HeritagePin } from './HeritageImageMap';

/**
 * API-enabled wrapper around the antique map (only rendered when NEXT_PUBLIC_USE_API=true).
 *
 * The server-rendered static pins paint immediately; after hydration the data source is loaded with
 * a dynamic import (no API client in the initial chunk) and the live GeoJSON replaces them. If the
 * API is unreachable the static pins stay and an offline notice is announced. A 200 response with
 * an empty collection also keeps the static pins, without the notice: the API is healthy, the
 * published index is simply empty.
 */
export function ExploreMapLive({
  pins,
  label,
  locale,
  mapSources,
  filterable,
}: {
  pins: HeritagePin[];
  label: string;
  locale: Locale;
  mapSources?: ResponsiveSources;
  filterable?: boolean;
}) {
  const t = useTranslations('Explore');
  const [livePins, setLivePins] = useState(pins);
  const [degraded, setDegraded] = useState(false);

  useEffect(() => {
    let alive = true;
    void (async () => {
      try {
        const { createDataSource } = await import('@/lib/data/source');
        const source = createDataSource();
        const geo = await source.mapSites(locale);
        if (!alive) return;
        if (source.lastUsed() === 'static') {
          setDegraded(true);
          return;
        }
        const next = pinsFromGeo(geo, pins);
        if (next) setLivePins(next);
      } catch {
        if (alive) setDegraded(true);
      }
    })();
    return () => { alive = false; };
  }, [locale, pins]);

  return (
    <>
      <HeritageImageMap pins={livePins} label={label} locale={locale} mapSources={mapSources} filterable={filterable} />
      {degraded ? (
        <p className="cap" role="status" style={{ marginBlockStart: 'var(--space-2)' }}>{t('degraded')}</p>
      ) : null}
    </>
  );
}
