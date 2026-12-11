'use client';

import { useMemo, useState } from 'react';
import { useTranslations } from 'next-intl';
import { localizeDigits, type Locale } from '@persiana/shared-utils';
import {
  HERO_SHOWCASE_DEFAULT_IDS,
  HERO_SHOWCASE_DEFAULTS,
  resolveShowcaseImages,
  SHOWCASE_CANDIDATES,
} from '@/lib/stories/showcase';
import { IconCheck, IconSparkle } from '../icons';
import { HeroShowcase, type ShowcaseCaption, type ShowcaseTransition } from './HeroShowcase';
import type { TierPreference } from './useShowcaseEffects';

const TRANSITIONS: ShowcaseTransition[] = ['kenburns', 'crossfade', 'mask', 'blur'];
const CAPTIONS: ShowcaseCaption[] = ['overlay', 'below', 'none'];
const TIERS: TierPreference[] = ['auto', 'high', 'medium', 'low'];
const INTERVALS = [3000, 4000, 5000, 7000, 9000];

export function ShowcaseLab({ locale }: { locale: Locale }) {
  const t = useTranslations('Stories');
  const [selected, setSelected] = useState<string[]>([...HERO_SHOWCASE_DEFAULT_IDS]);
  const [transition, setTransition] = useState<ShowcaseTransition>(HERO_SHOWCASE_DEFAULTS.transition);
  const [caption, setCaption] = useState<ShowcaseCaption>(HERO_SHOWCASE_DEFAULTS.caption);
  const [tier, setTier] = useState<TierPreference>(HERO_SHOWCASE_DEFAULTS.tier);
  const [interval, setInterval] = useState<number>(HERO_SHOWCASE_DEFAULTS.intervalMs);
  const [thumbs, setThumbs] = useState(true);

  const images = useMemo(() => resolveShowcaseImages(selected), [selected]);

  const toggleImage = (id: string) => {
    setSelected((current) => {
      if (current.includes(id)) {
        return current.length === 1 ? current : current.filter((item) => item !== id);
      }
      return [...current, id];
    });
  };

  const reset = () => {
    setSelected([...HERO_SHOWCASE_DEFAULT_IDS]);
    setTransition(HERO_SHOWCASE_DEFAULTS.transition);
    setCaption(HERO_SHOWCASE_DEFAULTS.caption);
    setTier(HERO_SHOWCASE_DEFAULTS.tier);
    setInterval(HERO_SHOWCASE_DEFAULTS.intervalMs);
    setThumbs(true);
  };

  const name = {
    kenburns: t('hsTransitionKenburns'),
    crossfade: t('hsTransitionCrossfade'),
    mask: t('hsTransitionMask'),
    blur: t('hsTransitionBlur'),
  }[transition];

  return (
    <section className="st-lab-block" aria-labelledby="st-lab-hero-showcase">
      <div className="st-lab-head">
        <div>
          <p className="st-kicker">{t('hsLabKicker')}</p>
          <h2 className="st-lab-title" id="st-lab-hero-showcase">{t('hsLabTitle')}</h2>
          <p className="st-lab-lead">{t('hsLabLead')}</p>
        </div>
        <span className="st-lab-current">
          {t('hsSelectedCount', { count: localizeDigits(images.length, locale) })} · {name}
        </span>
      </div>

      <div className="st-hs-lab-preview">
        <HeroShowcase
          key={selected.join('|')}
          images={images}
          locale={locale}
          intervalMs={interval}
          transition={transition}
          caption={caption}
          thumbnails={thumbs}
          tier={tier}
        />
      </div>

      <div className="st-hs-lab-controls">
        <label>
          {t('hsTransitionLabel')}
          <select value={transition} onChange={(event) => setTransition(event.target.value as ShowcaseTransition)}>
            {TRANSITIONS.map((value) => (
              <option key={value} value={value}>
                {{ kenburns: t('hsTransitionKenburns'), crossfade: t('hsTransitionCrossfade'), mask: t('hsTransitionMask'), blur: t('hsTransitionBlur') }[value]}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t('hsCaptionLabel')}
          <select value={caption} onChange={(event) => setCaption(event.target.value as ShowcaseCaption)}>
            {CAPTIONS.map((value) => (
              <option key={value} value={value}>
                {{ overlay: t('hsCaptionOverlay'), below: t('hsCaptionBelow'), none: t('hsCaptionNone') }[value]}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t('hsTierLabel')}
          <select value={tier} onChange={(event) => setTier(event.target.value as TierPreference)}>
            {TIERS.map((value) => (
              <option key={value} value={value}>
                {{ auto: t('hsTierAuto'), high: t('hsTierHigh'), medium: t('hsTierMedium'), low: t('hsTierLow') }[value]}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t('hsIntervalLabel')}
          <select value={interval} onChange={(event) => setInterval(Number(event.target.value))}>
            {INTERVALS.map((value) => (
              <option key={value} value={value}>
                {t('hsSeconds', { count: localizeDigits(value / 1000, locale) })}
              </option>
            ))}
          </select>
        </label>

        <label>
          {t('hsThumbsLabel')}
          <select value={thumbs ? 'on' : 'off'} onChange={(event) => setThumbs(event.target.value === 'on')}>
            <option value="on">{t('hsThumbsOn')}</option>
            <option value="off">{t('hsThumbsOff')}</option>
          </select>
        </label>
      </div>

      <div className="st-lab-head">
        <div>
          <h3 className="st-lab-title">{t('hsGalleryTitle')}</h3>
          <p className="st-lab-lead">{t('hsGalleryLead')}</p>
        </div>
        <div className="st-hero-actions">
          <button type="button" className="st-btn st-btn-line" onClick={reset}>
            {t('hsReset')}
          </button>
          <button
            type="button"
            className="st-btn st-btn-gold"
            onClick={() => setSelected([...HERO_SHOWCASE_DEFAULT_IDS])}
          >
            <IconSparkle width={16} height={16} />
            {t('hsRecommendedSet')}
          </button>
        </div>
      </div>

      <ul className="st-hs-lab-gallery" role="list">
        {SHOWCASE_CANDIDATES.map((image) => {
          const active = selected.includes(image.id);
          return (
            <li key={image.id}>
              <button
                type="button"
                className="st-hs-lab-pick"
                aria-pressed={active}
                onClick={() => toggleImage(image.id)}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.thumb} alt="" width={320} height={200} loading="lazy" />
                <strong>{image.title[locale]}</strong>
                <span>{active ? t('hsSelected') : t('hsAddImage')}</span>
                {active ? <IconCheck width={14} height={14} /> : null}
              </button>
            </li>
          );
        })}
      </ul>

      <p className="st-note">{t('hsLabNote')}</p>
    </section>
  );
}
