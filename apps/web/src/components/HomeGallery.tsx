'use client';
/* eslint-disable @next/next/no-img-element */
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import { Lightbox, type LightboxItem } from '@persiana/ui';
import { Link } from '@/i18n/navigation';

/** The home page's ten-image strip with a zoomable, comparable lightbox. */
export function HomeGallery({ items, slugs, locale }: { items: LightboxItem[]; slugs: string[]; locale: Locale }) {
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
                <img src={item.src} alt={item.alt} width={item.width} height={item.height} loading="lazy" decoding="async" />
              </button>
              <figcaption>
                <Link className="ui-gallery-work" href={`/works/${slugs[i]}`}>{item.caption}</Link>
              </figcaption>
            </figure>
          </li>
        ))}
      </ul>
      <Lightbox open={open} items={items} index={index} onIndexChange={setIndex} onClose={() => setOpen(false)} labels={labels} locale={locale} />
    </>
  );
}
