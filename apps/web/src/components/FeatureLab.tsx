'use client';

import { Mark, type StudioImage } from './DesignStudio';
import { localizeDigits } from '@persiana/shared-utils';
import { Group6Demo } from './Group6Demo';
import { HaloCard } from '@persiana/ui/components/HaloCard';
import { LightFrame } from '@persiana/ui/components/LightFrame';
import { SpecularItem, SpecularStrip } from '@persiana/ui/components/SpecularStrip';
import { MaqamSwitcher } from './ds/MaqamSwitcher';
import { Timeline } from './ds/Timeline';
import { StatCard } from './ds/StatCard';
import { RestorationCompare } from './ds/RestorationCompare';
import { PullQuote, ReadingProgress, Seal } from './ds/Extras';

interface Idea {
  cat: string;
  fa: string;
  en: string;
}

const IDEAS: Idea[] = [
  { cat: 'نور', fa: 'شیشهٔ مات واقعی', en: 'True frosted glass' },
  { cat: 'نور', fa: 'لبهٔ طلایی متالیک', en: 'Metallic gold edge' },
  { cat: 'نور', fa: 'هالهٔ تنفسی', en: 'Breathing halo' },
  { cat: 'نور', fa: 'نور پنجره مورب', en: 'Diagonal window light' },
  { cat: 'نور', fa: 'بازتاب آب', en: 'Water reflection' },
  { cat: 'نور', fa: 'سایهٔ رنگی', en: 'Coloured shadow' },
  { cat: 'نور', fa: 'نور موضعی کارت', en: 'Cursor-reactive halo' },
  { cat: 'نور', fa: 'لبهٔ کاغذ برجسته', en: 'Embossed paper edge' },
  { cat: 'نور', fa: 'گرین آنالوگ', en: 'Analog film grain' },
  { cat: 'نور', fa: 'طلوع متحرک', en: 'Animated sunrise gradient' },
  { cat: 'تایپ', fa: 'متن ماسک‌شده با تصویر', en: 'Image-masked text' },
  { cat: 'تایپ', fa: 'اعداد فارسی جدولی', en: 'Tabular numerals' },
  { cat: 'تایپ', fa: 'تیتر متعادل', en: 'Balanced headings' },
  { cat: 'تایپ', fa: 'پاراگراف زیبا', en: 'Pretty paragraphs' },
  { cat: 'تایپ', fa: 'کشیدگی نمایشی', en: 'Variable font stretch' },
  { cat: 'تایپ', fa: 'حرف اول بزرگ', en: 'Drop cap' },
  { cat: 'تایپ', fa: 'شمارهٔ فصل', en: 'Chapter numbering' },
  { cat: 'تایپ', fa: 'زیرخط طلایی لغزان', en: 'Sliding gold underline' },
  { cat: 'چیدمان', fa: 'ریتم ۸ پیکسلی سیال', en: 'Fluid 8pt rhythm' },
  { cat: 'چیدمان', fa: 'شبکهٔ نامتقارن ۵/۷', en: 'Asymmetric 5/7 grid' },
  { cat: 'چیدمان', fa: 'برچسب عمودی بخش', en: 'Vertical section label' },
  { cat: 'چیدمان', fa: 'کارت‌های پلکانی', en: 'Stepped cards' },
  { cat: 'چیدمان', fa: 'هیروی سه‌لایه', en: 'Three-layer hero' },
  { cat: 'چیدمان', fa: 'ریل گالری', en: 'Scroll-snap rail' },
  { cat: 'چیدمان', fa: 'خط زمان چسبان', en: 'Sticky timeline' },
  { cat: 'چیدمان', fa: 'فوتر افق', en: 'Cropped horizon footer' },
  { cat: 'چیدمان', fa: '۴۰۴ کاروان', en: 'Caravan 404' },
  { cat: 'چیدمان', fa: 'نقشهٔ خوشه‌ای', en: 'Clustered map' },
  { cat: 'تعامل', fa: 'کرسر حلقه‌ای', en: 'Ring cursor' },
  { cat: 'تعامل', fa: 'هوور مغناطیسی', en: 'Magnetic hover' },
  { cat: 'تعامل', fa: 'موج کلیک', en: 'Click ripple' },
  { cat: 'تعامل', fa: 'نوار پیشرفت طلایی', en: 'Gold scroll progress' },
  { cat: 'تعامل', fa: 'لنگر نرم', en: 'Smooth anchors' },
  { cat: 'تعامل', fa: 'پیش‌بارگذاری هوشمند', en: 'Prefetch on hover' },
  { cat: 'تعامل', fa: 'میان‌بر کلید', en: 'Keyboard shortcuts' },
  { cat: 'تعامل', fa: 'حالت مطالعه', en: 'Reading comfort' },
  { cat: 'اعتماد', fa: 'کارت منبع', en: 'Source card' },
  { cat: 'اعتماد', fa: 'نشانهٔ بازبینی', en: 'Reviewed-on badge' },
  { cat: 'اعتماد', fa: 'لایسنس در فوتر تصویر', en: 'Licence in image footer' },
  { cat: 'اعتماد', fa: 'روایت صوتی', en: 'Audio narration' },
  { cat: 'اعتماد', fa: 'واژه‌نامه', en: 'Glossary' },
  { cat: 'اعتماد', fa: 'صفحهٔ روش‌شناسی', en: 'Methodology page' },
  { cat: 'اعتماد', fa: 'حالت پیش‌نویس', en: 'Draft mode' },
  { cat: 'عملکرد', fa: 'بودجهٔ باندل', en: 'Bundle budget' },
  { cat: 'عملکرد', fa: 'Lighthouse CI', en: 'Lighthouse CI' },
  { cat: 'عملکرد', fa: 'axe روی همهٔ صفحات', en: 'axe on every page' },
  { cat: 'عملکرد', fa: 'رگرسیون بصری', en: 'Visual regression' },
  { cat: 'عملکرد', fa: 'کنتراست خودکار', en: 'Auto contrast test' },
  { cat: 'عملکرد', fa: 'content-visibility', en: 'content-visibility' },
  { cat: 'عملکرد', fa: 'RUM سبک', en: 'Light RUM' },
  { cat: 'هویت', fa: 'مهر موم', en: 'Wax seal' },
  { cat: 'هویت', fa: 'الگوی کاشی', en: 'Tile pattern' },
  { cat: 'هویت', fa: 'ست آیکون خطی', en: 'Line icon set' },
  { cat: 'هویت', fa: 'OG دوزبانه', en: 'Bilingual OG' },
  { cat: 'هویت', fa: 'راهنمای برند', en: 'Brand guide' },
];

const TIMELINE_FA = [
  { year: '۵۵۰', title: 'تخت جمشید', body: 'پایتخت هخامنشیان و سکوی ستوندار آپادانا.' },
  { year: '۵۲۲', title: 'نقش رستم', body: 'نشان کوروش بزرگ و بال‌دار روی سنگ.' },
  { year: '۵۱۸', title: 'پاسارگاد', body: 'آرامگاه کوروش بزرگ و باغ‌های چهاربخش.' },
  { year: '۴۸۶', title: 'خشترو', body: 'آرامگاه اردشیر اول و کاشی‌کاری.' },
  { year: 'امروز', title: 'میراث زنده', body: 'آماده‌سازی برای انتشار و اعتماد.' },
];

export function FeatureLab({ locale, images }: { locale: string; images: StudioImage[] }) {
  const fa = locale === 'fa';
  const t = (a: string, b: string) => (fa ? a : b);
  const shot = images[0];
  const timeline = TIMELINE_FA.map((item, i) =>
    i === TIMELINE_FA.length - 1
      ? { year: fa ? 'امروز' : 'Today', title: fa ? 'میراث زنده' : 'Living heritage', body: fa ? 'آماده‌سازی برای انتشار و اعتماد.' : 'Preparing for release and trust.' }
      : item,
  );

  return (
    <section className="flab" aria-labelledby="flab-title">
      <ReadingProgress />

      <header className="flab-head">
        <span className="flab-overline">{t('آزمایشگاه فیچر', 'Feature lab')}</span>
        <h2 id="flab-title" className="t-h2">
          {t('هر قابلیت، زنده و قابل لمس', 'Every capability, live and touchable')}
        </h2>
        <p className="flab-lead">
          {t(
            'فیچرهای پایهٔ فاز ۸ زنده و ۵۵ ایدهٔ پیشنهادی به‌صورت کارت. بعد از این بخش از شما می‌پرسم کدام را واقعاً روی پروژه پیاده کنم.',
            'Core Phase-8 features are live and all 55 suggested ideas are shown as cards. After this I will ask which to actually implement.',
          )}
        </p>
      </header>

      {/* ---- 8.1 light system ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('۸٫۱ سیستم نور', '8.1 Light system')}</h3>
        <div className="flab-grid">
          {shot ? (
            <>
              <LightFrame reflect grain focusable label={t('قاب نورانی', 'Light frame')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.src} alt={shot.title} decoding="async" />
              </LightFrame>
              <LightFrame grain museum focusable label={t('قاب موزه‌ای', 'Museum frame')}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.src} alt="" decoding="async" />
                <span className="ds-strip-cap">{t('حالت موزه — نور کم', 'Museum night — low light')}</span>
              </LightFrame>
            </>
          ) : null}
          <HaloCard title={t('کارت هاله‌دار', 'Halo card')} kicker={t('کامپوننت', 'Component')}>
            <p>{t('هاله، لبهٔ conic، شیشهٔ مات و انعکاس.', 'Halo, conic rim, frosted glass and reflection.')}</p>
          </HaloCard>
          <HaloCard title={t('شیشهٔ مات', 'Frosted glass')} glass kicker={t('backdrop-filter', 'backdrop-filter')}>
            <p>{t('نویز SVG + blur + saturate.', 'SVG noise + blur + saturate.')}</p>
          </HaloCard>
        </div>
        <ul className="flab-chips" role="list">
          <li className="flab-chip ds-gold-edge">{t('لبهٔ طلایی', 'Gold edge')}</li>
          <li className="flab-chip ds-colored-shadow">{t('سایهٔ رنگی', 'Coloured shadow')}</li>
          <li className="flab-chip ds-paper-edge">{t('لبهٔ کاغذ', 'Paper edge')}</li>
          <li className="flab-chip ds-animated-grad">{t('طلوع متحرک', 'Animated sunrise')}</li>
          <li className="flab-chip ds-breathing">{t('هالهٔ تنفسی', 'Breathing halo')}</li>
          <li className="flab-chip ds-grain-chip">{t('دانهٔ فیلم', 'Film grain')}</li>
        </ul>
        <p className="flab-note">
          {t(
            'هاله با اشارهگر و با Tab حرکت می‌کند؛ نور در مرورگرهای دارای scroll-timeline با اسکرول نفس می‌کشد و در بقیه ثابت می‌ماند. حالت موزه برای نمایش کم‌نور است.',
            'The halo follows the pointer and moves with Tab; where scroll-timeline exists the light breathes with the page and otherwise stays static. Museum mode is for low-light display.',
          )}
        </p>
      </div>

      {/* ---- SpecularStrip ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('نوار نورانی', 'Specular strip')}</h3>
        <SpecularStrip label={t('گالری', 'Gallery')}>
          {images.slice(0, 6).map((image) => (
            <SpecularItem key={image.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.thumb} alt={image.title} loading="lazy" decoding="async" />
              <span className="ds-strip-cap">{image.title}</span>
            </SpecularItem>
          ))}
        </SpecularStrip>
      </div>

      {/* ---- CompareSlider (restoration) ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('کشوی مرمت — قبل/بعد', 'Restoration compare slider')}</h3>
        {shot ? (
          <RestorationCompare
            before={shot.src}
            after={shot.src}
            beforeLabel={t('قبل', 'Before')}
            afterLabel={t('بعد', 'After')}
            beforeAlt={shot.title}
            afterAlt={shot.title}
          />
        ) : null}
        <p className="flab-note">{t('ورودی بومی + صفحه‌کلید + صفحه‌خوان.', 'Native input + keyboard + screen reader.')}</p>
      </div>

      {/* ---- 8.2 MaqamSwitcher ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('۸٫۲ مقام‌سوئیچ', '8.2 Maqam switcher')}</h3>
        <MaqamSwitcher locale={locale} />
      </div>

      {/* ---- 8.4 Timeline ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('۸٫۴ خط زمان تعاملی', '8.4 Interactive timeline')}</h3>
        <Timeline items={timeline} label={t('تاریخچهٔ هخامنشی', 'Achaemenid history')} />
      </div>

      {/* ---- StatCard ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('کارت آماری با شمارش نرم', 'Stat card with soft count')}</h3>
        <div className="flab-stats">
          <StatCard locale={fa ? 'fa' : 'en'} value={10} label={t('اثر', 'Works')} note={t('از ۱۰ آماده', 'of 10 ready')} />
          <StatCard locale={fa ? 'fa' : 'en'} value={81} label={t('تصویر', 'Images')} note={t('منتظر لایسنس', 'awaiting licence')} />
          <StatCard locale={fa ? 'fa' : 'en'} value={104} label={t('صفحه', 'Pages')} note={t('استاتیک', 'static')} />
          <StatCard locale={fa ? 'fa' : 'en'} value={115} label={t('تست', 'Tests')} note={t('سبز', 'green')} />
        </div>
      </div>

      {/* ---- typography ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('۸٫۶ تایپوگرافی', '8.6 Typography')}</h3>
        <div className="flab-grid">
          <div className="flab-cell">
            <span className="flab-tag">{t('متن ماسک‌شده', 'Image-masked')}</span>
            <p className={`flab-h1 ds-text-mask${shot ? ' has-mask' : ''}`} style={shot ? { backgroundImage: `url(${shot.thumb})` } : undefined}>
              {t('میراث پارسی', 'Persian heritage')}
            </p>
          </div>
          <div className="flab-cell">
            <span className="flab-tag">{t('تیتر متعادل', 'Balanced')}</span>
            <h4 className="ds-tw-balance">{t('یک تیتر بلند که در خطوط متعادل می‌شکند', 'A long heading that wraps in balanced lines')}</h4>
          </div>
          <div className="flab-cell">
            <span className="flab-tag">{t('اعداد جدولی', 'Tabular')}</span>
            <p className="ds-tabular" dir="ltr">1,234,567 · 9,876,543 · 100,000</p>
          </div>
          <div className="flab-cell">
            <span className="flab-tag">{t('زیرخط لغزان', 'Sliding underline')}</span>
            <p><a className="ds-gold-underline" href="#flab-title">{t('یک لینک طلایی', 'A gold link')}</a></p>
          </div>
          <div className="flab-cell">
            <span className="flab-tag">{t('برچسب عمودی', 'Vertical label')}</span>
            <p className="ds-vertical-label">{t('فصل چهارم', 'Chapter four')}</p>
          </div>
          <div className="flab-cell">
            <span className="flab-tag">{t('حرف اول بزرگ', 'Drop cap')}</span>
            <p className="ds-initial-letter">{t('میراث پارسی ریشه‌های عمیقی دارد.', 'Persian heritage has deep roots.')}</p>
          </div>
        </div>
      </div>

      {/* ---- layout ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('چیدمان', 'Layout')}</h3>
        <div className="ds-kashi" role="group" aria-label={t('کاشی‌چین', 'Kashi grid')}>
          {images.slice(0, 4).map((image, i) => (
            <span key={image.id} className={`ds-kashi-tile ds-kashi-tile--${i + 1}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={image.thumb} alt="" loading="lazy" decoding="async" />
            </span>
          ))}
        </div>
      </div>

      {/* ---- pullquote + seal ---- */}
      <div className="flab-block flab-two">
        <div>
          <PullQuote cite={t('مجلهٔ میراث', 'Heritage review')}>
            {t('معماریِ ایران، آسمان را می‌شکند و نور را به هنر تبدیل می‌کند.', 'Iranian architecture breaks the sky and turns light into art.')}
          </PullQuote>
        </div>
        <div className="flab-seal">
          <Seal label={t('مهر موم', 'Wax seal')}>
            <Mark id="faravahar" />
          </Seal>
          <span>{t('مهر موم', 'Wax seal')}</span>
        </div>
      </div>

      <Group6Demo fa={fa} />

      {/* ---- 55 ideas, visually ---- */}
      <div className="flab-block">
        <h3 className="flab-h3">{t('۵۵ ایدهٔ پیشنهادی — بصورت کارت', '55 suggested ideas — as cards')}</h3>
        <ul className="flab-idea-grid" role="list">
          {IDEAS.map((idea, i) => (
            <li key={idea.en} className="flab-idea">
              <span className="flab-idea-num">{localizeDigits(String(i + 1).padStart(2, '0'), fa ? 'fa' : 'en')}</span>
              <span className="flab-idea-cat">{fa ? idea.cat : idea.cat}</span>
              <strong>{fa ? idea.fa : idea.en}</strong>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

