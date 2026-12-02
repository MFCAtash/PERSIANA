import type { Locale } from '@persiana/shared-utils';
import type { TimelineEvent, WorkMeta } from './content/schema';

export interface TimelineRow { id: string; label: string; title: string; text?: string }

/**
 * Per-work timeline rows for one locale (roadmap 5.4 "timeline of each work").
 * An event is shown only when it is verified AND names a source AND has a title in that language
 * (no machine fallbacks: a missing English title means the event is not shown in English, like a pending translation).
 */
export function workTimeline(meta: Pick<WorkMeta, 'timeline'>, locale: Locale): TimelineRow[] {
  return (meta.timeline ?? [])
    .filter((e: TimelineEvent) => e.verified && e.source.trim() !== '')
    .flatMap((e) => {
      const title = locale === 'fa' ? e.title_fa : e.title_en;
      const label = locale === 'fa' ? e.label_fa : e.label_en;
      if (!title || !label) return [];
      const text = locale === 'fa' ? e.text_fa : e.text_en;
      return [{ id: e.id, label, title, ...(text ? { text } : {}) }];
    });
}
