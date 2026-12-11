'use client';

import { useId, useState } from 'react';
import type { CSSProperties } from 'react';
import { localizeDigits } from '@persiana/shared-utils';

/**
 * Design Studio 2.0 — a review-only surface for the next visual layer:
 * six "light signatures" (palette + halo + reflection), four logo directions
 * and three light recipes. Pure CSS/React, no new dependency.
 *
 * All colours are local CSS variables on the stage so a card can preview a
 * palette without touching the page theme (ADR-0003 stays intact).
 */

export interface StudioImage {
  id: string;
  src: string;
  thumb: string;
  title: string;
  category: string;
}

interface LightSignature {
  id: string;
  fa: string;
  en: string;
  noteFa: string;
  noteEn: string;
  accent: string;
  accent2: string;
  bg: string;
  ink: string;
  halo: string;
}

const SIGNATURES: LightSignature[] = [
  {
    id: 'mithra-dawn',
    fa: 'سپیدهٔ مهر',
    en: 'Mithra Dawn',
    noteFa: 'طلای گرم، هالهٔ کهربایی و انعکاس مسی؛ برای قهرمانِ صفحهٔ اصلی.',
    noteEn: 'Warm gold, amber bloom and a copper reflection; made for the hero.',
    accent: 'var(--persiana-ds-57)',
    accent2: 'var(--persiana-ds-107)',
    bg: 'var(--persiana-ds-62)',
    ink: 'var(--persiana-ds-108)',
    halo: 'var(--persiana-ds-101)',
  },
  {
    id: 'lapis-night',
    fa: 'شبِ لاجورد',
    en: 'Lapis Night',
    noteFa: 'لاجورد عمیق با هالهٔ آبی برقی و لبهٔ نقره‌ای؛ شبِ آرامگاه کوروش.',
    noteEn: 'Deep lapis with an electric-blue bloom and silver rim; Cyrus at night.',
    accent: 'var(--persiana-ds-109)',
    accent2: 'var(--persiana-ds-110)',
    bg: 'var(--persiana-ds-61)',
    ink: 'var(--persiana-ds-111)',
    halo: 'var(--persiana-ds-102)',
  },
  {
    id: 'firoozeh-dome',
    fa: 'گنبد فیروزه',
    en: 'Turquoise Dome',
    noteFa: 'فیروزهٔ اصفهان، هالهٔ آبی‌سبز و بازتاب شیشه‌ای؛ برای کاشی و گنبد.',
    noteEn: 'Isfahan turquoise, aqua bloom and a glassy reflection; for tile and dome.',
    accent: 'var(--persiana-ds-67)',
    accent2: 'var(--persiana-ds-112)',
    bg: 'var(--persiana-ds-113)',
    ink: 'var(--persiana-ds-114)',
    halo: 'var(--persiana-ds-103)',
  },
  {
    id: 'saffron-dusk',
    fa: 'غروب زعفران',
    en: 'Saffron Dusk',
    noteFa: 'زعفران و گل‌سرخ، هالهٔ مرجانی؛ گرم و احساسی برای روایت‌ها.',
    noteEn: 'Saffron and rose, coral bloom; warm and emotional for stories.',
    accent: 'var(--persiana-ds-115)',
    accent2: 'var(--persiana-ds-116)',
    bg: 'var(--persiana-ds-117)',
    ink: 'var(--persiana-ds-118)',
    halo: 'var(--persiana-ds-104)',
  },
  {
    id: 'garden-emerald',
    fa: 'باغِ زمرد',
    en: 'Garden Emerald',
    noteFa: 'سبز باغ ایرانی با هالهٔ نعنایی و طلای ملایم؛ برای طبیعت و آب.',
    noteEn: 'Persian-garden green with a mint bloom and soft gold; nature and water.',
    accent: 'var(--persiana-ds-119)',
    accent2: 'var(--persiana-ds-120)',
    bg: 'var(--persiana-ds-121)',
    ink: 'var(--persiana-ds-122)',
    halo: 'var(--persiana-ds-105)',
  },
  {
    id: 'rose-mirror',
    fa: 'آینهٔ گل‌سرخ',
    en: 'Rose Mirror',
    noteFa: 'رزگلد و مروارید، هالهٔ صورتی و انعکاس آینه‌ای؛ برای جزئیات و جواهر.',
    noteEn: 'Rose gold and pearl, pink bloom and mirror reflection; detail and jewel.',
    accent: 'var(--persiana-ds-123)',
    accent2: 'var(--persiana-ds-124)',
    bg: 'var(--persiana-ds-125)',
    ink: 'var(--persiana-ds-126)',
    halo: 'var(--persiana-ds-106)',
  },
];

const LOGOS = [
  {
    id: 'faravahar',
    fa: 'فروهر',
    en: 'Faravahar',
    noteFa: 'نشانِ برگزیده: فروهرِ بالدار با حلقهٔ پادشاهی و دُمِ سه‌پر؛ شکوهِ هخامنشی در یک نشان.',
    noteEn: 'The chosen mark: the winged Faravahar with the ring of kingship and a three-plume tail.',
  },
  {
    id: 'iwan',
    fa: 'ایوانِ پ (پیشین)',
    en: 'Iwan P (previous)',
    noteFa: 'طاقِ هلالی و ساقهٔ «پ» در یک نشانِ واحد؛ نشانِ پیشینِ پروژه.',
    noteEn: 'A pointed arch and the stem of “P” fused into one mark; the project’s previous mark.',
  },
  {
    id: 'lotus',
    fa: 'نیلوفرِ هشت‌پر',
    en: 'Eight-Petal Lotus',
    noteFa: 'هشت‌پرِ متقارن با هستهٔ خورشید؛ تزئینِ ایرانی در کمترین خط.',
    noteEn: 'An eight-fold lotus around a sun core; Persian ornament in the fewest strokes.',
  },
  {
    id: 'wing',
    fa: 'بالِ هخامنشی',
    en: 'Achaemenid Wing',
    noteFa: 'بالِ انتزاعی و قرصِ خورشید؛ شکوهِ نقش‌برجسته در سه خط.',
    noteEn: 'An abstract wing and sun disc; relief grandeur in three strokes.',
  },
  {
    id: 'muqarnas',
    fa: 'مقرنسِ پله‌ای',
    en: 'Muqarnas Step',
    noteFa: 'پله‌های مقرنس که حرف P را می‌سازند؛ هندسهٔ اسلامیِ مدرن.',
    noteEn: 'Muqarnas steps that build a P; modern Islamic geometry.',
  },
] as const;

export function Mark({ id }: { id: (typeof LOGOS)[number]['id'] }) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  if (id === 'faravahar') {
    const feather = `fvF-${uid}`;
    const wing = `fvW-${uid}`;
    const wingUse = [
      'rotate(-34) scale(.72)',
      'rotate(-26) scale(.82)',
      'rotate(-18) scale(.92)',
      'rotate(-10) scale(1)',
      'rotate(-2) scale(.96)',
      'translate(2 8) rotate(8) scale(.84)',
      'translate(3 9) rotate(0) scale(.78)',
      'translate(4 16) rotate(16) scale(.66)',
    ];
    return (
      <svg viewBox="0 0 128 128" className="ds2-svg" role="img" aria-hidden="true">
        <defs>
          <path id={feather} d="M0 0C13-8 31-13 49-10 39-2 18 5 0 0Z" />
          <g id={wing}>
            <g transform="translate(62 46)">
              {wingUse.map((tr) => (
                <use key={tr} href={`#${feather}`} transform={tr} />
              ))}
            </g>
          </g>
        </defs>
        <g fill="none" stroke="currentColor" strokeWidth="0.7" strokeLinejoin="round">
          <circle cx="64" cy="45" r="52" fill="currentColor" stroke="none" fillOpacity="0.1" />
          <circle cx="64" cy="30" r="18" strokeOpacity="0.42" strokeWidth="1.4" />
          <circle cx="64" cy="30" r="13" strokeOpacity="0.22" strokeWidth="0.8" />
          <g fill="currentColor">
            <use href={`#${wing}`} />
            <use href={`#${wing}`} transform="translate(128 0) scale(-1 1)" />
          </g>
          <path d="M54 27 55 11 64 20 73 11 74 27Z" fill="currentColor" />
          <circle cx="64" cy="9" r="1.8" fill="currentColor" stroke="none" />
          <circle cx="64" cy="30" r="7.4" fill="currentColor" />
          <path d="M57 38C53 46 55 55 60 64H68C73 55 75 46 71 38C68 41 60 41 57 38Z" fill="currentColor" />
          <path d="M56 43C49 48 49 57 58 56M72 43C79 48 79 57 70 56" strokeWidth="2.2" strokeLinecap="round" />
          <circle cx="64" cy="54" r="5.4" strokeWidth="2.4" />
          <g fill="currentColor">
            <path d="M62 62C57 74 55 87 59 101C63 92 65 78 65 66Z" />
            <path d="M64 63C64 76 64 90 64 104C66 90 66 76 66 63Z" />
            <path d="M66 62C71 74 73 87 69 101C65 92 63 78 63 66Z" />
          </g>
        </g>
      </svg>
    );
  }
  if (id === 'iwan') {
    return (
      <svg viewBox="0 0 120 120" className="ds2-svg" role="img" aria-hidden="true">
        <path d="M60 14c16 14 24 27 24 43v49H36V57c0-16 8-29 24-43Z" />
        <path d="M60 40c7 7 11 13 11 20v34" />
        <circle cx="60" cy="30" r="4.5" />
        <path d="M46 106V72h14" />
      </svg>
    );
  }
  if (id === 'lotus') {
    return (
      <svg viewBox="0 0 120 120" className="ds2-svg" role="img" aria-hidden="true">
        {Array.from({ length: 8 }).map((_, i) => (
          <ellipse key={i} cx="60" cy="34" rx="7" ry="20" transform={`rotate(${i * 45} 60 60)`} />
        ))}
        <circle cx="60" cy="60" r="9" />
      </svg>
    );
  }
  if (id === 'wing') {
    return (
      <svg viewBox="0 0 120 120" className="ds2-svg" role="img" aria-hidden="true">
        <circle cx="60" cy="50" r="9" />
        <path d="M51 43C39 36 26 36 14 44c12 5 25 5 37 1" />
        <path d="M69 43c12-7 25-7 37 1-12 5-25 5-37 1" />
        <path d="M49 55c-12-5-23-4-33 3 11 5 23 5 33 1" />
        <path d="M71 55c12-5 23-4 33 3-11 5-23 5-33 1" />
        <path d="M54 62l6 20 6-20" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 120 120" className="ds2-svg" role="img" aria-hidden="true">
      <path d="M34 104V40h22c16 0 26 9 26 24s-10 24-26 24H46" />
      <path d="M34 64h12M34 80h10M34 96h10M46 40v64" opacity=".55" />
      <path d="M28 34h30M24 28h38" opacity=".45" />
    </svg>
  );
}

export function DesignStudio({ locale, images }: { locale: string; images: StudioImage[] }) {
  const fa = locale === 'fa';
  const t = {
    overline: fa ? 'استودیوی طراحی ۲٫۰' : 'Design Studio 2.0',
    title: fa ? 'امضای نور، پالت و نشان' : 'Light, palette and mark',
    lead: fa
      ? 'شش امضای نوری، چهار جهتِ نشان و سه دستورِ نور؛ همه زنده و قابل مقایسه. یک امضا را انتخاب کنید تا روی صحنهٔ بزرگ اعمال شود.'
      : 'Six light signatures, four logo directions and three light recipes — live and comparable. Pick a signature to apply it to the large stage.',
    signatures: fa ? 'امضاهای نوری' : 'Light signatures',
    stage: fa ? 'صحنهٔ زنده' : 'Live stage',
    logos: fa ? 'جهت‌های نشان' : 'Mark directions',
    recipes: fa ? 'دستورهای نور' : 'Light recipes',
    glow: fa ? 'شدت هاله' : 'Halo intensity',
    reflection: fa ? 'انعکاس' : 'Reflection',
    halo: fa ? 'هاله' : 'Halo',
    grain: fa ? 'دانه' : 'Grain',
    prev: fa ? 'تصویر قبلی' : 'Previous image',
    next: fa ? 'تصویر بعدی' : 'Next image',
    pickLogo: fa ? 'انتخاب' : 'Pick',
    selected: fa ? 'انتخاب‌شده' : 'Selected',
  };
  const [sig, setSig] = useState(0);
  const [img, setImg] = useState(0);
  const [glow, setGlow] = useState(62);
  const [halo, setHalo] = useState(true);
  const [reflect, setReflect] = useState(true);
  const [grain, setGrain] = useState(true);
  const [logo, setLogo] = useState(0);
  const active = SIGNATURES[sig] as LightSignature;
  const shot = images.length ? images[((img % images.length) + images.length) % images.length] : null;

  const vars = {
    '--ds-accent': active.accent,
    '--ds-accent2': active.accent2,
    '--ds-bg': active.bg,
    '--ds-ink': active.ink,
    '--ds-halo': active.halo,
    '--ds-glow': String(glow / 100),
  } as CSSProperties;

  return (
    <section className="ds2" style={vars} aria-labelledby="ds2-title">
      <header className="ds2-head">
        <span className="ds2-overline">{t.overline}</span>
        <h2 id="ds2-title" className="t-h2">
          {t.title}
        </h2>
        <p className="ds2-lead">{t.lead}</p>
      </header>

      <h3 className="ds2-sub">{t.signatures}</h3>
      <ul className="ds2-grid" role="list">
        {SIGNATURES.map((s, i) => (
          <li key={s.id}>
            <button
              type="button"
              className={`ds2-card${i === sig ? ' is-on' : ''}`}
              aria-pressed={i === sig}
              onClick={() => setSig(i)}
              style={
                {
                  '--ds-accent': s.accent,
                  '--ds-accent2': s.accent2,
                  '--ds-bg': s.bg,
                  '--ds-ink': s.ink,
                  '--ds-halo': s.halo,
                } as CSSProperties
              }
            >
              <span className="ds2-mini" aria-hidden="true">
                <span className="ds2-mini-halo" />
                {images.length ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={(images[i % images.length] as StudioImage).thumb}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    width={240}
                    height={150}
                  />
                ) : null}
                <span className="ds2-mini-rim" />
                <span className="ds2-mini-reflect" />
              </span>
              <span className="ds2-card-body">
                <span className="ds2-name">{fa ? s.fa : s.en}</span>
                <span className="ds2-note">{fa ? s.noteFa : s.noteEn}</span>
                <span className="ds2-chips" aria-hidden="true">
                  <i style={{ background: s.accent }} />
                  <i style={{ background: s.accent2 }} />
                  <i style={{ background: s.bg }} />
                  <i style={{ background: s.ink }} />
                </span>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="ds2-sub">{t.stage}</h3>
      <div className="ds2-stage">
        <div className={`ds2-stage-frame${reflect ? ' has-reflect' : ''}${halo ? ' has-halo' : ''}${grain ? ' has-grain' : ''}`}>
          <span className="ds2-stage-halo" aria-hidden="true" />
          {shot ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img src={shot.src} alt={shot.title} width={1600} height={900} decoding="async" />
          ) : null}
          <span className="ds2-stage-rim" aria-hidden="true" />
          <span className="ds2-stage-glint" aria-hidden="true" />
          <span className="ds2-stage-grain" aria-hidden="true" />
          <span className="ds2-stage-cap">
            <span className="ds2-stage-kicker">{shot?.category ?? '—'}</span>
            <strong>{shot?.title ?? '—'}</strong>
          </span>
        </div>
        <div className="ds2-stage-side">
          <span className="ds2-stage-badge">{fa ? active.fa : active.en}</span>
          <p className="ds2-stage-note">{fa ? active.noteFa : active.noteEn}</p>
          <div className="ds2-controls">
            <button type="button" className="ds2-nav" onClick={() => setImg((v) => v - 1)} aria-label={t.prev}>
              ‹
            </button>
            <span className="ds2-count">
              {localizeDigits(String(((img % (images.length || 1)) + (images.length || 1)) % (images.length || 1) + 1).padStart(2, '0'), fa ? 'fa' : 'en')}
              {' / '}
              {localizeDigits(String(images.length).padStart(2, '0'), fa ? 'fa' : 'en')}
            </span>
            <button type="button" className="ds2-nav" onClick={() => setImg((v) => v + 1)} aria-label={t.next}>
              ›
            </button>
          </div>
          <label className="ds2-range">
            <span>{t.glow}</span>
            <input type="range" min={0} max={100} value={glow} onChange={(e) => setGlow(Number(e.target.value))} />
          </label>
          <div className="ds2-toggles">
            <button type="button" className={`ds2-toggle${halo ? ' is-on' : ''}`} aria-pressed={halo} onClick={() => setHalo((v) => !v)}>
              {t.halo}
            </button>
            <button type="button" className={`ds2-toggle${reflect ? ' is-on' : ''}`} aria-pressed={reflect} onClick={() => setReflect((v) => !v)}>
              {t.reflection}
            </button>
            <button type="button" className={`ds2-toggle${grain ? ' is-on' : ''}`} aria-pressed={grain} onClick={() => setGrain((v) => !v)}>
              {t.grain}
            </button>
          </div>
        </div>
      </div>

      <h3 className="ds2-sub">{t.logos}</h3>
      <ul className="ds2-logos" role="list">
        {LOGOS.map((l, i) => (
          <li key={l.id}>
            <button
              type="button"
              className={`ds2-logo-card${i === logo ? ' is-on' : ''}`}
              aria-pressed={i === logo}
              onClick={() => setLogo(i)}
            >
              <span className="ds2-logo-stage">
                <span className="ds2-logo-halo" aria-hidden="true" />
                <span className="ds2-mark">
                  <Mark id={l.id} />
                </span>
              </span>
              <span className="ds2-logo-name">{fa ? l.fa : l.en}</span>
              <span className="ds2-logo-note">{fa ? l.noteFa : l.noteEn}</span>
              <span className="ds2-logo-tag">{i === logo ? t.selected : t.pickLogo}</span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="ds2-sub">{t.recipes}</h3>
      <ul className="ds2-recipes" role="list">
        <li className="ds2-recipe">
          <span className="ds2-orb ds2-orb--bloom" aria-hidden="true" />
          <strong>{fa ? 'هالهٔ نرم' : 'Soft bloom'}</strong>
          <span>{fa ? 'دو گرادیان شعاعی + blur؛ عمق بدون شلوغی.' : 'Two radial gradients + blur; depth without noise.'}</span>
        </li>
        <li className="ds2-recipe">
          <span className="ds2-orb ds2-orb--rim" aria-hidden="true" />
          <strong>{fa ? 'نورِ لبه' : 'Rim light'}</strong>
          <span>{fa ? 'حلقهٔ گرادیانی و inset-shadow؛ جداسازی از پس‌زمینه.' : 'A gradient ring and inset shadow; separation from the ground.'}</span>
        </li>
        <li className="ds2-recipe">
          <span className="ds2-orb ds2-orb--spec" aria-hidden="true" />
          <strong>{fa ? 'بازتاب آینه‌ای' : 'Specular reflection'}</strong>
          <span>{fa ? 'box-reflect + ماسک محو؛ کفِ صحنه زنده می‌شود.' : 'box-reflect + fade mask; the floor comes alive.'}</span>
        </li>
      </ul>
    </section>
  );
}
