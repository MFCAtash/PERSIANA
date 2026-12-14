'use client';

/* PERSIANA · Design Ideas Lab
 * A live, visual catalogue of frontend / UI-UX / typography / light ideas.
 * Every card is a working preview (not a screenshot) so a choice can be made
 * from the real thing. Choices persist in localStorage under `persiana.design.ideas.v1`.
 */

import { useEffect, useState, type ReactNode } from 'react';
import type { Locale } from '@persiana/shared-utils';
import { MAQAM_META, THEME_FAMILY_NAMES, type ThemeFamilyName } from '@persiana/ui/components/Maqam';
import s from './IdeasLab.module.css';

type Bi = { fa: string; en: string };
type Idea = { id: string; title: Bi; note: Bi; art: (locale: Locale) => ReactNode };
type SectionDef = { id: string; num: string; label: Bi; title: Bi; lead: Bi; wide?: boolean; ideas: Idea[] };

const STORE_KEY = 'persiana.design.ideas.v1';

const T = (lang: Locale, fa: string, en: string) => (lang === 'fa' ? fa : en);

function Stage({ children, tall }: { children: ReactNode; tall?: boolean }) {
  return <div className={`${s.stage} ${tall ? s.stageTall : ''}`}>{children}</div>;
}

function FaSpec({ text }: { text: string }) {
  return <span className={s.specFa}>{text}</span>;
}
function FaBody({ text }: { text: string }) {
  return <span className={s.specFaBody}>{text}</span>;
}
function EnDisplay({ text }: { text: string }) {
  return <span className={s.specEnDisplay}>{text}</span>;
}
function EnBody({ text }: { text: string }) {
  return <span className={s.specEnBody}>{text}</span>;
}

function NavMock({ center, pill, dots }: { center?: boolean; pill?: boolean; dots?: boolean }) {
  return (
    <div className={`${s.navMock} ${center ? s.navMockCenter : ''} ${pill ? s.navMockPill : ''}`}>
      {!center ? <span className={s.navMockBrand}>میراث پارسی</span> : null}
      <span className={s.navMockLinks}>
        <span className={s.navMockLink}>خانه</span>
        <span className={s.navMockLink}>آثار</span>
        <span className={s.navMockLink}>روایت‌ها</span>
      </span>
      {center ? <span className={s.navMockBrand}>میراث پارسی</span> : null}
      {dots ? (
        <span className={s.navMockDots} aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
      ) : null}
    </div>
  );
}

function Frame({ children, className }: { children?: ReactNode; className?: string }) {
  return (
    <div className={`${s.frame} ${className ?? ''}`}>
      <div className={s.frameImg} aria-hidden="true" />
      {children}
    </div>
  );
}

const HERO_FA = 'در قلب میراث پارسی';
const HERO_WORDS = ['فراتر', 'از', 'تاریخ،', 'در', 'قلب', 'میراث', 'پارسی'];

/* ------------------------------------------------------------------------- data */
const SECTIONS: SectionDef[] = [
  {
    id: 'type',
    num: '۰۱',
    label: { fa: 'تایپوگرافی', en: 'Typography' },
    title: { fa: 'فونت فارسی نستعلیق + فونت انگلیسی ادبی', en: 'Persian Nastaliq + a literary English face' },
    lead: {
      fa: 'فونت فارسی پروژه به نستعلیق (گلزار) برگشت و برای انگلیسی از دو فونت کتابیِ EB Garamond و Cormorant Garamond استفاده شد. این گزینه‌ها را زنده ببینید و انتخاب کنید.',
      en: 'Persian returns to Nastaliq (Gulzar) and English moves to the bookish EB Garamond + Cormorant Garamond. See each pairing live and pick one.',
    },
    wide: true,
    ideas: [
      {
        id: 'type-fa-nastaliq',
        title: { fa: 'نستعلیق برای تیتر و بدنه', en: 'Nastaliq for display + body' },
        note: { fa: 'کل فارسی نستعلیق؛ باشکوه و شاعرانه. با فاصلهٔ خطِ بازتر (۲٫۲–۲٫۴) خوانا می‌ماند.', en: 'All Persian in Nastaliq — ceremonial and poetic; needs the open 2.2–2.4 leading to stay readable.' },
        art: () => (
          <Stage tall>
            <FaSpec text={HERO_FA} />
          </Stage>
        ),
      },
      {
        id: 'type-fa-body',
        title: { fa: 'متن خواندن با نستعلیق', en: 'Reading text in Nastaliq' },
        note: { fa: 'پاراگراف با نستعلیق و فاصلهٔ خط ۲٫۳؛ حس دست‌نوشته و نسخهٔ خطی.', en: 'A paragraph in Nastaliq at 2.3 leading — the feel of a manuscript page.' },
        art: () => (
          <Stage>
            <FaBody text="باغ ایرانی، هندسهٔ آب و سایه است؛ چهارباغ، تقسیمی از بهشت بر زمین. کاشی لاجوردی، آجر و گچ، روایتی از نور و رنگ می‌سازند." />
          </Stage>
        ),
      },
      {
        id: 'type-fa-mix',
        title: { fa: 'نستعلیق برای تیتر، نسخ برای متن', en: 'Nastaliq title, Naskh body' },
        note: { fa: 'تیتر نستعلیق برای شکوه، متن با امیری برای خوانایی حرفه‌ای؛ ترکیب متعادل.', en: 'Nastaliq for the ceremonial title, Amiri for professional body reading — a balanced mix.' },
        art: () => (
          <Stage>
            <span className={s.specRow}>
              <span className={s.specLabel}>Nastaliq · نمایش</span>
              <span className={s.specFa}>فراتر از تاریخ</span>
              <span className={s.specLabel}>Amiri · متن</span>
              <span className={s.specAmiri}>در قلب میراث پارسی، هر کاشی روایتی از نور است.</span>
            </span>
          </Stage>
        ),
      },
      {
        id: 'type-fa-ui',
        title: { fa: 'نستعلیق برای رابط کاربری', en: 'Nastaliq for UI labels' },
        note: { fa: 'منو و دکمه‌ها هم نستعلیق؛ یکدست و آیینی، اما نیازمند اندازهٔ بزرگ‌تر.', en: 'Menus and buttons in Nastaliq too — unified and ceremonial, but needs a larger size.' },
        art: () => (
          <Stage>
            <span className={s.specRow}>
              <span className={s.specLabel}>خانه · آثار · روایت‌ها · گالری</span>
              <span className={s.specFa} style={{ fontSize: '1.4rem' }}>خانه</span>
            </span>
          </Stage>
        ),
      },
      {
        id: 'type-en-book',
        title: { fa: 'EB Garamond + Cormorant (کتابی)', en: 'EB Garamond + Cormorant' },
        note: { fa: 'متن با EB Garamond و تیتر با Cormorant؛ حس کتاب چاپی و ادبیات کلاسیک.', en: 'EB Garamond for text, Cormorant for display — the feel of a printed classic.' },
        art: () => (
          <Stage tall>
            <span className={s.specRow} lang="en" dir="ltr">
              <EnDisplay text="Persian Heritage" />
              <EnBody text="A living archive of architecture, gardens, and memory — set in a bookish old-style serif." />
            </span>
          </Stage>
        ),
      },
      {
        id: 'type-en-garamond',
        title: { fa: 'EB Garamond در همه‌جا', en: 'EB Garamond everywhere' },
        note: { fa: 'یک خانوادهٔ ثابت و آرام؛ مناسب متن‌های بلند انگلیسی.', en: 'One steady family for everything — ideal for long English reading.' },
        art: () => (
          <Stage>
            <span className={s.specRow} lang="en" dir="ltr">
              <EnBody text="Beyond History, Into Persian Heritage." />
              <EnBody text="The same face at every size keeps the page calm and editorial." />
            </span>
          </Stage>
        ),
      },
      {
        id: 'type-en-cormorant',
        title: { fa: 'Cormorant در همه‌جا', en: 'Cormorant everywhere' },
        note: { fa: 'ظریف و اشرافی؛ برای تیترها فوق‌العاده، برای متن ریز باید با احتیاط به‌کار رود.', en: 'Delicate and aristocratic — superb for display, use with care at small sizes.' },
        art: () => (
          <Stage>
            <span className={s.specRow} lang="en" dir="ltr">
              <EnDisplay text="Beyond History" />
              <span className={s.specEnBody} style={{ fontFamily: 'var(--font-en-display)' }}>Into Persian Heritage</span>
            </span>
          </Stage>
        ),
      },
    ],
  },
  {
    id: 'hero',
    num: '۰۲',
    label: { fa: 'تیتر صفحهٔ اصلی', en: 'Home hero' },
    title: { fa: 'طراحی تیتر «فراتر از تاریخ، در قلب میراث پارسی»', en: 'Designing “Beyond History, Into Persian Heritage”' },
    lead: {
      fa: 'هفت درمان بصری برای تیتر قهرمان؛ یکی را به‌عنوان تیتر رسمی صفحهٔ اصلی انتخاب کنید.',
      en: 'Seven visual treatments for the hero title — pick the one that becomes the home headline.',
    },
    ideas: [
      {
        id: 'hero-classic',
        title: { fa: 'کلاسیک (فعلی)', en: 'Classic (current)' },
        note: { fa: 'اورلاین + دو خط نستعلیق؛ ساده و مطمئن.', en: 'Overline + two Nastaliq lines; simple and safe.' },
        art: () => (
          <div className={s.heroArt}>
            <span className={s.heroOverline}>میراث پارسی</span>
            <p className={s.heroLine}>فراتر از تاریخ،</p>
            <p className={s.heroLine}>{HERO_FA}</p>
          </div>
        ),
      },
      {
        id: 'hero-gold',
        title: { fa: 'طلای جاری', en: 'Liquid gold' },
        note: { fa: 'گرادیان طلا با درخشش آرام روی متن؛ حس لوکس و نورانی.', en: 'A gold gradient with a slow shimmer across the text — luminous and premium.' },
        art: () => (
          <div className={s.heroArt}>
            <span className={s.heroOverline}>میراث پارسی</span>
            <p className={`${s.heroLine} ${s.goldText}`}>فراتر از تاریخ،</p>
            <p className={`${s.heroLine} ${s.goldText}`}>{HERO_FA}</p>
          </div>
        ),
      },
      {
        id: 'hero-ghost',
        title: { fa: 'واژهٔ شبح', en: 'Ghost word' },
        note: { fa: 'یک واژهٔ بزرگ محو در پس‌زمینه، عمق و لایه‌بندی می‌سازد.', en: 'A huge faded word behind the title adds depth and layering.' },
        art: () => (
          <div className={`${s.heroArt} ${s.heroGhost}`}>
            <span className={s.heroGhostWord} aria-hidden="true">پارسی</span>
            <span className={s.heroOverline}>میراث پارسی</span>
            <p className={s.heroLine}>فراتر از تاریخ،</p>
            <p className={s.heroLine}>{HERO_FA}</p>
          </div>
        ),
      },
      {
        id: 'hero-ornament',
        title: { fa: 'با نشان و خط تزیینی', en: 'Ornament + rule' },
        note: { fa: 'دو خط طلایی و یک ستارهٔ هشت‌پر، تیتر را قاب می‌کنند.', en: 'Two gold rules and an eight-point star frame the headline.' },
        art: () => (
          <div className={s.heroArt}>
            <div className={s.heroRule}><span className={s.heroRuleMark}>✦</span></div>
            <p className={s.heroLine} style={{ textAlign: 'center' }}>فراتر از تاریخ،</p>
            <p className={s.heroLine} style={{ textAlign: 'center' }}>{HERO_FA}</p>
            <div className={s.heroRule}><span className={s.heroRuleMark}>✦</span></div>
          </div>
        ),
      },
      {
        id: 'hero-plate',
        title: { fa: 'واژهٔ برجسته', en: 'Highlighted word' },
        note: { fa: 'یک واژه روی پلاک طلایی می‌نشیند تا چشم را هدایت کند.', en: 'One word sits on a gold plate to steer the eye.' },
        art: () => (
          <div className={s.heroArt}>
            <span className={s.heroOverline}>میراث پارسی</span>
            <p className={s.heroLine}>فراتر از تاریخ،</p>
            <p className={s.heroLine}>در <span className={s.heroPlate}>قلب میراث</span> پارسی</p>
          </div>
        ),
      },
      {
        id: 'hero-reveal',
        title: { fa: 'ظهور واژه‌به‌واژه', en: 'Word-by-word reveal' },
        note: { fa: 'واژه‌ها با تأخیر کوتاه بالا می‌آیند؛ حس ورود سینمایی.', en: 'Words rise with a short stagger — a cinematic entrance.' },
        art: () => (
          <div className={`${s.heroArt} ${s.heroReveal} ${s.heroLine}`}>
            {HERO_WORDS.map((word) => (
              <span key={word}>{word}&nbsp;</span>
            ))}
          </div>
        ),
      },
      {
        id: 'hero-en',
        title: { fa: 'نسخهٔ انگلیسی', en: 'English version' },
        note: { fa: 'همان ایده با Cormorant؛ برای مخاطب انگلیسی‌زبان.', en: 'The same idea in Cormorant for the English audience.' },
        art: () => (
          <div className={s.heroArt} lang="en" dir="ltr">
            <span className={s.heroOverline}>Persian Heritage</span>
            <p className={s.heroLineEn}>Beyond History,</p>
            <p className={s.heroLineEn}>Into Persian Heritage</p>
          </div>
        ),
      },
    ],
  },
  {
    id: 'nav',
    num: '۰۳',
    label: { fa: 'منوی صفحهٔ اصلی', en: 'Home menu' },
    title: { fa: 'ایده‌های منوی اصلی', en: 'Home navigation ideas' },
    lead: {
      fa: 'شش چیدمان برای ناوبری؛ از شیشهٔ طلایی فعلی تا ریل کناری و مگامنوی تصویری.',
      en: 'Six navigation layouts — from the current golden glass to a side rail and an image mega-menu.',
    },
    ideas: [
      {
        id: 'nav-current',
        title: { fa: 'شیشهٔ طلایی (فعلی)', en: 'Golden glass (current)' },
        note: { fa: 'هدر شیشه‌ای با پرتو نور و غبار طلایی؛ لنگرگاه هویت پروژه.', en: 'A glass header with light rays and golden dust — the identity anchor.' },
        art: () => <Stage><NavMock dots /></Stage>,
      },
      {
        id: 'nav-center',
        title: { fa: 'برند در مرکز', en: 'Centered brand' },
        note: { fa: 'لوگو در وسط، لینک‌ها دو طرف؛ متقارن و رسمی.', en: 'Brand centred, links split to both sides — symmetrical and formal.' },
        art: () => <Stage><NavMock center /></Stage>,
      },
      {
        id: 'nav-pill',
        title: { fa: 'قرص شناور', en: 'Floating pill' },
        note: { fa: 'یک نوار قرصیِ شیشه‌ای که با اسکرول شناور می‌ماند و هالهٔ طلایی دارد.', en: 'A floating glass pill that stays put and carries a gold halo.' },
        art: () => (
          <Stage>
            <div className={`${s.navMock} ${s.navMockPill}`}>
              <span className={s.navMockBrand}>میراث پارسی</span>
              <span className={s.navMockLinks}>
                <span className={s.navMockLink}>آثار</span>
                <span className={s.navMockLink}>روایت‌ها</span>
              </span>
            </div>
          </Stage>
        ),
      },
      {
        id: 'nav-mega',
        title: { fa: 'مگامنوی تصویری', en: 'Image mega-menu' },
        note: { fa: 'هاور روی «آثار» یک شبکهٔ تصویری باز می‌کند (در پروژه پیاده شده است).', en: 'Hovering “Works” opens an image grid — already shipped in the project.' },
        art: () => (
          <Stage>
            <div className={s.navMock}>
              <span className={s.navMockBrand}>میراث پارسی</span>
              <span className={s.navMockLinks}>
                <span className={s.navMockLink}>تخت جمشید</span>
                <span className={s.navMockLink}>نقش جهان</span>
                <span className={s.navMockLink}>باغ ایرانی</span>
              </span>
            </div>
          </Stage>
        ),
      },
      {
        id: 'nav-rail',
        title: { fa: 'ریل کناری', en: 'Side rail' },
        note: { fa: 'پس از اسکرول، یک ریل نقطه‌ای در کنار صفحه ظاهر می‌شود؛ مینیمال.', en: 'After scrolling, a dot rail appears at the side — minimal.' },
        art: () => (
          <Stage>
            <span className={s.navRail}>
              <span className={`${s.navRailDot} ${s.navRailDotOn}`} />
              <span className={s.navRailDot} />
              <span className={s.navRailDot} />
              <span className={s.navRailDot} />
            </span>
          </Stage>
        ),
      },
      {
        id: 'nav-goldline',
        title: { fa: 'خط طلایی لغزان', en: 'Sliding gold line' },
        note: { fa: 'یک خط طلایی زیر لینک فعال می‌لغزد؛ بازخورد لمسی و ظریف.', en: 'A gold underline slides to the active link — subtle, tactile feedback.' },
        art: () => (
          <Stage>
            <div className={s.navMock}>
              <span className={s.navMockBrand}>میراث پارسی</span>
              <span className={s.navMockLinks}>
                <span className={s.navMockLink}>خانه</span>
                <span className={s.navMockLink}>آثار</span>
                <span className={s.navMockLink}>روایت‌ها</span>
              </span>
            </div>
          </Stage>
        ),
      },
    ],
  },
  {
    id: 'scroll',
    num: '۰۴',
    label: { fa: 'اسکرول', en: 'Scroll' },
    title: { fa: 'ایده‌های اسکرول', en: 'Scroll ideas' },
    lead: {
      fa: 'شش رفتار اسکرول برای روایتِ بهتر صفحه؛ نوار پیشرفت، ظهور تدریجی، اسنپ، پارالاکس و…',
      en: 'Six scroll behaviours that improve the page story — progress, reveal, snap, parallax and more.',
    },
    ideas: [
      {
        id: 'scroll-progress',
        title: { fa: 'نوار پیشرفت طلایی', en: 'Golden progress bar' },
        note: { fa: 'یک خط طلایی بالای صفحه که پیشرفت خواندن را نشان می‌دهد.', en: 'A thin gold line at the top shows reading progress.' },
        art: () => (
          <Stage>
            <div className={s.scrollBox}>
              <div className={s.progressTrack}><div className={s.progressFill} /></div>
              <div className={s.revealRow}>
                <div className={s.revealItem}>تخت جمشید · دروازهٔ ملل</div>
                <div className={s.revealItem}>نقش جهان · گنبد لاجوردی</div>
                <div className={s.revealItem}>باغ ایرانی · چهارباغ</div>
              </div>
            </div>
          </Stage>
        ),
      },
      {
        id: 'scroll-reveal',
        title: { fa: 'ظهور تدریجی بخش‌ها', en: 'Section reveal' },
        note: { fa: 'هر بخش با ورود به دید، نرم بالا می‌آید و روشن می‌شود.', en: 'Each section rises and fades in as it enters view.' },
        art: () => (
          <Stage>
            <div className={s.scrollBox}>
              <div className={s.revealRow}>
                <div className={s.revealItem}>بخش اول — کامل</div>
                <div className={s.revealItem}>بخش دوم — در حال ورود</div>
                <div className={s.revealItem}>بخش سوم — هنوز پایین</div>
              </div>
            </div>
          </Stage>
        ),
      },
      {
        id: 'scroll-snap',
        title: { fa: 'اسنپ افقی گالری', en: 'Horizontal snap gallery' },
        note: { fa: 'قاب‌ها با اسکرول افقی، یکی‌یکی در مرکز می‌نشینند.', en: 'Frames snap to centre as you scroll horizontally.' },
        art: () => (
          <Stage>
            <div className={s.snapRow}>
              <div className={s.snapItem} />
              <div className={s.snapItem} />
              <div className={s.snapItem} />
            </div>
          </Stage>
        ),
      },
      {
        id: 'scroll-marquee',
        title: { fa: 'روبان متحرک', en: 'Marquee ribbon' },
        note: { fa: 'یک نوار نازک با نام مکان‌ها بین بخش‌ها می‌لغزد.', en: 'A thin ribbon of place-names drifts between sections.' },
        art: () => (
          <Stage>
            <div className={s.marquee}>
              <span className={s.marqueeTrack}>تخت جمشید · پاسارگاد · نقش جهان · بیستون · چغازنبیل · باغ ایرانی · </span>
            </div>
          </Stage>
        ),
      },
      {
        id: 'scroll-parallax',
        title: { fa: 'پارالاکس قهرمان', en: 'Hero parallax' },
        note: { fa: 'تصویر و تیتر با سرعت‌های متفاوت حرکت می‌کنند؛ عمق می‌سازد.', en: 'Image and title move at different speeds, creating depth.' },
        art: () => (
          <Stage tall>
            <Frame className={s.kenburns}>
              <span className={s.frameCaption}>پارالاکس · لایهٔ تصویر</span>
            </Frame>
          </Stage>
        ),
      },
      {
        id: 'scroll-chapters',
        title: { fa: 'فهرست فصل‌ها', en: 'Sticky chapters' },
        note: { fa: 'یک فهرست چسبان کنار صفحه، موقعیت خواننده را نشان می‌دهد.', en: 'A sticky chapter index at the side tracks the reader.' },
        art: () => (
          <Stage>
            <span className={s.navRail}>
              <span className={`${s.navRailDot} ${s.navRailDotOn}`} />
              <span className={s.navRailDot} />
              <span className={s.navRailDot} />
            </span>
          </Stage>
        ),
      },
    ],
  },
  {
    id: 'showcase',
    num: '۰۵',
    label: { fa: 'نمایشگر تصویر', en: 'Showcases' },
    title: { fa: 'ارتقای نمایشگر تصویر (خانه + روایت‌ها)', en: 'Image showcase upgrades (home + stories)' },
    lead: {
      fa: 'هشت ارتقای بصری برای دو نمایشگر خودکار؛ از Ken Burns و پردهٔ سینمایی تا هالهٔ نور و فیلم‌استریپ.',
      en: 'Eight visual upgrades for the two auto-playing showcases — from Ken Burns and letterbox to a light halo and a filmstrip.',
    },
    ideas: [
      {
        id: 'show-kenburns',
        title: { fa: 'کن‌برنز آرام', en: 'Slow Ken Burns' },
        note: { fa: 'زوم و پنِ بسیار آرام روی قاب فعال؛ جان می‌دهد به عکس ثابت.', en: 'A very slow zoom and pan on the active frame brings stills to life.' },
        art: () => <Stage tall><Frame className={s.kenburns} /></Stage>,
      },
      {
        id: 'show-letterbox',
        title: { fa: 'پردهٔ سینمایی', en: 'Cinematic letterbox' },
        note: { fa: 'نوارهای تیرهٔ بالا و پایین، حس پردهٔ نقره‌ای می‌دهند.', en: 'Dark bars top and bottom create a silver-screen feel.' },
        art: () => <Stage tall><Frame className={s.letterbox} /></Stage>,
      },
      {
        id: 'show-halo',
        title: { fa: 'هالهٔ نور', en: 'Light halo' },
        note: { fa: 'درخشش طلایی نرم پشت قاب فعال؛ عمق و توجه.', en: 'A soft gold bloom behind the active frame — depth and focus.' },
        art: () => (
          <Stage tall>
            <div className={s.haloWrap}>
              <div className={s.haloGlow} aria-hidden="true" />
              <Frame />
            </div>
          </Stage>
        ),
      },
      {
        id: 'show-filmstrip',
        title: { fa: 'فیلم‌استریپ', en: 'Filmstrip' },
        note: { fa: 'نوار بندانگشتی با پیشرفت هر قاب؛ کنترل دقیق.', en: 'A thumbnail strip with per-frame progress — precise control.' },
        art: () => (
          <Stage tall>
            <Frame />
            <div className={s.stripRow}>
              <span className={s.stripThumb} />
              <span className={`${s.stripThumb} ${s.stripThumbOn}`} />
              <span className={s.stripThumb} />
              <span className={s.stripThumb} />
            </div>
          </Stage>
        ),
      },
      {
        id: 'show-diptych',
        title: { fa: 'دو قاب کنار هم', en: 'Diptych' },
        note: { fa: 'دو تصویر هم‌زمان؛ مناسب مقایسهٔ «ساعت طلایی» و «شب».', en: 'Two frames at once — great for comparing golden hour and night.' },
        art: () => (
          <Stage tall>
            <div className={s.diptych}>
              <Frame />
              <Frame />
            </div>
          </Stage>
        ),
      },
      {
        id: 'show-tilt',
        title: { fa: 'کج‌شدن سه‌بعدی', en: '3D tilt' },
        note: { fa: 'قاب با حرکت ماوس کمی می‌چرخد؛ لمسی و مدرن.', en: 'The frame tilts slightly with the pointer — tactile and modern.' },
        art: () => <Stage tall><div className={s.tilt}><Frame /></div></Stage>,
      },
      {
        id: 'show-caption',
        title: { fa: 'زیرنویس متحرک', en: 'Animated caption' },
        note: { fa: 'نام مکان و دوره با هر قاب نرم ظاهر می‌شود.', en: 'Place and era fade in with each frame.' },
        art: () => <Stage tall><Frame><span className={s.frameCaption}>تخت جمشید · هخامنشی</span></Frame></Stage>,
      },
      {
        id: 'show-crossfade',
        title: { fa: 'کراس‌فید + دانه', en: 'Crossfade + grain' },
        note: { fa: 'دو لایه با هم محو می‌شوند و یک دانهٔ نرم فیلم اضافه می‌شود.', en: 'Two layers crossfade with a soft film grain.' },
        art: () => <Stage tall><Frame className={s.grain} /></Stage>,
      },
    ],
  },
  {
    id: 'light',
    num: '۰۶',
    label: { fa: 'نور و پالت', en: 'Light & palette' },
    title: { fa: 'هاله، درخشش و پالت نوری', en: 'Halos, glow and light palette' },
    lead: {
      fa: 'افکت‌های نور و شیشه که همه با توکن‌های پروژه ساخته شده‌اند؛ هر کدام را می‌توانید به هر بخشی بدهید.',
      en: 'Light and glass effects built entirely from the project tokens — apply any of them to any section.',
    },
    ideas: [
      {
        id: 'light-gold',
        title: { fa: 'هالهٔ طلایی', en: 'Gold halo' },
        note: { fa: 'درخشش طلایی دور سطح؛ حس گرما و ارزش.', en: 'A gold bloom around a surface — warmth and value.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.glowGold}`}>هالهٔ طلایی</span></Stage>,
      },
      {
        id: 'light-turquoise',
        title: { fa: 'لبهٔ فیروزه‌ای', en: 'Turquoise rim' },
        note: { fa: 'نور فیروزه‌ای لبه‌ها؛ یادآور کاشی اصفهان.', en: 'Turquoise edge light — a nod to Isfahan tile.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.glowTurquoise}`}>فیروزه</span></Stage>,
      },
      {
        id: 'light-spot',
        title: { fa: 'نورافکن', en: 'Spotlight' },
        note: { fa: 'یک نور مخروطی از بالا، تمرکز را روی محتوا می‌آورد.', en: 'A cone of light from above focuses attention on content.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.spotlight}`}>نورافکن</span></Stage>,
      },
      {
        id: 'light-glass',
        title: { fa: 'شیشهٔ مات', en: 'Frosted glass' },
        note: { fa: 'سطح شیشه‌ای با بلور؛ برای کارت‌ها و هدر.', en: 'A frosted glass surface — for cards and headers.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.glassSurface}`}>شیشهٔ مات</span></Stage>,
      },
      {
        id: 'light-grain',
        title: { fa: 'دانهٔ فیلم', en: 'Film grain' },
        note: { fa: 'بافت دانه‌ای نرم؛ حس آنالوگ و سینما.', en: 'A soft grain texture — analog and cinematic.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.grain}`}>دانه</span></Stage>,
      },
      {
        id: 'light-vignette',
        title: { fa: 'وینیت', en: 'Vignette' },
        note: { fa: 'تیره‌شدن لبه‌ها؛ نگاه را به مرکز می‌آورد.', en: 'Darkened edges pull the eye to the centre.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.vignette}`}>وینیت</span></Stage>,
      },
      {
        id: 'light-sheen',
        title: { fa: 'درخشش لغزان', en: 'Sliding sheen' },
        note: { fa: 'یک برق نرم روی سطح می‌لغزد؛ بازخورد لوکس.', en: 'A soft highlight sweeps across a surface — a premium cue.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.sheen}`}>درخشش</span></Stage>,
      },
      {
        id: 'light-aurora',
        title: { fa: 'قاب شفق', en: 'Aurora border' },
        note: { fa: 'قاب گرادیانی متحرک؛ برای کارت‌های ویژه.', en: 'An animated gradient border — for featured cards.' },
        art: () => <Stage><span className={`${s.lightCard} ${s.aurora}`}>شفق</span></Stage>,
      },
      {
        id: 'light-goldtext',
        title: { fa: 'متن طلایی', en: 'Gold text' },
        note: { fa: 'گرادیان طلا روی متن؛ برای تیترها و نشان‌ها.', en: 'A gold gradient on text — for titles and emblems.' },
        art: () => <Stage><span className={`${s.specFa} ${s.goldText}`}>میراث پارسی</span></Stage>,
      },
      {
        id: 'light-emblem',
        title: { fa: 'نشان با هالهٔ نفس‌کش', en: 'Breathing emblem' },
        note: { fa: 'نشان فروهر با هاله‌ای که آرام نفس می‌کشد.', en: 'The Faravahar emblem with a halo that breathes slowly.' },
        art: () => (
          <Stage>
            <span className={s.emblemHalo} aria-hidden="true">✦</span>
          </Stage>
        ),
      },
    ],
  },
];

/* ------------------------------------------------------------------- component */
export function IdeasLab({ locale }: { locale: Locale }) {
  const [selected, setSelected] = useState<string[]>([]);

  // Adopt saved choices after hydration (SSR renders none).
  useEffect(() => {
    let next: string[] = [];
    try {
      const raw = window.localStorage.getItem(STORE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (Array.isArray(parsed)) next = parsed.filter((x): x is string => typeof x === 'string');
    } catch {
      next = [];
    }
    if (next.length === 0) return;
    const id = window.requestAnimationFrame(() => setSelected(next));
    return () => window.cancelAnimationFrame(id);
  }, []);

  const toggle = (id: string) => {
    const next = selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id];
    setSelected(next);
    try {
      window.localStorage.setItem(STORE_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked — selections still work for this session */
    }
  };

  const clear = () => {
    setSelected([]);
    try {
      window.localStorage.removeItem(STORE_KEY);
    } catch {
      /* ignore */
    }
  };

  const copy = () => {
    const payload = JSON.stringify(selected, null, 2);
    if (navigator.clipboard?.writeText) void navigator.clipboard.writeText(payload);
  };

  const total = SECTIONS.reduce((n, sec) => n + sec.ideas.length, 0);

  return (
    <div className={s.page}>
      <header className={s.masthead}>
        <span className={s.kicker}>{T(locale, 'آزمایشگاه ایده‌ها', 'Ideas Lab')}</span>
        <h1 className={s.mastTitle}>
          {T(locale, 'ایده‌ها را زنده ببین و انتخاب کن', 'See every idea live, then choose')}
        </h1>
        <p className={s.mastLead}>
          {T(
            locale,
            'این صفحه یک کاتالوگ بصری است: هر کارت یک پیش‌نمایش واقعی از یک ایدهٔ فرانت‌اند، تایپوگرافی، منو، اسکرول، نمایشگر تصویر و نور است. هر چه را پسندیدی علامت بزن؛ انتخاب‌ها در همین مرورگر ذخیره می‌شوند.',
            'This page is a visual catalogue: every card is a real preview of a frontend, typography, navigation, scroll, showcase or lighting idea. Mark what you like — choices are saved in this browser.',
          )}
        </p>
        <div className={s.mastStats}>
          <span className={s.stat}><b>{total}</b> {T(locale, 'ایدهٔ زنده', 'live ideas')}</span>
          <span className={s.stat}><b>{SECTIONS.length}</b> {T(locale, 'بخش', 'sections')}</span>
          <span className={s.stat}>{T(locale, 'فونت‌ها: نستعلیق + گارامون', 'Fonts: Nastaliq + Garamond')}</span>
        </div>
      </header>

      <nav className={s.indexBar} aria-label={T(locale, 'فهرست بخش‌ها', 'Section index')}>
        {SECTIONS.map((sec) => (
          <a key={sec.id} className={s.indexLink} href={`#${sec.id}`}>
            <b>{sec.num}</b> {sec.label[locale]}
          </a>
        ))}
      </nav>

      {SECTIONS.map((sec) => (
        <section key={sec.id} id={sec.id} className={s.block} aria-labelledby={`${sec.id}-title`}>
          <div className={s.blockHead}>
            <h2 id={`${sec.id}-title`} className={s.blockTitle}>
              <span className={s.blockNum}>{sec.num}</span>
              {sec.title[locale]}
            </h2>
            <p className={s.blockLead}>{sec.lead[locale]}</p>
          </div>
          <div className={`${s.grid} ${sec.wide ? s.gridWide : ''}`}>
            {sec.ideas.map((idea) => {
              const picked = selected.includes(idea.id);
              return (
                <article key={idea.id} className={`${s.card} ${picked ? s.cardPicked : ''}`}>
                  <div className={s.cardTop}>
                    <span className={s.tag}>{sec.label[locale]}</span>
                    <button
                      type="button"
                      className={`${s.pick} ${picked ? s.pickOn : ''}`}
                      aria-pressed={picked}
                      onClick={() => toggle(idea.id)}
                    >
                      <span className={s.pickDot} aria-hidden="true" />
                      {picked ? T(locale, 'انتخاب شد', 'Picked') : T(locale, 'انتخاب', 'Pick')}
                    </button>
                  </div>
                  {idea.art(locale)}
                  <h3 className={s.cardTitle}>{idea.title[locale]}</h3>
                  <p className={s.cardNote}>{idea.note[locale]}</p>
                </article>
              );
            })}
          </div>
        </section>
      ))}

      <section id="palette" className={s.block} aria-labelledby="palette-title">
        <div className={s.blockHead}>
          <h2 id="palette-title" className={s.blockTitle}>
            <span className={s.blockNum}>۰۷</span>
            {T(locale, 'خانواده‌های رنگ و ماگام', 'Colour families & maqam light')}
          </h2>
          <p className={s.blockLead}>
            {T(
              locale,
              'هر صفحه یک دمای نوری ثابت دارد؛ این پالت‌ها همان توکن‌هایی هستند که کل سایت را رنگ می‌کنند.',
              'Every page has one fixed light temperature; these palettes are the tokens that colour the whole site.',
            )}
          </p>
        </div>
        <ul className={s.paletteGrid} role="list">
          {THEME_FAMILY_NAMES.map((name: ThemeFamilyName) => (
            <li key={name} className={`${s.swatch} ui-maqam`} data-maqam={name} data-mode="cinematic" data-maqam-preview>
              <span className={s.swatchChips} aria-hidden="true">
                <i />
                <i />
                <i />
              </span>
              <span className={s.swatchName}>{MAQAM_META[name][locale]}</span>
              <span className={s.swatchUse}>{MAQAM_META[name].use}</span>
            </li>
          ))}
        </ul>
      </section>

      <div className={s.selectBar} role="region" aria-label={T(locale, 'انتخاب‌های شما', 'Your selections')}>
        <span className={s.selectCount}>
          {T(locale, 'انتخاب‌شده', 'Selected')}: <b>{selected.length}</b> / {total}
        </span>
        <span className={s.pickedList}>
          {selected.slice(0, 5).map((id) => (
            <span key={id} className={s.pickedChip}>{id}</span>
          ))}
          {selected.length > 5 ? <span className={s.pickedChip}>+{selected.length - 5}</span> : null}
        </span>
        <span className={s.selectActions}>
          <button type="button" className={s.btn} onClick={copy} disabled={selected.length === 0}>
            {T(locale, 'کپی انتخاب‌ها', 'Copy picks')}
          </button>
          <button type="button" className={`${s.btn} ${s.btnPrimary}`} onClick={clear} disabled={selected.length === 0}>
            {T(locale, 'پاک‌کردن', 'Clear')}
          </button>
        </span>
      </div>
    </div>
  );
}