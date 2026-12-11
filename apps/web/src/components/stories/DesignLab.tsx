'use client';

import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import type { Locale } from '@persiana/shared-utils';
import { Link } from '@/i18n/navigation';
import { getFeaturedStory, STORIES } from '@/lib/stories/data';
import { setStoryVariant, useStoryVariants, type CardVariant, type HeroVariant, type LayoutVariant } from '@/lib/stories/variant';
import { FeaturedHero } from './FeaturedHero';
import { VideoPlayer } from './VideoPlayer';
import { StoryCard } from './StoryCard';
import { ShowcaseLab } from './hero-showcase/ShowcaseLab';
import { IconCheck, IconSparkle } from './icons';

const HEROES: HeroVariant[] = ['a', 'b', 'c'];
const CARDS: CardVariant[] = ['a', 'b', 'c', 'd'];
const LAYOUTS: LayoutVariant[] = ['a', 'b', 'c', 'd'];
const SKINS = ['cinematic', 'gold', 'noir'] as const;

const FEATURES: ReadonlyArray<readonly [string, string]> = [
  ['featureHero', 'featureHeroDesc'],
  ['featureTimeline', 'featureTimelineDesc'],
  ['featureQuality', 'featureQualityDesc'],
  ['featureCinema', 'featureCinemaDesc'],
  ['featurePip', 'featurePipDesc'],
  ['featureKeys', 'featureKeysDesc'],
  ['featureHistory', 'featureHistoryDesc'],
  ['featureAutoNext', 'featureAutoNextDesc'],
  ['featureSeries', 'featureSeriesDesc'],
  ['featureSearch', 'featureSearchDesc'],
  ['featureA11y', 'featureA11yDesc'],
  ['featureLocal', 'featureLocalDesc'],
];

const PROPOSALS: ReadonlyArray<readonly [string, string]> = [
  ['proposalLightPalette', 'proposalLightPaletteDesc'],
  ['proposalSplit', 'proposalSplitDesc'],
  ['proposalCaptions', 'proposalCaptionsDesc'],
  ['proposalChapters', 'proposalChaptersDesc'],
  ['proposalCms', 'proposalCmsDesc'],
  ['proposal1080', 'proposal1080Desc'],
];

export function DesignLab({ locale }: { locale: Locale }) {
  const t = useTranslations('Stories');
  const featured = getFeaturedStory();
  const next = STORIES[2];
  const demo = STORIES.slice(0, 4);
  const variants = useStoryVariants();
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2400);
    return () => window.clearTimeout(id);
  }, [toast]);

  const heroName = (value: HeroVariant) => ({ a: t('variantHeroA'), b: t('variantHeroB'), c: t('variantHeroC') })[value];
  const heroDesc = (value: HeroVariant) => ({ a: t('variantHeroADesc'), b: t('variantHeroBDesc'), c: t('variantHeroCDesc') })[value];
  const cardName = (value: CardVariant) => ({ a: t('variantCardA'), b: t('variantCardB'), c: t('variantCardC'), d: t('variantCardD') })[value];

  const hero = variants.hero;
  const card = variants.card;
  const layout = variants.layout;

  const chooseHero = (value: HeroVariant) => {
    setStoryVariant('hero', value);
    setToast(t('variantApplied', { name: heroName(value) }));
  };
  const chooseCard = (value: CardVariant) => {
    setStoryVariant('card', value);
    setToast(t('variantApplied', { name: cardName(value) }));
  };

  const layoutName = (value: LayoutVariant) => ({ a: t('layoutA'), b: t('layoutB'), c: t('layoutC'), d: t('layoutD') })[value];
  const chooseLayout = (value: LayoutVariant) => {
    setStoryVariant('layout', value);
    setToast(t('layoutApplied', { name: layoutName(value) }));
  };

  return (
    <div className="st-lab">
      <p className="st-lab-intro">{t('labIntro')}</p>

      <ShowcaseLab locale={locale} />

      <section className="st-lab-block" aria-labelledby="st-lab-hero">
        <div className="st-lab-head">
          <div>
            <p className="st-kicker"><IconSparkle width={14} height={14} />{t('labExplore')}</p>
            <h2 className="st-lab-title" id="st-lab-hero">{t('heroVariants')}</h2>
            <p className="st-lab-lead">{t('heroVariantsLead')}</p>
          </div>
          <span className="st-lab-current">{t('currentChoice')}: <strong>{heroName(hero)}</strong></span>
        </div>
        <div className="st-lab-stack">
          {HEROES.map((value) => (
            <div key={value} className="st-lab-item">
              <div className="st-lab-item-head">
                <div>
                  <p className="st-lab-item-title">{heroName(value)}</p>
                  <p className="st-lab-item-desc">{heroDesc(value)}</p>
                </div>
                <button type="button" className={`st-btn ${hero === value ? 'st-btn-gold' : 'st-btn-line'}`} onClick={() => chooseHero(value)} aria-pressed={hero === value}>
                  {hero === value ? <><IconCheck width={16} height={16} />{t('selected')}</> : t('selectVariant')}
                </button>
              </div>
              <div className="st-variant-host" data-hero={value}>
                <FeaturedHero story={featured} locale={locale} headingId={`lab-hero-${value}`} labelOverride={heroName(value)} />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="st-lab-block" aria-labelledby="st-lab-cards">
        <div className="st-lab-head">
          <div>
            <p className="st-kicker">{t('labExplore')}</p>
            <h2 className="st-lab-title" id="st-lab-cards">{t('cardVariants')}</h2>
            <p className="st-lab-lead">{t('cardVariantsLead')}</p>
          </div>
          <span className="st-lab-current">{t('currentChoice')}: <strong>{cardName(card)}</strong></span>
        </div>
        <div className="st-lab-cards">
          {CARDS.map((value) => (
            <div key={value} className="st-lab-card-item">
              <div className="st-lab-item-head">
                <p className="st-lab-item-title">{cardName(value)}</p>
                <button type="button" className={`st-btn ${card === value ? 'st-btn-gold' : 'st-btn-line'}`} onClick={() => chooseCard(value)} aria-pressed={card === value}>
                  {card === value ? <><IconCheck width={16} height={16} />{t('selected')}</> : t('selectVariant')}
                </button>
              </div>
              <div className="st-variant-host" data-card={value}>
                <StoryCard story={demo[0]!} locale={locale} showDescription preview />
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="st-lab-block" aria-labelledby="st-lab-layout">
        <div className="st-lab-head">
          <div>
            <p className="st-kicker">{t('labExplore')}</p>
            <h2 className="st-lab-title" id="st-lab-layout">{t('layoutVariants')}</h2>
            <p className="st-lab-lead">{t('layoutVariantsLead')}</p>
          </div>
          <span className="st-lab-current">{t('currentChoice')}: <strong>{layoutName(layout)}</strong></span>
        </div>
        <div className="st-lab-layouts">
          {LAYOUTS.map((value) => (
            <div key={value} className="st-lab-layout-item">
              <div className="st-lab-item-head">
                <p className="st-lab-item-title">{layoutName(value)}</p>
                <button type="button" className={`st-btn ${layout === value ? 'st-btn-gold' : 'st-btn-line'}`} onClick={() => chooseLayout(value)} aria-pressed={layout === value}>
                  {layout === value ? <><IconCheck width={16} height={16} />{t('selected')}</> : t('selectVariant')}
                </button>
              </div>
              <div className={`st-layout-preview st-layout-preview-${value}`} aria-hidden="true">
                <span className="st-lp-frame" />
                <span className="st-lp-meta"><i /><i /><i /></span>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="st-lab-block" aria-labelledby="st-lab-player">
        <div className="st-lab-head">
          <div>
            <p className="st-kicker">{t('labExplore')}</p>
            <h2 className="st-lab-title" id="st-lab-player">{t('playerSkins')}</h2>
            <p className="st-lab-lead">{t('playerSkinsLead')}</p>
          </div>
        </div>
        <div className="st-lab-stack">
          {SKINS.map((skin) => (
            <div key={skin} className="st-lab-item">
              <div className="st-lab-item-head">
                <p className="st-lab-item-title">{skin === 'cinematic' ? t('skinCinematic') : skin === 'gold' ? t('skinGold') : t('skinNoir')}</p>
                <p className="st-lab-item-desc">{skin === 'cinematic' ? t('skinCinematicDesc') : skin === 'gold' ? t('skinGoldDesc') : t('skinNoirDesc')}</p>
              </div>
              <VideoPlayer story={featured} locale={locale} next={next} skin={skin} />
            </div>
          ))}
        </div>
      </section>

      <section className="st-lab-block" aria-labelledby="st-lab-features">
        <div className="st-lab-head">
          <div>
            <p className="st-kicker">{t('labExplore')}</p>
            <h2 className="st-lab-title" id="st-lab-features">{t('featureMatrix')}</h2>
            <p className="st-lab-lead">{t('featureMatrixLead')}</p>
          </div>
        </div>
        <ul className="st-feature-grid" role="list">
          {FEATURES.map(([title, body]) => (
            <li key={title}>
              <span className="st-feature-check" aria-hidden="true"><IconCheck width={15} height={15} /></span>
              <strong>{t(title)}</strong>
              <span>{t(body)}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="st-lab-block" aria-labelledby="st-lab-proposals">
        <div className="st-lab-head">
          <div>
            <p className="st-kicker">{t('labExplore')}</p>
            <h2 className="st-lab-title" id="st-lab-proposals">{t('proposalsTitle')}</h2>
            <p className="st-lab-lead">{t('proposalsLead')}</p>
          </div>
        </div>
        <ul className="st-feature-grid st-proposals" role="list">
          {PROPOSALS.map(([title, body]) => (
            <li key={title}>
              <span className="st-feature-check" aria-hidden="true"><IconSparkle width={15} height={15} /></span>
              <strong>{t(title)}</strong>
              <span>{t(body)}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className="st-lab-foot">
        <Link className="st-btn st-btn-gold st-btn-lg" href="/stories">{t('backToStories')}</Link>
        <p className="st-note">{t('labPersistNote')}</p>
      </div>

      {toast ? <div className="st-toast" role="status" aria-live="polite">{toast}</div> : null}
    </div>
  );
}
