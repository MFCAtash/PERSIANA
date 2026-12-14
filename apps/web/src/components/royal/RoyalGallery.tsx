'use client';
import { useState } from 'react';
import { useTranslations } from 'next-intl';
import { Lightbox, Note } from '@persiana/ui';
import type { RoyalImage } from '@/lib/royal';

/**
 * Detail-page gallery. Thumbnails open the shared full-screen viewer (arrow keys,
 * Escape, focus trap, zoom-to-point, side-by-side compare and download). Shows a
 * clear empty state until the owner's images arrive.
 */
export function RoyalGallery({ images, title, emptyNote }: { images: RoyalImage[]; title: string; emptyNote: string }) {
  const t = useTranslations('Lightbox');
  const [open, setOpen] = useState(false);
  const [index, setIndex] = useState(0);
  const items = images.map((im) => ({ src: im.src, alt: im.alt_fa, credit: im.credit_fa }));

  return (
    <section className="royal-gallery" aria-labelledby="royal-gallery-h">
      <h2 id="royal-gallery-h" className="t-h3">{title}</h2>
      {images.length > 0 ? (
        <ul className="royal-gallery-grid" role="list">
          {images.map((im, i) => (
            <li key={`${im.src}-${i}`}>
              <figure>
                <button type="button" className="royal-gallery-btn" onClick={() => { setIndex(i); setOpen(true); }} aria-label={im.alt_fa}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={im.src} alt={im.alt_fa} width={im.width} height={im.height} loading="lazy" decoding="async" />
                </button>
                {im.credit_fa ? <figcaption className="cap">{im.credit_fa}</figcaption> : null}
              </figure>
            </li>
          ))}
        </ul>
      ) : (
        <Note>{emptyNote}</Note>
      )}
      <Lightbox
        open={open}
        items={items}
        index={index}
        onIndexChange={setIndex}
        onClose={() => setOpen(false)}
        labels={{
          close: t('close'),
          next: t('next'),
          prev: t('prev'),
          dialog: t('dialog'),
          creditMissing: t('creditMissing'),
          creditPrefix: t('creditPrefix'),
          licensePrefix: t('licensePrefix'),
          source: t('source'),
          zoom: t('zoom'),
          compare: t('compare'),
          download: t('download'),
          exit: t('exit'),
        }}
      />
    </section>
  );
}
