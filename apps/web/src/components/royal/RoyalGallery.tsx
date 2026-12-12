import { Note } from '@persiana/ui';
import type { RoyalImage } from '@/lib/royal';

/** Detail-page gallery. Shows a clear empty state until the owner's images arrive. */
export function RoyalGallery({ images, title, emptyNote }: { images: RoyalImage[]; title: string; emptyNote: string }) {
  return (
    <section className="royal-gallery" aria-labelledby="royal-gallery-h">
      <h2 id="royal-gallery-h" className="t-h3">{title}</h2>
      {images.length > 0 ? (
        <ul className="royal-gallery-grid" role="list">
          {images.map((im, i) => (
            <li key={`${im.src}-${i}`}>
              <figure>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={im.src} alt={im.alt_fa} width={im.width} height={im.height} loading="lazy" decoding="async" />
                {im.credit_fa ? <figcaption className="cap">{im.credit_fa}</figcaption> : null}
              </figure>
            </li>
          ))}
        </ul>
      ) : (
        <Note>{emptyNote}</Note>
      )}
    </section>
  );
}
