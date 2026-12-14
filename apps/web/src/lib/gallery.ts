import type { Locale } from '@persiana/shared-utils';
import type { LightboxItem, LightboxLabels } from '@persiana/ui/components/Lightbox';
import { imageAlt, imageCredit, usableImages, workName, type MediaImage, type Work } from './content';
import { pictureData, type ResponsiveSources } from './media';
import { getManifestEntry } from './media-manifest';

export interface GalleryRef { id: string; work: Work; image: MediaImage }

/** Every image the owner approved, in work order. */
export const galleryRefs = (works: Work[]): GalleryRef[] =>
  works.flatMap((work) => usableImages(work).map((image) => ({ id: `${work.slug}/${image.file_name}`, work, image })));

/** The AVIF/WebP/JPEG srcsets for a gallery image, for consumers that render a responsive <picture>. */
export function gallerySources(ref: GalleryRef): ResponsiveSources {
  const p = pictureData(getManifestEntry(ref.work.slug, ref.image.file_name), `/media/${ref.work.slug}`);
  return { avif: p.avif, webp: p.webp, jpeg: p.jpeg, blur: p.blur };
}

/** Lightbox item: largest JPEG, alt, and a credit that is "pending" (never invented) until the licence is verified. */
export function lightboxItem(ref: GalleryRef, locale: Locale): LightboxItem {
  const p = pictureData(getManifestEntry(ref.work.slug, ref.image.file_name), `/media/${ref.work.slug}`);
  const verified = ref.image.license_verified;
  return {
    src: p.fallback,
    width: p.width,
    height: p.height,
    alt: imageAlt(ref.image, ref.work, locale),
    caption: workName(ref.work, locale),
    credit: verified ? imageCredit(ref.image, locale) : undefined,
    license: verified ? ref.image.license || undefined : undefined,
    sourceUrl: verified ? ref.image.source_url || undefined : undefined,
  };
}

export function lightboxLabels(t: (k: string) => string): LightboxLabels {
  return { close: t('close'), next: t('next'), prev: t('prev'), dialog: t('dialog'), creditMissing: t('creditMissing'), creditPrefix: t('creditPrefix'), licensePrefix: t('licensePrefix'), source: t('source') };
}
