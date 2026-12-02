import 'server-only';
import { cache } from 'react';
import type { Locale } from '@persiana/shared-utils';
import { loadAll } from './load';
import type { MediaImage, Work } from './types';

/** Cached per build process. Throws when content has errors so a broken build never ships. */
export const getContent = cache((): Work[] => {
  const { works, issues } = loadAll();
  const errors = issues.filter((i) => i.level === 'error');
  if (errors.length) {
    const lines = errors.map((e) => `  ✘ ${e.file} ${e.path ? `[${e.path}] ` : ''}${e.message}`).join('\n');
    throw new Error(`Content validation failed (${errors.length}):\n${lines}\nRun: npm run content:validate`);
  }
  return works;
});

export const getWorks = (): Work[] => getContent();
export const getWorkSlugs = (): string[] => getContent().map((w) => w.slug);
export function getWork(slug: string): Work | undefined {
  return getContent().find((w) => w.slug === slug);
}

export const workName = (w: Work, locale: Locale): string => (locale === 'fa' ? w.meta.name_fa : w.meta.name_en);

/** Images that may be shown at all: approved by the owner. (Licence state is shown next to the image.) */
export const usableImages = (w: Work): MediaImage[] => w.media.images.filter((i) => i.status === 'approved');

/** Best hero candidate: role "hero", else the largest approved image. */
export function heroImage(w: Work): MediaImage | undefined {
  const imgs = usableImages(w);
  return imgs.find((i) => i.role === 'hero') ?? [...imgs].sort((a, b) => b.width * b.height - a.width * a.height)[0];
}

export const imageAlt = (im: MediaImage, w: Work, locale: Locale): string =>
  (locale === 'fa' ? im.alt_fa : im.alt_en) || workName(w, locale);

/** Credit line. Unverified licences are shown as pending — never invented. */
export function imageCredit(im: MediaImage, locale: Locale): string {
  if (im.license_verified && im.author && im.license) {
    return im.attribution_text || `${im.author} — ${im.license}${im.license_version ? ' ' + im.license_version : ''}`;
  }
  return locale === 'fa' ? 'منبع و مجوز: در دست تکمیل' : 'Source and licence: pending';
}
export const isReleaseReady = (im: MediaImage): boolean => im.status === 'approved' && im.license_verified;
