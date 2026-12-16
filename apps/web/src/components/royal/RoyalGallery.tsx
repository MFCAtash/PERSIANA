'use client';
import { useState } from 'react';
import dynamic from 'next/dynamic';
import { useTranslations } from 'next-intl';
import { Note } from '@persiana/ui/components/primitives';
import type { RoyalImage } from '@/lib/royal';
import { RoyalPicture } from './RoyalPicture';

// Open-on-click only (same pattern as GalleryGrid/HomeGallery): the viewer is
// a lazy chunk and never part of a royal detail page's first-render JS.
const Lightbox = dynamic(() => import('@persiana/ui/components/Lightbox').then((m) => m.Lightbox), { ssr: false });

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
                  <RoyalPicture image={im} alt={im.alt_fa} sizes="(min-width: 1024px) 220px, (min-width: 640px) 30vw, 45vw" />
                </button>
                <figcaption className="cap royal-gallery-cap">
                  <span className="royal-gallery-desc">{im.alt_fa}</span>
                  {im.credit_fa ? <span className="royal-gallery-credit">{im.credit_fa}</span> : null}
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      ) : (
        <Note>{emptyNote}</Note>
      )}
      {open ? (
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
      ) : null}
    </section>
  );
}
