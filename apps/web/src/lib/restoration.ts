import 'server-only';
import type { Locale } from '@persiana/shared-utils';
import { imageAlt, usableImages, type MediaImage, type Work } from './content';
import { pictureData } from './media';
import { getManifestEntry } from './media-manifest';

/**
 * E-02 — finds an approved «before / after» image pair for the compare curtain.
 * Nothing is invented: when the content has no pair the caller renders nothing.
 * Roles are matched from `role` and `notes` (Persian or English).
 */
export interface CompareSide {
  src: string;
  alt: string;
  width: number;
  height: number;
}

const before = /\b(before|past|historical)\b|پیشین|تاریخی|گذشته/i;
const after = /\b(after|today|present|now)\b|امروز|اکنون|حاضر/i;

function side(work: Work, image: MediaImage, locale: Locale): CompareSide {
  const p = pictureData(getManifestEntry(work.slug, image.file_name), `/media/${work.slug}`);
  return { src: p.fallback, alt: imageAlt(image, work, locale), width: p.width, height: p.height };
}

export function restorationPair(work: Work, locale: Locale): { before: CompareSide; after: CompareSide; labels: { before: string; after: string; slider: string } } | null {
  const images = usableImages(work);
  const prev = images.find((i) => before.test(`${i.role} ${i.notes}`));
  const next = images.find((i) => after.test(`${i.role} ${i.notes}`));
  if (!prev || !next) return null;
  return {
    before: side(work, prev, locale),
    after: side(work, next, locale),
    labels: {
      before: locale === 'fa' ? 'پیشین' : 'Before',
      after: locale === 'fa' ? 'امروز' : 'Today',
      slider: locale === 'fa' ? 'مقایسهٔ پیشین و امروز' : 'Compare before and today',
    },
  };
}
