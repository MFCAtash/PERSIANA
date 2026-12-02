import type { Locale } from '@persiana/shared-utils';
import type { Work } from './content';

/**
 * E-05 — narration tracks are opt-in and self-hosted. Content can declare them
 * in a work's `media.audio` array (passthrough schema); the facade renders only
 * when an approved file actually exists. No player is loaded before the click.
 */
export interface NarrationTrack {
  file_name: string;
  title_fa?: string;
  title_en?: string;
  author?: string;
  license?: string;
  license_verified?: boolean;
  status?: string;
}

export function narrationFor(work: Work, locale: Locale): NarrationTrack | null {
  const raw = (work.media as unknown as { audio?: unknown }).audio;
  if (!Array.isArray(raw)) return null;
  const approved = raw.find((t) => {
    if (!t || typeof t !== 'object') return false;
    const track = t as NarrationTrack;
    return typeof track.file_name === 'string' && /\.(mp3|ogg|m4a|wav|webm)$/i.test(track.file_name) && track.status !== 'rejected' && track.status !== 'needs-review';
  }) as NarrationTrack | undefined;
  if (!approved) return null;
  return approved;
}

export function narrationPresentation(track: NarrationTrack, workSlug: string, workName: string, locale: Locale) {
  const title = (locale === 'fa' ? track.title_fa : track.title_en) || `${workName} — ${locale === 'fa' ? 'روایت صوتی' : 'Audio narration'}`;
  const credit = track.license_verified && track.author ? `${track.author}${track.license ? ` — ${track.license}` : ''}` : locale === 'fa' ? 'منبع و مجوز: در دست تکمیل' : 'Source and licence: pending';
  return {
    src: `/media/${workSlug}/${track.file_name}`,
    title,
    credit,
    playLabel: locale === 'fa' ? 'پخش روایت صوتی' : 'Play narration',
    pauseLabel: locale === 'fa' ? 'توقف روایت صوتی' : 'Pause narration',
  };
}
