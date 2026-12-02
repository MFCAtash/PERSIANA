import type { Locale } from '@persiana/shared-utils';
import type { MediaVideo } from './content/schema';

/** Approved videos only. A video whose licence is unverified may be shown (the credit line says "pending"), exactly like images. */
export const usableVideos = (videos: MediaVideo[] | undefined): MediaVideo[] => (videos ?? []).filter((v) => v.status === 'approved');

export function videoCredit(v: MediaVideo, locale: Locale): string | undefined {
  if (v.license_verified && v.author && v.license) return v.attribution_text || `${v.author} — ${v.license}`;
  return locale === 'fa' ? 'منبع و مجوز: در دست تکمیل' : 'Source and licence: pending';
}

/** Public URLs (files are copied by scripts/sync-assets.mjs to /media/<work>/videos/). Captions only if the file for this locale exists in the manifest. */
export function videoSources(workSlug: string, v: MediaVideo, locale: Locale) {
  const base = `/media/${workSlug}/videos`;
  const cap = locale === 'fa' ? v.captions_fa : v.captions_en;
  return {
    src: `${base}/${v.file_name}`,
    type: v.file_name.toLowerCase().endsWith('.webm') ? 'video/webm' : 'video/mp4',
    poster: `${base}/${v.poster_file}`,
    ...(cap ? { captionsSrc: `${base}/${cap}`, captionsLang: locale } : {}),
  };
}

export const videoTitle = (v: MediaVideo, locale: Locale, fallback: string): string => (locale === 'fa' ? v.title_fa : v.title_en) || fallback;
