/** Shared, serialisable models for the Stories (روایت‌ها) video platform. */

export type StoryLocale = 'fa' | 'en';

export interface Bilingual {
  fa: string;
  en: string;
}

export interface StoryQuality {
  /** Visible label, e.g. "1080p" or "اصلی". */
  label: string;
  /** Media URL for this variant. */
  src: string;
  height: number;
}

/** A chapter/segment marker on the timeline. Optional; absent = no markers. */
export interface StoryChapter {
  /** Start time in seconds. */
  start: number;
  /** End time in seconds; defaults to the next chapter's start or duration. */
  end?: number;
  title: Bilingual;
}

export interface Story {
  id: string;
  slug: string;
  title: Bilingual;
  description: Bilingual;
  /** 16:9 poster generated from the real video. */
  poster: string;
  /** Timeline preview sprite: 12 frames of 160×90, generated from the real video. */
  sprite: string;
  /** Primary playable source. */
  src: string;
  /** Optional extra renditions; only rendered when present. */
  qualities?: StoryQuality[];
  /** Optional chapter markers; only rendered when present. */
  chapters?: StoryChapter[];
  /** Duration in seconds, measured from the file. */
  duration: number;
  /** Intrinsic shape of the source film; drives the player stage. */
  orientation?: 'portrait' | 'landscape';
  publishedAt: string;
  featured?: boolean;
  /** Manual display order inside curated groups. */
  order: number;
  seriesId?: string;
  episodeNumber?: number;
  /** Existing heritage work slug, when the footage clearly belongs to one. */
  heritageSlug?: string;
  tags: string[];
  creator: Bilingual;
  location?: Bilingual;
}

export interface StorySeries {
  id: string;
  slug: string;
  title: Bilingual;
  description: Bilingual;
  poster: string;
  order: number;
  tags: string[];
}

export interface StoryProgress {
  position: number;
  duration: number;
  updatedAt: number;
  completed: boolean;
}

export type StoryProgressMap = Record<string, StoryProgress>;
export type StorySettings = {
  autoNext: boolean;
  volume: number;
  muted: boolean;
  rate: number;
  /** Seek step in seconds (5/10/15). */
  seekStep: number;
  /** Quality auto-selection. */
  autoQuality: boolean;
  /** Hide the information overlay. */
  infoHidden: boolean;
};
