'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import { useStoryState } from '@/lib/stories/store';
import type { Story } from '@/lib/stories/types';
import { IconCheck, IconClock, IconHeart, IconLink, IconShare } from './icons';

type Notice = null | 'link' | 'time' | 'share' | 'error';

export function StoryActions({ story }: { story: Story }) {
  const t = useTranslations('Stories');
  const { favorites, toggleFavorite } = useStoryState();
  const [time, setTime] = useState(0);
  const [notice, setNotice] = useState<Notice>(null);
  const isFavorite = favorites.has(story.slug);

  useEffect(() => {
    const onTime = (event: Event) => {
      const detail = (event as CustomEvent<{ slug: string; time: number }>).detail;
      if (detail?.slug === story.slug) setTime(detail.time);
    };
    window.addEventListener('persiana:player-time', onTime);
    return () => window.removeEventListener('persiana:player-time', onTime);
  }, [story.slug]);

  useEffect(() => {
    if (!notice) return;
    const id = window.setTimeout(() => setNotice(null), 2600);
    return () => window.clearTimeout(id);
  }, [notice]);

  const copy = async (value: string, ok: Notice) => {
    try {
      await navigator.clipboard.writeText(value);
      setNotice(ok);
    } catch {
      setNotice('error');
    }
  };

  const plainUrl = () => (typeof window === 'undefined' ? '' : `${window.location.origin}${window.location.pathname}`);

  return (
    <div className="st-actions">
      <button type="button" className={`st-btn st-btn-line${isFavorite ? ' is-fav' : ''}`} aria-pressed={isFavorite} onClick={() => toggleFavorite(story.slug)}>
        <IconHeart width={18} height={18} />
        {isFavorite ? t('removeFromWatchlist') : t('addToWatchlist')}
      </button>
      <button
        type="button"
        className="st-btn st-btn-line"
        onClick={async () => {
          const url = plainUrl();
          if (navigator.share) {
            try {
              await navigator.share({ title: story.title.fa, text: story.description.fa, url });
              setNotice('share');
              return;
            } catch {
              /* user cancelled or sharing is unavailable: fall through to copy */
            }
          }
          await copy(url, 'link');
        }}
      >
        <IconShare width={18} height={18} />
        {t('share')}
      </button>
      <button type="button" className="st-btn st-btn-line" onClick={() => copy(plainUrl(), 'link')}>
        <IconLink width={18} height={18} />
        {t('copyLink')}
      </button>
      <button type="button" className="st-btn st-btn-line" disabled={time < 1} onClick={() => copy(`${plainUrl()}?t=${Math.max(1, Math.floor(time))}`, 'time')}>
        <IconClock width={18} height={18} />
        {t('copyTimestamp')}
      </button>
      <span className="st-action-notice" role="status" aria-live="polite">
        {notice === 'link' ? <><IconCheck width={15} height={15} /> {t('copied')}</> : null}
        {notice === 'time' ? <><IconCheck width={15} height={15} /> {t('timestampCopied')}</> : null}
        {notice === 'share' ? <><IconCheck width={15} height={15} /> {t('shared')}</> : null}
        {notice === 'error' ? t('copyFailed') : null}
      </span>
    </div>
  );
}

/** Real, local view count for this browser. Never presented as a platform-wide metric. */
export function LocalViews({ slug, locale }: { slug: string; locale: Locale }) {
  const t = useTranslations('Stories');
  const { state } = useStoryState();
  const count = state.views[slug]?.count ?? 0;
  if (count < 1) return null;
  return <span>{t('viewsOnDevice', { count: localizeDigits(count, locale) })}</span>;
}
