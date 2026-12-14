'use client';
import { useEffect, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { Chip } from '@persiana/ui/components/primitives';
import type { LightboxItem, LightboxLabels } from '@persiana/ui/components/Lightbox';
import type { Locale } from '@persiana/shared-utils';

// Open-on-click only: the viewer is a lazy chunk, never part of the gallery page's first-render JS.
const Lightbox = dynamic(() => import('@persiana/ui/components/Lightbox').then((m) => m.Lightbox), { ssr: false });

export interface GalleryEntry {
  id: string;
  workSlug: string;
  workName: string;
  /** server-rendered <ResponsiveImage> thumbnail */
  thumb: ReactNode;
  lightbox: LightboxItem;
  credit: string;
}

/**
 * Thumbnails (rendered on the server) + the Phase 4 Lightbox. Credit and licence line are always visible, in the grid and in the viewer.
 * `withFilter` adds a per-work chip row mirrored in ?work= (media gallery page, roadmap 5.8).
 */
export function GalleryGrid({ entries, labels, locale, withFilter = false }: { entries: GalleryEntry[]; labels: LightboxLabels; locale: Locale; withFilter?: boolean }) {
  const t = useTranslations('Gallery');
  const [work, setWork] = useState('');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (!withFilter) return;
    const w = new URLSearchParams(window.location.search).get('work') ?? '';
    if (entries.some((e) => e.workSlug === w)) void Promise.resolve().then(() => setWork(w));
  }, [withFilter, entries]);
  useEffect(() => {
    if (!withFilter) return;
    window.history.replaceState(null, '', `${window.location.pathname}${work ? `?work=${encodeURIComponent(work)}` : ''}`);
  }, [work, withFilter]);

  const shown = work ? entries.filter((e) => e.workSlug === work) : entries;
  const works = [...new Map(entries.map((e) => [e.workSlug, e.workName])).entries()];
  return (
    <div>
      {withFilter ? (
        <div className="toolbar" role="group" aria-label={t('filter')}>
          <Chip pressed={work === ''} onClick={() => setWork('')}>{t('all')}</Chip>
          {works.map(([slug, name]) => <Chip key={slug} pressed={work === slug} onClick={() => setWork(slug)}>{name}</Chip>)}
        </div>
      ) : null}
      <ul className="ui-gallery" role="list">
        {shown.map((e, i) => (
          <li key={e.id}>
            <figure>
              <button type="button" className="ui-gallery-btn ui-media-reveal" aria-haspopup="dialog" aria-label={t('open', { name: e.lightbox.alt })} onClick={() => { setIndex(i); setOpen(true); }}>{e.thumb}</button>
              <figcaption><span className="ui-gallery-work">{e.workName}</span> · {e.credit}</figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {open ? (
        <Lightbox open={open} items={shown.map((e) => e.lightbox)} index={index} onIndexChange={setIndex} onClose={() => setOpen(false)} labels={labels} locale={locale} />
      ) : null}
    </div>
  );
}
