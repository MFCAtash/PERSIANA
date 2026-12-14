'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import type { LightboxItem } from '@persiana/ui/components/Lightbox';
import type { ResponsiveSources } from '@/lib/media';
import { Link } from '@/i18n/navigation';
import { Picture } from './Picture';

// The viewer only mounts after a thumbnail is clicked, so its module is a lazy chunk and stays
// out of the home page's first-render JS.
const Lightbox = dynamic(() => import('@persiana/ui/components/Lightbox').then((m) => m.Lightbox), { ssr: false });

/**
 * The home page's ten-image strip with a zoomable, comparable lightbox. The
 * thumbnails go through the responsive pipeline (a few hundred px), so the strip
 * no longer pulls the full-size JPEGs the lightbox itself shows on zoom.
 */
export function HomeGallery({ items, sources, slugs, locale }: { items: LightboxItem[]; sources?: (ResponsiveSources | undefined)[]; slugs: string[]; locale: Locale }) {
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const l = useTranslations('Lightbox');
  const g = useTranslations('Gallery');
  const labels = {
    close: l('close'), next: l('next'), prev: l('prev'), dialog: l('dialog'),
    creditMissing: l('creditMissing'), creditPrefix: l('creditPrefix'), licensePrefix: l('licensePrefix'), source: l('source'),
    zoom: l('zoom'), compare: l('compare'), exit: l('exit'),
  };
  return (
    <>
      <ul className="ui-gallery ui-gallery-strip ui-gallery-ten" role="list">
        {items.map((item, i) => (
          <li key={item.src}>
            <figure>
              <button type="button" className="ui-gallery-btn" aria-label={g('open', { name: item.caption ?? '' })} onClick={() => { setIndex(i); setOpen(true); }}>
                <Picture sources={sources?.[i]} src={item.src} width={item.width} height={item.height} alt={item.alt} sizes="(min-width: 1024px) 200px, 30vw" />
              </button>
              <figcaption>
                <Link className="ui-gallery-work" href={`/works/${slugs[i]}`}>{item.caption}</Link>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      {open ? (
        <Lightbox open={open} items={items} index={index} onIndexChange={setIndex} onClose={() => setOpen(false)} labels={labels} locale={locale} />
      ) : null}
    </>
  );
}
