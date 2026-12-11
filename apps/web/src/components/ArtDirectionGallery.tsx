'use client';

import { useEffect, useRef, useState } from 'react';
import { Mark, type StudioImage } from './DesignStudio';

/**
 * Art Direction Gallery — eight miniature homepage directions and a brand
 * lockup sheet. Review-only, pure CSS, no new dependency. Every mockup is
 * built from the same DOM; the `adg-shot--*` modifier does the art direction.
 */

interface Direction {
  id: string;
  fa: string;
  en: string;
  noteFa: string;
  noteEn: string;
  kicker: string;
  titleFa: string;
  titleEn: string;
  subFa: string;
  subEn: string;
}

const DIRECTIONS: Direction[] = [
  {
    id: 'cinema',
    fa: 'سینمای آپادانا',
    en: 'Apadana Cinema',
    noteFa: 'تصویر تمام‌عرض، عنوان بزرگ پایین‌راست، خط طلایی و مهر مدور. برای قهرمانِ خانه.',
    noteEn: 'Full-bleed image, oversized title at the lower corner, gold rule and a round seal. The home hero.',
    kicker: 'PERSEPOLIS',
    titleFa: 'تخت جمشید زیر آسمان',
    titleEn: 'Persepolis under the sky',
    subFa: 'ستون‌های آپادانا، نقش‌برجسته‌ها و نورِ غروب.',
    subEn: 'Apadana columns, reliefs and the last light.',
  },
  {
    id: 'split',
    fa: 'باغ چهاربخش',
    en: 'Chahar Bagh Split',
    noteFa: 'نیمهٔ روشنِ کاغذی در برابر تصویر؛ تایپوگرافی تحریری و چهار خط باغ. برای مجله و اثر.',
    noteEn: 'A paper-light half against the image; editorial type and four garden rules. For journal and work pages.',
    kicker: 'PERSIAN GARDEN',
    titleFa: 'باغ ایرانی، چهار بخش',
    titleEn: 'The Persian garden, four quarters',
    subFa: 'آب، درخت، دیوار و سایه؛ هندسهٔ بهشت.',
    subEn: 'Water, tree, wall and shade; the geometry of paradise.',
  },
  {
    id: 'lapis',
    fa: 'شب لاجورد',
    en: 'Lapis Nocturne',
    noteFa: 'قابِ طاقی، آسمان لاجوردی و عنوانِ وسط‌چین. برای شب‌های آرامگاه و روایت‌ها.',
    noteEn: 'An arched frame, lapis sky and a centred title. For tombs at night and stories.',
    kicker: 'PASARGADAE',
    titleFa: 'شبِ آرامگاه کوروش',
    titleEn: 'Cyrus at night',
    subFa: 'سکوتِ دشت مرغاب زیر ستاره‌ها.',
    subEn: 'The silence of the Marvdasht plain under stars.',
  },
  {
    id: 'muqarnas',
    fa: 'مقرنس تحریری',
    en: 'Muqarnas Editorial',
    noteFa: 'کاغذ روشن، عنوانِ بزرگ و سه بلوک پله‌ای؛ معماری به‌مثابهٔ صفحه‌آرایی.',
    noteEn: 'Light paper, a large title and three stepped blocks; architecture as page layout.',
    kicker: 'ARCHITECTURE',
    titleFa: 'هندسهٔ آسمان',
    titleEn: 'Geometry of the sky',
    subFa: 'از مقرنس تا گنبد؛ فرمی که نور را می‌شکند.',
    subEn: 'From muqarnas to dome; a form that breaks the light.',
  },
  {
    id: 'caravan',
    fa: 'کاروانسرای افقی',
    en: 'Caravan Scroll',
    noteFa: 'نوار افقی سه تصویر با خطِ مسیر؛ برای گالری، سفر و مجموعه‌های روایی.',
    noteEn: 'A horizontal three-image strip with a route line; for gallery, travel and series.',
    kicker: 'THE LONG ROAD',
    titleFa: 'راهِ کاروان',
    titleEn: 'The caravan road',
    subFa: 'از بیستون تا اصفهان؛ سه ایستگاه، یک روایت.',
    subEn: 'From Bisotun to Isfahan; three stops, one story.',
  },
  {
    id: 'mirror',
    fa: 'تالار آینه',
    en: 'Mirror Hall',
    noteFa: 'تقارن کامل، مهرِ مرکزی و بازتابِ کف؛ برای صفحهٔ درباره و هویت.',
    noteEn: 'Full symmetry, a central seal and a floor reflection; for about and identity.',
    kicker: 'PERSIANA',
    titleFa: 'تالار آینه',
    titleEn: 'The mirror hall',
    subFa: 'نوری که از هزار قطعه بازمی‌گردد.',
    subEn: 'Light returning from a thousand pieces.',
  },
  {
    id: 'kashi',
    fa: 'کاشی‌چین',
    en: 'Kashi Grid',
    noteFa: 'چهار کاشیِ تصویری و عنوانِ روی شیشه؛ برای گالری و معماری.',
    noteEn: 'Four image tiles and a glass title; for gallery and architecture.',
    kicker: 'ISFAHAN',
    titleFa: 'کاشیِ فیروزه',
    titleEn: 'Turquoise tile',
    subFa: 'رنگِ آسمان، در آجرِ لعاب‌دار.',
    subEn: 'The colour of sky, in glazed brick.',
  },
  {
    id: 'seal',
    fa: 'مهر مینیمال',
    en: 'Minimal Seal',
    noteFa: 'سکوت، سفیدِ کاغذ، یک مهر و یک نوار تصویر؛ برای صفحهٔ ۴۰۴ و مناسبت‌ها.',
    noteEn: 'Silence, paper white, one seal and an image band; for 404 and occasions.',
    kicker: 'PERSIANA',
    titleFa: 'میراث پارسی',
    titleEn: 'Persian heritage',
    subFa: 'ده اثر، ده روایت، یک حافظه.',
    subEn: 'Ten works, ten stories, one memory.',
  },
];

const MARK_IDS = ['faravahar', 'iwan', 'lotus', 'wing', 'muqarnas'] as const;

function Shot({
  d,
  images,
  index,
  fa,
  large,
}: {
  d: Direction;
  images: StudioImage[];
  index: number;
  fa: boolean;
  large?: boolean;
}) {
  const photo = (k: number) => (images.length ? (images[(index + k) % images.length] as StudioImage) : null);
  return (
    <span className={`adg-shot adg-shot--${d.id}`} dir={fa ? 'rtl' : 'ltr'}>
      <span className="adg-bg" aria-hidden="true" />
      {[0, 1, 2, 3].map((k) => {
        const image = photo(k);
        return image ? (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={k}
            className={`adg-photo adg-photo--${k + 1}`}
            src={large ? image.src : image.thumb}
            alt=""
            loading={large ? 'eager' : 'lazy'}
            decoding="async"
          />
        ) : null;
      })}
      <span className="adg-veil" aria-hidden="true" />
      <span className="adg-top">
        <b className="adg-logo">PERSIANA</b>
        <span className="adg-links" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      </span>
      <span className="adg-copy">
        <small className="adg-kicker">{d.kicker}</small>
        <strong className="adg-title">{fa ? d.titleFa : d.titleEn}</strong>
        <span className="adg-rule" aria-hidden="true" />
        <em className="adg-subtitle">{fa ? d.subFa : d.subEn}</em>
      </span>
      <span className="adg-cta">{fa ? 'کاوش' : 'Explore'}</span>
      <span className="adg-orn" aria-hidden="true">
        {d.id === 'seal' || d.id === 'mirror' ? (
          <span className="adg-orn-mark">
            <Mark id="faravahar" />
          </span>
        ) : null}
      </span>
    </span>
  );
}

export function ArtDirectionGallery({ locale, images }: { locale: string; images: StudioImage[] }) {
  const fa = locale === 'fa';
  const t = {
    overline: fa ? 'گالری جهت‌های هنری' : 'Art direction gallery',
    title: fa ? 'هشت جهت، هشت حال‌وهوا' : 'Eight directions, eight moods',
    lead: fa
      ? 'هر کارت یک مینیاتور از صفحهٔ اصلی است: چیدمان، نور، تایپ و نسبت تصویر. روی هر کارت بزنید تا بزرگ ببینید.'
      : 'Each card is a miniature homepage: layout, light, type and image ratio. Open any card to see it large.',
    brand: fa ? 'قفل‌اِپ، مهر و فاوآیکون' : 'Lockups, seal and favicon',
    brandLead: fa
      ? 'یک نشان، سه قفل‌اِپ و چهار اندازهٔ فاوآیکون؛ روی نشان‌ها بزنید تا کل برگه عوض شود.'
      : 'One mark, three lockups and four favicon sizes; pick a mark to redraw the whole sheet.',
    close: fa ? 'بستن' : 'Close',
    open: fa ? 'بزرگ‌نمایی' : 'Open',
    dark: fa ? 'روی تیره' : 'On dark',
    light: fa ? 'روی روشن' : 'On light',
    mono: fa ? 'تک‌رنگ' : 'Monochrome',
    horizontal: fa ? 'افقی' : 'Horizontal',
    stacked: fa ? 'عمودی' : 'Stacked',
    seal: fa ? 'مهر' : 'Seal',
    favicons: fa ? 'فاوآیکون' : 'Favicons',
  };
  const [openId, setOpenId] = useState<string | null>(null);
  const [mark, setMark] = useState<(typeof MARK_IDS)[number]>('faravahar');
  const closeRef = useRef<HTMLButtonElement>(null);
  const active = DIRECTIONS.find((d) => d.id === openId) ?? null;

  useEffect(() => {
    if (!openId) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpenId(null);
    };
    const previous = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    closeRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previous;
    };
  }, [openId]);

  return (
    <section className="adg" aria-labelledby="adg-title">
      <header className="adg-head">
        <span className="adg-overline">{t.overline}</span>
        <h2 id="adg-title" className="t-h2">
          {t.title}
        </h2>
        <p className="adg-lead">{t.lead}</p>
      </header>

      <ul className="adg-grid" role="list">
        {DIRECTIONS.map((d, i) => (
          <li key={d.id}>
            <button
              type="button"
              className="adg-card"
              onClick={() => setOpenId(d.id)}
              aria-haspopup="dialog"
            >
              <span className="adg-preview">
                <Shot d={d} images={images} index={i} fa={fa} />
                <span className="adg-open" aria-hidden="true">
                  +
                </span>
              </span>
              <span className="adg-meta">
                <strong>{fa ? d.fa : d.en}</strong>
                <small>{fa ? d.noteFa : d.noteEn}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="adg-sub">{t.brand}</h3>
      <p className="adg-lead adg-lead--tight">{t.brandLead}</p>

      <div className="bs">
        <div className="bs-marks" role="group" aria-label={fa ? 'انتخاب نشان' : 'Choose a mark'}>
          {MARK_IDS.map((id) => (
            <button
              key={id}
              type="button"
              className={`bs-mark-btn${mark === id ? ' is-on' : ''}`}
              aria-pressed={mark === id}
              onClick={() => setMark(id)}
            >
              <span className="bs-mark-btn-inner">
                <Mark id={id} />
              </span>
              <span>{id}</span>
            </button>
          ))}
        </div>

        <div className="bs-tiles">
          <div className="bs-tile bs-tile--dark">
            <span className="bs-tile-mark">
              <Mark id={mark} />
            </span>
            <span className="bs-tile-word">PERSIANA</span>
            <span className="bs-tile-cap">{t.dark}</span>
          </div>
          <div className="bs-tile bs-tile--light">
            <span className="bs-tile-mark">
              <Mark id={mark} />
            </span>
            <span className="bs-tile-word">PERSIANA</span>
            <span className="bs-tile-cap">{t.light}</span>
          </div>
          <div className="bs-tile bs-tile--mono">
            <span className="bs-tile-mark">
              <Mark id={mark} />
            </span>
            <span className="bs-tile-word">PERSIANA</span>
            <span className="bs-tile-cap">{t.mono}</span>
          </div>
        </div>

        <div className="bs-lockups">
          <div className="bs-lockup">
            <span className="bs-symbol">
              <Mark id={mark} />
            </span>
            <span className="bs-word">
              PERSIANA
              <small>{fa ? 'میراث پارسی' : 'Persian Heritage'}</small>
            </span>
            <span className="bs-tag">{t.horizontal}</span>
          </div>
          <div className="bs-lockup bs-lockup--stacked">
            <span className="bs-symbol">
              <Mark id={mark} />
            </span>
            <span className="bs-word">
              PERSIANA
              <small>{fa ? 'میراث پارسی' : 'Persian Heritage'}</small>
            </span>
            <span className="bs-tag">{t.stacked}</span>
          </div>
          <div className="bs-lockup bs-lockup--seal">
            <span className="bs-seal">
              <Mark id={mark} />
            </span>
            <span className="bs-seal-text">PERSIANA · {fa ? 'میراث پارسی' : 'PERSIAN HERITAGE'}</span>
            <span className="bs-tag">{t.seal}</span>
          </div>
        </div>

        <div className="bs-favicons">
          <span className="bs-fav-label">{t.favicons}</span>
          {[16, 32, 48, 180].map((size) => (
            <span key={size} className={`bs-fav bs-fav--${size}`}>
              <span className="bs-fav-mark">
                <Mark id={mark} />
              </span>
              <span className="bs-fav-size" dir="ltr">
                {size}
              </span>
            </span>
          ))}
        </div>
      </div>

      {active ? (
        <div
          className="adg-modal"
          role="dialog"
          aria-modal="true"
          aria-labelledby="adg-modal-title"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setOpenId(null);
          }}
        >
          <div className="adg-modal-inner">
            <button ref={closeRef} type="button" className="adg-close" onClick={() => setOpenId(null)} aria-label={t.close}>
              ×
            </button>
            <div className="adg-modal-shot">
              <Shot d={active} images={images} index={DIRECTIONS.indexOf(active)} fa={fa} large />
            </div>
            <div className="adg-modal-meta">
              <h3 id="adg-modal-title">{fa ? active.fa : active.en}</h3>
              <p>{fa ? active.noteFa : active.noteEn}</p>
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
