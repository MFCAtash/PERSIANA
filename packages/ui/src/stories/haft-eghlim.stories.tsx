'use client';
import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  ArchCard,
  AudioFacade,
  Badge,
  BadgirProgress,
  BazaarSearch,
  CaravanseraiCarousel,
  CarpetIndex,
  ChaharBaghGrid,
  CompareSlider,
  GelimChips,
  HashtiTransition,
  IwanFrame,
  IwanHero,
  KashiTooltip,
  Maqam,
  MAQAMS,
  MAQAM_META,
  MaqamBadge,
  MihrabFrame,
  MinaretTimeline,
  MirrorWorkDivider,
  MuqarnasStepper,
  ORNAMENTS,
  PoeticEpigraph,
  PosterMaker,
  QanatTOC,
  ReadingComfort,
  SectionOpener,
  SangabNewsletter,
  TazhibPullQuote,
  type GelimOption,
  type HaftOrnamentName,
  type MinaretItem,
  type MuqarnasStep,
} from '../index';

const meta: Meta = { title: 'Haft-Eghlim v2', tags: ['autodocs'], parameters: { a11y: { test: 'error' } } };
export default meta;
type S = StoryObj;

const photo = (c: string) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="1200"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop stop-color="${c}"/><stop offset="1" stop-color="#101010"/></linearGradient></defs><rect width="900" height="1200" fill="url(#g)"/><circle cx="450" cy="520" r="230" fill="none" stroke="#f2ead8" stroke-opacity=".35" stroke-width="3"/><path d="M450 260 620 520 450 780 280 520Z" fill="none" stroke="#c9a24b" stroke-opacity=".7" stroke-width="4"/></svg>`,
  )}`;

const ornamentNames = Object.keys(ORNAMENTS) as HaftOrnamentName[];
const Gereh = ORNAMENTS['gereh-star'];

export const Ornaments: S = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill,minmax(150px,1fr))' }}>
      {ornamentNames.map((name) => {
        const C = ORNAMENTS[name];
        return (
          <figure key={name} style={{ margin: 0, display: 'grid', gap: 8, justifyItems: 'center', padding: 12, border: '1px solid var(--color-border-subtle)', background: 'var(--color-bg-surface1)' }}>
            <C size={110} strokeWidth={1.5} />
            <figcaption style={{ font: '500 12px/1.4 var(--font-ui)', color: 'var(--color-text-secondary)' }} lang="en">{name}</figcaption>
          </figure>
        );
      })}
    </div>
  ),
};

export const Girih: S = {
  render: () => (
    <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
      <Gereh n={8} size={140} />
      <Gereh n={10} size={140} />
      <Gereh n={12} size={140} />
      <Gereh n={16} size={140} />
    </div>
  ),
};

export const Maqams: S = {
  render: () => (
    <div style={{ display: 'grid', gap: 16 }}>
      {MAQAMS.map((name) => (
        <Maqam key={name} name={name} style={{ margin: 0 }}>
          <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
            <ORNAMENTS.shamsa size={64} />
            <div style={{ flex: 1, minWidth: 220 }}>
              <p style={{ margin: 0, font: '600 20px/1.4 var(--font-display)', color: 'var(--color-text-primary)' }}>
                {MAQAM_META[name].fa} <span style={{ color: 'var(--color-text-secondary)', font: '400 13px/1.4 var(--font-ui)' }}>({MAQAM_META[name].en})</span>
              </p>
              <p style={{ margin: '4px 0 0', font: '400 14px/1.6 var(--font-ui)', color: 'var(--color-text-secondary)' }}>
                {MAQAM_META[name].use} آ· <span lang="en">{MAQAM_META[name].theme}</span>
              </p>
            </div>
            <button type="button" className="btn btn-primary">ط¯ع©ظ…ظ‡ظ” ظ…ظ‚ط§ظ…</button>
            <MaqamBadge state="verified" />
          </div>
        </Maqam>
      ))}
    </div>
  ),
};

export const ArchCards: S = {
  render: () => (
    <div style={{ display: 'grid', gap: 16, gridTemplateColumns: 'repeat(auto-fill,minmax(240px,1fr))' }}>
      <ArchCard href="#persepolis" title="طھط®طھ ط¬ظ…ط´غŒط¯" meta="ظپط§ط±ط³ آ· ظ‡ط®ط§ظ…ظ†ط´غŒ" badge={<Badge>ظپط±ظ‡ظ†ع¯غŒ</Badge>} media={<img src={photo('#6b5a3a')} alt="" />} footer={<span>غ±غ¹غ·غ¹</span>}>
        ط³طھظˆظ†â€Œظ‡ط§غŒ ط¨ظ„ظ†ط¯ ظˆ ظ¾ظ„ع©ط§ظ†â€Œظ‡ط§غŒ ظ†ظ‚ط´â€Œط¨ط±ط¬ط³طھظ‡.
      </ArchCard>
      <ArchCard href="#isfahan" title="ظ…غŒط¯ط§ظ† ظ†ظ‚ط´ ط¬ظ‡ط§ظ†" meta="ط§طµظپظ‡ط§ظ† آ· طµظپظˆغŒ" badge={<Badge>ظپط±ظ‡ظ†ع¯غŒ</Badge>} media={<img src={photo('#2c5f63')} alt="" />} aspect="4/3" footer={<span>غ±غ¹غ·غ¹</span>} />
      <ArchCard title="ط¨ط¯ظˆظ† ط±ط³ط§ظ†ظ‡ (ظ†ط´ط§ظ† ط·ط§ظ‚)" meta="ظ†ظ…ظˆظ†ظ‡ظ” ع¯ط±ط§ظپ" badge={<Badge>ظ¾غŒط´â€Œظ†ظˆغŒط³</Badge>} footer={<span>â€”</span>} />
    </div>
  ),
};

export const Iwan: S = {
  render: () => (
    <div>
      <IwanHero
        eyebrow="ظ…غŒط±ط§ط« ظ¾ط§ط±ط³غŒ"
        title="ظپط±ط§طھط± ط§ط² طھط§ط±غŒط®طŒ ط¯ط± ظ‚ظ„ط¨ ظ…غŒط±ط§ط« ظ¾ط§ط±ط³غŒ"
        lead="ط§ط² طھط®طھ ط¬ظ…ط´غŒط¯ طھط§ ع¯ظ†ط¨ط¯ظ‡ط§غŒ ظپغŒط±ظˆط²ظ‡â€Œط§غŒط› ط³ظپط±غŒ ط¯ط± ظ‡ظپطھ ط§ظ‚ظ„غŒظ… ظ‡ظ†ط± ظˆ ظ…ط¹ظ…ط§ط±غŒ ط§غŒط±ط§ظ†."
        actions={<><button type="button" className="btn btn-primary">ع©ط§ظˆط´ ط¢ط«ط§ط±</button><button type="button" className="btn btn-secondary">ظ†ظ‚ط´ظ‡</button></>}
      />
      <SectionOpener n={2} eyebrow="ط¨ط®ط´ ط¯ظˆظ…" title="ط§ط² ط¨ظ†ط§ طھط§ ط¯ع©ظ…ظ‡" lead="ظ‡ظ†ط¯ط³ظ‡طŒ ظ‚ط§ط¨طŒ ط³ظ„ط³ظ„ظ‡â€Œظ…ط±ط§طھط¨ ظˆ ط±غŒطھظ…ط› ع†ظ‡ط§ط± ط³طھظˆظ† ط²ط¨ط§ظ† ط¨طµط±غŒ." />
      <IwanFrame title="ط§غŒظˆط§ظ†ظگ ظ…ط­طھظˆط§" eyebrow="ظ‚ط§ط¨ ط¨ط®ط´" lead="ظ‡ط± ط¨ط®ط´ ظ…ط§ظ†ظ†ط¯ غŒع© ط¯ط±ع¯ط§ظ‡ ط®ظˆط§ظ†ط¯ظ‡ ظ…غŒâ€Œط´ظˆط¯.">
        <p style={{ margin: 0 }}>ظ…طھظ† ظ†ظ…ظˆظ†ظ‡ ط¯ط± ظ‚ط§ط¨ ط§غŒظˆط§ظ†. ظ‚ظˆط³ ط¨ط§ظ„ط§غŒ ظ‚ط§ط¨طŒ ع†ط´ظ… ط±ط§ ط¨ظ‡ ظ…ط­طھظˆط§ ظ…غŒâ€Œط¨ط±ط¯.</p>
      </IwanFrame>
    </div>
  ),
};

const MINARET: MinaretItem[] = [
  { id: 'a', label: 'غµغ±غ¸ ظ‚.ظ…', title: 'ط¢ط؛ط§ط² ط³ط§ط®طھ طھط®طھ ط¬ظ…ط´غŒط¯', body: 'ط¯ط§ط±غŒظˆط´ ط¨ط²ط±ع¯ ع©ط§ط±ع¯ط§ظ‡ ظ¾ط§ط±ط³ظ‡ ط±ط§ ط¨ظ†غŒط§ظ† ظ…غŒâ€Œع¯ط°ط§ط±ط¯.', tag: 'طھط£غŒغŒط¯ط´ط¯ظ‡' },
  { id: 'b', label: 'غ±غ¹غ·غ¹', title: 'ط«ط¨طھ ط¯ط± ظپظ‡ط±ط³طھ ظ…غŒط±ط§ط« ط¬ظ‡ط§ظ†غŒ', body: 'غŒظˆظ†ط³ع©ظˆ ظ…ط¬ظ…ظˆط¹ظ‡ظ” ظ¾ط§ط±ط³ظ‡ ط±ط§ ط«ط¨طھ ظ…غŒâ€Œع©ظ†ط¯.', tag: 'طھط£غŒغŒط¯ط´ط¯ظ‡' },
  { id: 'c', label: 'غ±غ´غ°غ³', title: 'ظ¾ط±ظˆعکظ‡ظ” ظ…ط³طھظ†ط¯ظ†ع¯ط§ط±غŒ ط¯غŒط¬غŒطھط§ظ„', body: 'ظ†ظ‚ط´ظ‡â€Œط¨ط±ط¯ط§ط±غŒ ط³ظ‡â€Œط¨ط¹ط¯غŒ ط§ط² ع©طھغŒط¨ظ‡â€Œظ‡ط§.' },
];

export const Editorial: S = {
  render: () => (
    <div>
      <TazhibPullQuote
        nastaliq
        quote="ط¨ظ†غŒâ€Œط¢ط¯ظ… ط§ط¹ط¶ط§غŒ غŒع© ظ¾غŒع©ط±ظ†ط¯ / ع©ظ‡ ط¯ط± ط¢ظپط±غŒظ†ط´ ط² غŒع© ع¯ظˆظ‡ط±ظ†ط¯"
        cite="ط³ط¹ط¯غŒ"
        source="ع¯ظ„ط³طھط§ظ†طŒ ط¨ط§ط¨ ط§ظˆظ„"
      />
      <PoeticEpigraph verse="طھظˆط§ظ†ط§ ط¨ظˆط¯ ظ‡ط± ع©ظ‡ ط¯ط§ظ†ط§ ط¨ظˆط¯ / ط² ط¯ط§ظ†ط´ ط¯ظ„ ظ¾غŒط± ط¨ط±ظ†ط§ ط¨ظˆط¯" poet="ظپط±ط¯ظˆط³غŒ" translation="Capable is he who is wise; through knowledge the old heart becomes young." />
      <MihrabFrame caption="ظ†ع¯ط§ظ‡ ع©ظ„غŒ آ· ط®ظ„ط§طµظ‡ظ” طھط£غŒغŒط¯ط´ط¯ظ‡" label="ط®ظ„ط§طµظ‡ظ” ط§ط«ط±">
        <p style={{ margin: 0 }}>ط§غŒظ† ط¨ظ†ط§ ط¯ط± ط¯ظˆط±ظ‡ظ” ظ‡ط®ط§ظ…ظ†ط´غŒ ط³ط§ط®طھظ‡ ط´ط¯ ظˆ ط¯ط± ظپظ‡ط±ط³طھ ظ…غŒط±ط§ط« ط¬ظ‡ط§ظ†غŒ ط«ط¨طھ ط´ط¯ظ‡ ط§ط³طھ.</p>
      </MihrabFrame>
      <MirrorWorkDivider label="ط¬ط¯ط§ع©ظ†ظ†ط¯ظ‡ظ” ط¨ط®ط´" />
      <div style={{ display: 'grid', gap: 32, gridTemplateColumns: 'repeat(auto-fit,minmax(240px,1fr))' }}>
        <QanatTOC label="ظپظ‡ط±ط³طھ ظ…ط·ط§ظ„ط¨" title="ظپظ‡ط±ط³طھ" activeId="b" items={[{ id: 'a', label: 'ظ†ع¯ط§ظ‡ ع©ظ„غŒ' }, { id: 'b', label: 'طھط§ط±غŒط®ع†ظ‡' }, { id: 'c', label: 'ظ…ط¹ظ…ط§ط±غŒ', level: 3 }, { id: 'd', label: 'ظ…ظ†ط§ط¨ط¹', level: 3 }]} />
        <MinaretTimeline label="ع¯ط§ظ‡â€Œظ†ع¯ط§ط±" items={MINARET} />
      </div>
    </div>
  ),
};

const GELIM: GelimOption[] = [
  { value: 'all', label: 'ظ‡ظ…ظ‡', count: 12 },
  { value: 'unesco', label: 'ظ…غŒط±ط§ط« ط¬ظ‡ط§ظ†غŒ', count: 7 },
  { value: 'arch', label: 'ظ…ط¹ظ…ط§ط±غŒ', count: 5 },
  { value: 'draft', label: 'ظ¾غŒط´â€Œظ†ظˆغŒط³', count: 0, disabled: true },
];

const STEPS: MuqarnasStep[] = [
  { id: 'one', label: 'ط§ظ†طھط®ط§ط¨ ط§ط«ط±', description: 'ط§ط² ظپظ‡ط±ط³طھ غŒط§ ظ†ظ‚ط´ظ‡' },
  { id: 'two', label: 'ط¨ط±ط±ط³غŒ ظ…ظ†ط§ط¨ط¹', description: 'طھط£غŒغŒط¯ ع©ط±ط¯غŒطھ ظˆ ظ…ط¬ظˆط²' },
  { id: 'three', label: 'ط§ظ†طھط´ط§ط±', description: 'ط¨ط§ط²ط¨غŒظ†غŒ ظ†ظ‡ط§غŒغŒ' },
  { id: 'four', label: 'ط¨ط§غŒع¯ط§ظ†غŒ', description: 'ظ†ط³ط®ظ‡ظ” ع†ط§ظ¾غŒ' },
];

export const Interactive: S = {
  render: () => {
    const [chip, setChip] = useState('all');
    const [step, setStep] = useState('two');
    return (
      <div style={{ display: 'grid', gap: 32 }}>
        <GelimChips label="ظپغŒظ„طھط± ط¢ط«ط§ط±" options={GELIM} value={chip} onChange={setChip} />
        <MuqarnasStepper label="ظ…ط±ط§ط­ظ„ ط§ظ†طھط´ط§ط±" steps={STEPS} value={step} onChange={setStep} />
        <KashiTooltip term="ظ…ظ‚ط±ظ†ط³" definition="ط·ط§ظ‚ع†ظ‡â€Œظ‡ط§غŒ ظ¾ظ„ظ‡â€Œط§غŒ ط²غŒط± ع¯ظ†ط¨ط¯ ع©ظ‡ ط³ظ„ط³ظ„ظ‡â€Œظ…ط±ط§طھط¨ ظپط¶ط§غŒغŒ ظ…غŒâ€Œط³ط§ط²ظ†ط¯." />
        <ReadingComfort />
        <BadgirProgress label="ظ¾غŒط´ط±ظپطھ ط®ظˆط§ظ†ط¯ظ†" />
      </div>
    );
  },
};

export const Compare: S = {
  render: () => (
    <CompareSlider
      before={{ src: photo('#77593a'), alt: 'ظ†ظ…ط§غŒ ط¨ط§ط²ط³ط§ط²غŒâ€Œط´ط¯ظ‡', width: 900, height: 1200 }}
      after={{ src: photo('#2c4f5c'), alt: 'ظ†ظ…ط§غŒ ط§ظ…ط±ظˆط²', width: 900, height: 1200 }}
      labels={{ before: 'ط¨ط§ط²ط³ط§ط²غŒ', after: 'ط§ظ…ط±ظˆط²', slider: 'ظ…ظ‚ط§غŒط³ظ‡ظ” ط³ط§ط¨ظ‚ ظˆ ط§ظ…ط±ظˆط²' }}
    />
  ),
};

export const Layouts: S = {
  render: () => (
    <div style={{ display: 'grid', gap: 24 }}>
      <ChaharBaghGrid variant="four">
        {[1, 2, 3, 4].map((n) => (
          <div key={n} style={{ padding: 16, border: '1px solid var(--color-border-subtle)', background: 'var(--color-bg-surface1)' }}>ط¨ط§ط؛ {n}</div>
        ))}
      </ChaharBaghGrid>
      <HashtiTransition>
        <div style={{ padding: 24, border: '1px solid var(--color-border-accent)', background: 'var(--color-bg-surface1)' }}>ظˆط±ظˆط¯ ط§ط² ظ‡ط´طھغŒ</div>
      </HashtiTransition>
    </div>
  ),
};

export const Seals: S = {
  render: () => (
    <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
      <MaqamBadge state="verified" />
      <MaqamBadge state="draft" />
      <MaqamBadge state="unknown" />
      <MaqamBadge state="verified">ظ…ظ†ط¨ط¹ ط¯ط³طھâ€Œط§ظˆظ„</MaqamBadge>
    </div>
  ),
};

export const CarpetIndexStory: S = {
  name: 'Carpet index',
  render: () => (
    <CarpetIndex
      label="ظ†ظ‚ط´ظ‡ظ” ظ‚ط§ظ„غŒ ط¢ط«ط§ط±"
      items={[
        { id: 'a', label: 'طھط®طھ ط¬ظ…ط´غŒط¯', meta: 'ظپط§ط±ط³', href: '#a' },
        { id: 'b', label: 'ظ¾ط§ط³ط§ط±ع¯ط§ط¯', meta: 'ظپط§ط±ط³', href: '#b' },
        { id: 'c', label: 'ظ†ظ‚ط´ ط¬ظ‡ط§ظ†', meta: 'ط§طµظپظ‡ط§ظ†', href: '#c' },
        { id: 'd', label: 'ط¨غŒط³طھظˆظ†', meta: 'ع©ط±ظ…ط§ظ†ط´ط§ظ‡', href: '#d' },
        { id: 'e', label: 'ظ¾ط§ط±ط³غŒظ†', meta: 'ط®ظˆط²ط³طھط§ظ†', href: '#e' },
        { id: 'f', label: 'ع¯ظ†ط¨ط¯', meta: 'ط³ظ…ظ†ط§ظ†', href: '#f' },
        { id: 'g', label: 'ط¨ط§ط؛ ظ¾ط§ط±ط³غŒ', meta: 'ع©ط§ط´ط§ظ†', href: '#g' },
        { id: 'h', label: 'ط¬ظ†ع¯ظ„', meta: 'ع¯غŒظ„ط§ظ†', href: '#h' },
      ]}
    />
  ),
};

export const AudioStory: S = {
  name: 'Audio facade',
  render: () => <AudioFacade src="data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=" title="ط±ظˆط§غŒطھ طµظˆطھغŒ طھط®طھ ط¬ظ…ط´غŒط¯" playLabel="ظ¾ط®ط´ ط±ظˆط§غŒطھ" pauseLabel="طھظˆظ‚ظپ ط±ظˆط§غŒطھ" credit="ظ…ظ†ط¨ط¹: ط¢ط±ط´غŒظˆ ظ¾ط±ظˆعکظ‡" />,
};

export const PosterStory: S = {
  name: 'Poster maker',
  render: () => <PosterMaker titleText="ظ…غŒط±ط§ط« ظ¾ط§ط±ط³غŒ" verseText="ط¨ظ†غŒ ط¢ط¯ظ… ط§ط¹ط¶ط§غŒ غŒع© ظ¾غŒع©ط±ظ†ط¯" />,
};

export const CaravanBazaarSangab: S = {
  name: 'Caravan آ· Bazaar آ· Sangab',
  render: () => (
    <div style={{ display: 'grid', gap: 40 }}>
      <CaravanseraiCarousel
        label="ظ…ط³غŒط±ظ‡ط§غŒ ع©ط§ط±ظˆط§ظ†"
        prevLabel="ظ‚ط¨ظ„غŒ"
        nextLabel="ط¨ط¹ط¯غŒ"
        items={[
          { id: 'a', title: 'ط³ظ‡ ط±ظˆط² ط¯ط± طھط®طھ ط¬ظ…ط´غŒط¯', meta: 'ظپط§ط±ط³', body: 'ظ¾ظ„ع©ط§ظ† ط¢ظ¾ط§ط¯ط§ظ†ط§طŒ ط¯ط±ظˆط§ط²ظ‡ظ” ظ…ظ„ظ„ ظˆ ع©طھغŒط¨ظ‡â€Œظ‡ط§.', href: '#a' },
          { id: 'b', title: 'ظ†طµظپ ط¬ظ‡ط§ظ† ط¯ط± غŒع© ط±ظˆط²', meta: 'ط§طµظپظ‡ط§ظ†', body: 'ظ…غŒط¯ط§ظ† ظ†ظ‚ط´ ط¬ظ‡ط§ظ†طŒ ظ…ط³ط¬ط¯ ط´ط§ظ‡ ظˆ ظ¾ظ„ ط®ظˆط§ط¬ظˆ.', href: '#b' },
          { id: 'c', title: 'ط¨ط§ط¯ع¯غŒط±ظ‡ط§غŒ غŒط²ط¯', meta: 'غŒط²ط¯', body: 'ظ…ط¹ظ…ط§ط±غŒ ع©ظˆغŒط± ظˆ ظ‡ظ†ط± ط²ظ†ط¯ع¯غŒ ط¨ط§ ط¢ط¨.', href: '#c' },
          { id: 'd', title: 'ظ‚ظ†ط§طھ ظˆ ط¨ط§ط؛', meta: 'ع©ط§ط´ط§ظ†', body: 'ط¢ط¨طŒ ط³ط§غŒظ‡ ظˆ ط¨ط§ط؛ ط§غŒط±ط§ظ†غŒ.', href: '#d' },
        ]}
      />
      <BazaarSearch
        label="ط¬ط³طھâ€Œظˆط¬ظˆغŒ ط¢ط«ط§ط±"
        placeholder="ظ†ط§ظ… ط§ط«ط±طŒ ط´ظ‡ط± غŒط§ ط¯ظˆط±ظ‡â€¦"
        suggestions={[
          { id: 'p', label: 'طھط®طھ ط¬ظ…ط´غŒط¯', meta: 'ظپط§ط±ط³', href: '#persepolis', keywords: 'persepolis pars ظ‡ط®ط§ظ…ظ†ط´غŒ' },
          { id: 'n', label: 'ظ…غŒط¯ط§ظ† ظ†ظ‚ط´ ط¬ظ‡ط§ظ†', meta: 'ط§طµظپظ‡ط§ظ†', href: '#naqsh', keywords: 'isfahan طµظپظˆغŒ' },
          { id: 'y', label: 'ط¨ط§ط¯ع¯غŒط± ط¯ظˆظ„طھâ€Œط¢ط¨ط§ط¯', meta: 'غŒط²ط¯', href: '#badgir', keywords: 'yazd ظ‚ط§ط¬ط§ط±' },
        ]}
      />
      <SangabNewsletter heading="ط®ط¨ط±ظ†ط§ظ…ظ‡ظ” ظ…غŒط±ط§ط«" note="ظ…ط§ظ‡غŒ غŒع© ظ†ط§ظ…ظ‡ط› ط¨ط¯ظˆظ† ط±ط¯غŒط§ط¨غŒ ظˆ ط¨ط¯ظˆظ† طھط¨ظ„غŒط؛." emailLabel="ظ†ط´ط§ظ†غŒ ط±ط§غŒط§ظ†ط§ظ…ظ‡" placeholder="name@example.com" submitLabel="ط¹ط¶ظˆغŒطھ" />
    </div>
  ),
};


