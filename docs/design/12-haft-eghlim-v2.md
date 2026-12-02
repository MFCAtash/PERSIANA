# ۱۲ — Haft-Eghlim Design Language v2

> **وضعیت:** فاز ۰ و پایهٔ فاز ۱ پیاده‌سازی شد (افزایشی و بدون حذف هیچ بخش موجود).
> **نام رسمی:** Haft-Eghlim Design Language v2
> **زیرسیستم‌ها:** Gereh (هندسه) · Iwan (قاب) · Muqarnas (سلسله‌مراتب) · ChaharBagh (ریتم) · Tazhib (تزئین تحریریه) · Negar (تصویر) · Kashi (رنگ)

این سند «مرجع» زبان بصری v2 است: ستون‌ها، مقام‌های رنگی، تایپوگرافی، کتابخانهٔ نقش، کامپوننت‌ها، مفاهیم صفحه‌به‌صفحه، حرکت، تجربه‌های امضایی، حریم‌ها، نقشهٔ اجرا و معیار موفقیت. هر مورد پیاده‌سازی‌شده با ✅ و هر موردی که در فازهای بعد تکمیل می‌شود با ◻ مشخص شده است.

---

## ۰. اصل حاکم: افزایشی، بدون حذف

- هیچ کامپوننت، توکن، صفحه یا فایلی حذف نشد. `Card`، `Tabs`، `Lightbox`، `Timeline`، `Tooltip`، `PersianPattern` و بقیه دست‌نخورده‌اند.
- لایهٔ v2 در فایل‌های **جدید** زندگی می‌کند و از طریق `packages/ui/src/index.ts` صادر می‌شود.
- توکن‌های موجود بازتولید نمی‌شوند؛ `maqams.css` فقط توکن‌های معنایی را **بازنشانه‌گیری** می‌کند.
- تم ثابت هر صفحه (ADR-0003) حفظ می‌شود؛ «مقام» یک دمای نور است، نه تعویض تم.
- تولید SVG در زمان ساخت/رندر، بدون CDN، بدون فونت تجاری، بدون ردیابی.

### ترتیب بارگذاری CSS (هر دو Root Layout)

```css
tokens.css → ui.css → components.css → maqams.css → haft-eghlim.css
```

فایل‌های دخیل:

| فایل | نقش |
| --- | --- |
| `packages/design-tokens/src/maqams.css` | شش پالت مقام + پالت مواد + توکن‌های نستعلیق/حرکت + نگاشت `--color-*` |
| `packages/ui/src/styles/haft-eghlim.css` | همهٔ استایل‌های کامپوننت‌ها و نقش‌های v2 (فقط توکن) |
| `packages/ui/src/signature/HaftEghlim.tsx` | ۱۲ نقش هندسی + `KuficNumber` |
| `packages/ui/src/components/*` | کامپوننت‌های جدید |
| `design/review/gate-v2.mjs` | دروازهٔ طراحی خودکار v2 |

---

## ۱. زبان بصری ریشه‌دار — شش ستون

| ستون | ریشهٔ ایرانی | ترجمه به رابط | پیاده‌سازی |
| --- | --- | --- | --- |
| **گره (Gereh)** | گره‌چینی، ستاره‌های ۸/۱۰/۱۲پر | شبکهٔ پایه، فاصله، حاشیه | `GerehStar`، `--he-girih-cell`، `PersianPattern` موجود |
| **ایوان (Iwan)** | درگاه بلند، قوس جناغی | قاب Hero و Section | `IwanFrame`، `IwanHero`، `SectionOpener` |
| **مقرنس (Muqarnas)** | طاقچه‌های پله‌ای | Stepper، آبشار آیتم‌ها | `MuqarnasStepper`، `MuqarnasCascade`، stagger CSS |
| **چهارباغ (ChaharBagh)** | باغ چهاربخشی و محور آب | گرید دو/چهار محوره | `ChaharBaghGrid` |
| **آب و نور** | حوض، فواره، نورگیر | ripple، هالهٔ طلایی، گذار | `SangabNewsletter`، `HashtiTransition`، `BadgirProgress` |
| **ماده و بافت** | خشت، کاشی، گچ، لاجورد، طلا | بافت سطح، عمق، گرما | `--material-*` + `ArchCard` glaze + `GelimChips` |

نام‌گذاری رسمی زیرسیستم‌ها در کد با پیشوند `he-` و در توکن‌ها با `--he-*` است تا با `ui-` و توکن‌های موجود تضاد نداشته باشد.

---

## ۲. مقام‌های بصری (Maqam)

### ۲.۱. شش مقام

| مقام | حس | کاربرد پیش‌فرض | تم پایه |
| --- | --- | --- | --- |
| `lapis-night` — شب لاجوردی | شکوه، راز، آسمان شب | خانه / Hero | dark |
| `isfahan-turquoise` — فیروزهٔ اصفهان | گنبد، آب، سفر | کاوش / نقشه | dark |
| `adobe-sun` — خشت و آفتاب | یزد، کاشان، گرما | معماری / تاریخ | editorial |
| `garden-pomegranate` — باغ و انار | باغ ایرانی، انار، پسته | گالری / ژورنال | dark |
| `ivory-gold` — عاج و طلا | نسخهٔ خطی، تذهیب | جزئیات اثر | editorial |
| `marble-cinnabar` — مرمر و شنگرف | سنگ، مُهر، چاپ | صفحات ویژه / چاپ | editorial |

نگاشت پیش‌فرض: `dark → lapis-night` و `editorial → ivory-gold`. هر صفحه می‌تواند مقام خود را داشته باشد؛ هر بخش نیز می‌تواند با `<Maqam>` مقام محلی بگیرد.

### ۲.۲. استفاده

```tsx
import { Maqam, defaultMaqamForTheme } from '@persiana/ui';

// صفحه (در LocaleShell، سمت سرور؛ بدون flash)
<html data-theme="dark" data-maqam="isfahan-turquoise" />

// بخشی از صفحه
<Maqam name="garden-pomegranate" as="section">
  <SectionOpener title="نگارخانه" />
</Maqam>
```

`LocaleShell` اکنون prop اختیاری `maqam` می‌گیرد:

```tsx
<LocaleShell locale={locale} theme="dark" maqam="isfahan-turquoise">…</LocaleShell>
```

اگر داده نشود، `defaultMaqamForTheme(theme)` اعمال می‌شود. مقادیر مجاز از نوع `MaqamName` هستند و `isMaqamName` برای اعتبارسنجی در دسترس است.

### ۲.۳. پالت مواد

`maqams.css` یک واژگان مشترک برای طراح و کد تعریف می‌کند:

`--material-lapis` · `--material-turquoise` · `--material-gold-leaf` · `--material-adobe` · `--material-plaster` · `--material-paper` · `--material-pomegranate` · `--material-saffron` · `--material-pistachio` · `--material-indigo` · `--material-henna`

### ۲.۴. قواعد تضاد

- متن اصلی هر مقام ≥ ۷:۱ روی canvas.
- متن ثانویه، لینک و اکسنت متنی ≥ ۴٫۵:۱.
- اکسنت روی سطح‌ها برای متن درشت/گرافیک ≥ ۳:۱.
- نسخهٔ روشن‌تر اکسنت فقط برای عنوان درشت؛ متن ریز همیشه از اکسنت تیره‌تر استفاده می‌کند.
- وضعیت‌ها همیشه متن + رنگ دارند (نه فقط رنگ): `MaqamBadge` نمونه است.

---

## ۳. تایپوگرافی و خوشنویسی

| لایه | فونت | کاربرد | وضعیت |
| --- | --- | --- | --- |
| متن/بدنه | Amiri (موجود) | مقاله، توضیح | ✅ بدون تغییر |
| رابط | Lateef Persiana (موجود) | دکمه، فرم، برچسب | ✅ بدون تغییر |
| نمایش/شعر | `--font-nastaliq` = Gulzar → Noto Nastaliq Urdu → Amiri | اپیگراف، بیت حاشیه، نقل‌قول | ✅ فقط اکسنت |
| عنوان لاتین | Playfair Display (موجود) | نسخهٔ EN | ✅ بدون تغییر |
| اعداد | ارقام فارسی محتوا / لاتین فنی | — | ✅ `localizeDigits` |

### ایده‌های تایپوگرافیک

- **T-01 شعر در حاشیه** ✅ — `PoeticEpigraph` با `side="start|end"`، `lang="fa"`، نستعلیق، ترجمهٔ اختیاری.
- **T-02 کتیبهٔ شمارهٔ بخش** ✅ — `KuficNumber` هندسهٔ خالص (بدون فونت) و `InscriptionBand` برای سربرگ.
- **T-03 تقویم دوگانه** ◻ — ساختار در محتوا آماده است؛ نمایش سه‌لایه (شمسی/هجری/میلادی) در Tooltip در فاز ۲.
- **T-04 آسایش خواندن** ✅ — `ReadingComfort` اندازه و فاصلهٔ خط را روی `.prose-body` تغییر می‌دهد، نه تم را؛ ذخیرهٔ محلی و اعلام مؤدبانه.

> **قاعدهٔ آهنین:** نستعلیق هرگز بدنهٔ متن نیست. تنها یک قاعده در CSS از `--font-nastaliq` استفاده می‌کند (`.he-nastaliq`) و Design Gate v2 این را تضمین می‌کند.

---

## ۴. کتابخانهٔ نقش‌ها — «باغِ SVG»

همه در `packages/ui/src/signature/HaftEghlim.tsx`؛ همه `aria-hidden` به‌صورت پیش‌فرض، `currentColor`، بدون رنگ ثابت، بدون تصادف، با `data-sig` فقط در صورت `counted`.

| # | نقش | کامپوننت | کاربرد |
| --- | --- | --- | --- |
| ۰۱ | شمسه | `Shamsa` | بازکنندهٔ بخش، نشان ویژه |
| ۰۲ | گره ۸/۱۰/۱۲ | `GerehStar` | شبکه، حاشیه، نشانگر |
| ۰۳ | اسلیمی | `EslimiTendril` | جداکنندهٔ نرم، پس‌زمینه |
| ۰۴ | کاربندی | `KarbandiWeb` | سقف تصویری بخش معماری |
| ۰۵ | مقرنس | `MuqarnasCascade` | Stepper و ورود آبشاری |
| ۰۶ | بته‌جقه | `Boteh` | مسیر کاروان |
| ۰۷ | ترنج | `Toranj` | ایندکس قالی‌وار آثار |
| ۰۸ | محراب | `MihrabNiche` | قاب نقل‌قول/منبع |
| ۰۹ | هشتی | `HashtiOctagon` | گذار صفحه/آنبوردینگ |
| ۱۰ | بادگیر | `Badgir` | پیشرفت اسکرول |
| ۱۱ | قنات | `QanatChannel` | فهرست مطالب/پانوشت |
| ۱۲ | کتیبه | `InscriptionBand` | سربرگ بخش |

```tsx
<Shamsa size={64} counted />          // یک عنصر امضایی در صفحه
<GerehStar n={10} k={3} tone="secondary" />
<MuqarnasCascade strokeWidth={1.25} />
```

---

## ۵. کامپوننت‌ها — «از بنا تا دکمه»

همه در `packages/ui`، با Story و تست؛ هیچ کامپوننت موجودی حذف یا بازنویسی نشد.

| کامپوننت | الهام | نقش | وضعیت |
| --- | --- | --- | --- |
| `IwanHero` | ایوان | هیرو با قوس، عنوان، رسانه | ✅ |
| `IwanFrame` | ایوان | قاب هر بخش | ✅ |
| `SectionOpener` | کتیبه + شمسه | بازکنندهٔ بخش | ✅ |
| `ArchCard` | طاق‌نما | کارت با قوس و درخشش کاشی | ✅ |
| `MuqarnasStepper` | مقرنس | مراحل پله‌ای | ✅ |
| `HashtiTransition` | هشتی | گذار آرام محتوا | ✅ |
| `KashiTooltip` | کاشی لعابی | واژه‌نامه | ✅ |
| `MinaretTimeline` | مناره | گاه‌نگار | ✅ |
| `ChaharBaghGrid` | چهارباغ | گرید با جوی آب | ✅ |
| `CaravanseraiCarousel` | کاروانسرا | اتاق‌های مسیر | ✅ |
| `BazaarSearch` | بازار/تیمچه | جست‌وجو با رواق نتایج | ✅ |
| `SangabNewsletter` | سنگاب | خبرنامه با ripple | ✅ |
| `TazhibPullQuote` | تذهیب | نقل‌قول با شمسه | ✅ |
| `GelimFilterChips` | گلیم | چیپ فیلتر با بافت | ✅ |
| `BadgirProgress` | بادگیر | پیشرفت اسکرول | ✅ |
| `QanatTOC` | قنات | فهرست مطالب | ✅ |
| `MirrorWorkDivider` | آینه‌کاری | جداکنندهٔ درخشان | ✅ |
| `MaqamBadge` | مُهر | وضعیت محتوا | ✅ |
| `PoeticEpigraph` | حاشیهٔ نسخه | بیت در حاشیه | ✅ |
| `MihrabFrame` | محراب | قاب خلاصه/منبع | ✅ |
| `CompareSlider` | سابق/امروز | مقایسهٔ تصویری | ✅ |
| `ReadingComfort` | T-04 | آسایش خواندن | ✅ |
| `NegargarLightbox v2` | نگارگری | zoom/pan و کپشن | ◻ روی `Lightbox` موجود |
| `GirihLoader` | شمسه | لودر چرخان | ◻ `RosetteLoader` موجود پایه است |
| `MuqarnasTabs` | مقرنس | تب پله‌ای | ◻ `Tabs` موجود + CSS آماده |

### نمونه‌های استفاده

```tsx
<ArchCard
  href={`/works/${slug}`}
  title="تخت جمشید"
  meta="فارس · هخامنشی"
  badge={<Badge>فرهنگی</Badge>}
  media={<img src={src} alt="" />}
  aspect="3/4"
/>

<MinaretTimeline
  label="گاه‌نگار اثر"
  items={[{ id: 'a', label: '۱۹۷۹', title: 'ثبت جهانی', tag: 'تأییدشده' }]}
/>

<GelimChips
  label="فیلتر آثار"
  options={[{ value: 'all', label: 'همه', count: 12 }]}
  defaultValue="all"
/>
```

---

## ۶. صفحه‌به‌صفحه — بازطراحی مفهومی

### 🏠 خانه — «دروازه» (The Gateway)
- `IwanHero` با قوس جناغی و شمسه؛ عنوان موجود حفظ می‌شود. ✅ (کامپوننت آماده)
- «هفت‌اقلیم» به‌عنوان نوار هفت‌گانه در فاز ۲. ◻
- روایت اسکرولی سه‌پرده‌ای (طاق → ستون → نقشه) با `Reveal` موجود؛ بدون تأخیر LCP. ◻
- شمسه به‌عنوان جداکنندهٔ سکوت بین بخش‌ها. ✅

### 🏛 آثار — «بازار آثار» (The Bazaar)
- `ArchCard` + `GelimFilterChips`. ✅ (کامپوننت آماده؛ اتصال به WorksBrowser در فاز ۲)
- رفع orphan با گرید ۴ستونه در ≥۱۲۸۰px. ◻
- پیش‌نمایش سریع تصویر دوم بدون کلیک. ◻

### 📜 جزئیات اثر — «کتیبه و محراب»
- `MihrabFrame` برای «نگاه کلی». ✅
- `PoeticEpigraph` در حاشیه. ✅
- `MinaretTimeline` برای تاریخ و `KashiTooltip` برای واژه‌ها. ✅
- نوار اعتبار منابع با `Cite` موجود + `MaqamBadge`. ✅
- `CompareSlider` وقتی تصویر مجاز موجود شد. ✅ (کامپوننت آماده)

### 🗺 کاوش — «نقشهٔ هفت‌اقلیم»
- مقام `isfahan-turquoise` روی صفحه اعمال شد. ✅
- Timeline Scrubber و مسیر کاروان در فاز ۳. ◻
- پنل جزئیات جمع‌شونده و رفع تصادم برچسب‌ها. ◻

### 🖼 گالری — «نگارخانه»
- مقام `garden-pomegranate` روی صفحه اعمال شد. ✅
- `Toranj` برای ایندکس و `GelimFilterChips` برای بافت. ✅ (آماده)
- `NegargarLightbox v2` (zoom/pan) در فاز ۲ روی `Lightbox` موجود. ◻

### 📖 ژورنال — «دفتر»
- `QanatTOC`، `BadgirProgress`، `ReadingComfort` و `PoeticEpigraph`. ✅
- Empty state هدفمند «اولین مقاله در راه است». ◻

### 🏗 معماری — «کاربندی»
- مقام `adobe-sun` روی صفحه اعمال شد. ✅
- `KarbandiWeb` و `MuqarnasCascade` برای نمایش مفهوم. ✅
- صفحهٔ هر المان و آثار مرتبط در فاز ۳. ◻

### ❤️ علاقه‌مندی‌ها — «کاروانسرای من»
- `CaravanseraiCarousel` برای مجموعه‌ها. ✅ (آماده)
- export/import JSON و «چاپ برنامهٔ سفر من» در فاز ۳. ◻

### 🚪 درباره/تماس — «هشتی»
- `HashtiTransition` برای ورود آرام. ✅
- فرم تماس واقعی/`mailto` fallback. ◻

---

## ۷. حرکت و تعامل — «آب، نور، سایه»

همهٔ حرکت‌ها فقط زیر `prefers-reduced-motion: no-preference` و بدون تأخیر LCP/INP.

| کد | ایده | پیاده‌سازی | وضعیت |
| --- | --- | --- | --- |
| M-01 | کشش خوشنویسی | `--he-calligraphy-duration` + stroke-dashoffset در فاز ۲ | ◻ |
| M-02 | درخشش لعاب | `.he-archcard-glaze` + هاور/فوکوس | ✅ |
| M-03 | سایهٔ بادگیر | parallax کم در فاز ۲ | ◻ |
| M-04 | موج سنگاب | `.he-sangab-btn::after` ripple | ✅ |
| M-05 | دگردیسی گره | morph ۸→۱۰ در فاز ۳ | ◻ |
| M-06 | آبشار مقرنس | `MuqarnasStepper` + stagger CSS | ✅ |
| M-07 | گذار هشتی | `HashtiTransition` + clip-path octagon | ✅ |
| M-08 | طلوع فیروزه | `RosetteLoader` موجود + `--he-*` | ✅ (پایه) |

---

## ۸. تجربه‌های امضایی (Signature Experiences)

| کد | تجربه | وضعیت |
| --- | --- | --- |
| E-01 | سفر در زمان (اسکرابر هم‌زمان نقشه/کارت) | ◻ فاز ۳ |
| E-02 | بازسازی سابق/امروز | ✅ `CompareSlider` |
| E-03 | شعر و بنا | ✅ `PoeticEpigraph` + `TazhibPullQuote` |
| E-04 | نقشهٔ قالی (ترنج) | ✅ `Toranj` (آماده) |
| E-05 | صوت و روایت | ◻ `VideoFacade` موجود پایه است |
| E-06 | تقویم و ستاره (نوروز/یلدا/مهرگان) | ◻ فاز ۴ با مقام فصلی |
| E-07 | کتیبه‌ساز | ◻ فاز ۴ |
| E-08 | پوسترساز | ◻ فاز ۳/۴ با print stylesheet موجود |
| E-09 | مسیر کاروان | ✅ `CaravanseraiCarousel` (پایه) |
| E-10 | باغ صوتی | ◻ فاز ۴، opt-in |

---

## ۹. حریم‌ها و تضمین کیفیت

### دسترس‌پذیری
- هر نقش تزئینی `aria-hidden="true"` و `focusable="false"`.
- هر کنترل ≥ ۴۴px، focus ring مشترک، skip link موجود.
- Tooltip واژه‌نامه از `Tooltip` دسترس‌پذیر موجود استفاده می‌کند (hover + focus + Escape).
- وضعیت‌ها متن دارند، نه فقط رنگ.
- Storybook با `a11y: { test: 'error' }` اجرا می‌شود.

### RTL/LTR
- CSS فقط از logical properties استفاده می‌کند؛ Design Gate v2 وجود `margin-left/right`، `padding-left/right`، `left/right` و `text-align:left/right` را رد می‌کند.
- تنها استثنا `direction: ltr` روی `CompareSlider` است تا موقعیت اسلایدر با ورودی بومی هم‌خوان باشد.

### عملکرد
- SVG درون‌خطی، بدون تصویر اضافی؛ هیچ نقش جدیدی شبکه‌ای نیست.
- فونت نستعلیق فقط اکسنت و از فونت‌های OFL؛ زیرمجموعه‌سازی در فاز ۰/۲.
- هیچ کتابخانهٔ جدید JS اضافه نشد.
- `BadgirProgress` با rAF throttle و passive listener.
- `CompareSlider` تصاویر را با `width/height` می‌گیرد (CLS صفر).

### حریم خصوصی
- بدون CDN، بدون تله‌متری، بدون فونت خارجی.
- خبرنامه با `action` واقعی یا کاملاً محلی؛ بدون ارسال پنهان.
- `ReadingComfort` فقط `localStorage` محلی.

### Design Gate v2
`npm run design:gate:v2` این موارد را می‌سنجد:

1. شش مقام و نگاشت توکن‌ها.
2. صادرات CSS و همهٔ ماژول‌ها.
3. دوازده نقش و پیش‌فرض‌های a11y/بودجه.
4. CSS فقط توکن، فقط logical properties، نستعلیق محدود.
5. اتصال هر دو Layout، `LocaleShell`، سه صفحه، Storybook.
6. `use client` برای کامپوننت‌های دارای هوک.
7. حفظ `Card` و صادرات موجود.
8. وجود مستندات و گزارش.

خروجی: `docs/design/13-design-gate-v2.md` (خروج با کد ۱ در صورت شکست).

---

## ۱۰. نقشهٔ اجرا

| فاز | بازه | محتوا | وضعیت |
| --- | --- | --- | --- |
| فاز ۰ — حریم | ۳–۵ روز | توکن مقام، motion tokens، Gate v2، مستندات | ✅ |
| فاز ۱ — برد سریع | ۱–۲ هفته | ۱۲ نقش، ArchCard، Iwan، Tazhib، Gelim، Kashi، Hashti، T-04 | ✅ |
| فاز ۲ — امضایی | ۲–۴ هفته | IwanHero در خانه، BazaarSearch، MinaretTimeline، NegargarLightbox v2، ChaharBaghGrid، BadgirProgress، QanatTOC | ◻ (پایه‌ها ✅) |
| فاز ۳ — تجربه | ۴–۸ هفته | نقشهٔ تاریخی + Timeline، کاربندی، مسیر کاروان، AudioFacade، پوسترساز | ◻ |
| فاز ۴ — فصلی | مستمر | نوروز/یلدا/مهرگان، کتیبه‌ساز، باغ صوتی | ◻ |

---

## ۱۱. معیار موفقیت

- **زیبایی:** قبولی Design Gate v2 + ترجیح کاربر در تست ۵ نفره + افزایش زمان ماندگاری.
- **عملکرد:** LCP ≤ ۲٫۵s، CLS ≤ ۰٫۱، JS اولیه ثابت یا کمتر.
- **دسترس‌پذیری:** صفر خطای serious/critical در axe روی همهٔ مسیرها.
- **محتوا:** هر مقام حداقل یک اثر تأییدشده داشته باشد.

---

## ۱۲. نقشهٔ فایل‌ها

```
packages/design-tokens/src/maqams.css          شش مقام + مواد + نستعلیق + حرکت
packages/ui/src/styles/haft-eghlim.css         کامپوننت‌ها/نقش‌ها (فقط توکن)
packages/ui/src/signature/HaftEghlim.tsx       ۱۲ نقش + KuficNumber
packages/ui/src/components/
  Maqam.tsx  ArchCard.tsx  IwanFrame.tsx  ChaharBaghGrid.tsx
  Tazhib.tsx  KashiTooltip.tsx  GelimChips.tsx  MuqarnasStepper.tsx
  ReadingComfort.tsx  CompareSlider.tsx  BadgirProgress.tsx
  HashtiTransition.tsx  CaravanseraiCarousel.tsx
  SangabNewsletter.tsx  BazaarSearch.tsx
packages/ui/src/stories/haft-eghlim.stories.tsx
packages/ui/tests/haft-eghlim.test.tsx
design/review/gate-v2.mjs
docs/design/12-haft-eghlim-v2.md
docs/design/13-design-gate-v2.md               (تولیدشده)
```

### اتصال‌های انجام‌شده

- `apps/web/src/components/LocaleShell.tsx` → `data-maqam` سمت سرور.
- هر دو `(dark)/layout.tsx` و `(editorial)/layout.tsx` → بارگذاری دو CSS جدید.
- `explore` → `isfahan-turquoise`، `architecture` → `adobe-sun`، `gallery` → `garden-pomegranate`.
- `packages/ui/.storybook/preview.tsx` → toolbar مقام + بارگذاری CSS.

---

## ۱۳. مجوزها

- فونت‌های موجود (Amiri، Lateef) طبق ADR-0008 و SIL OFL 1.1.
- نستعلیق: Gulzar و Noto Nastaliq Urdu هر دو OFL؛ Amiri fallback. هیچ فونت تجاری ایرانی در این فاز بسته‌بندی نشد. در `LICENSES.md` ثبت شود و در فاز ۲ زیرمجموعه‌سازی انجام گیرد.
- همهٔ نقش‌ها هندسهٔ اصیل تولیدشده در همین مخزن‌اند؛ وابستگی تصویری بیرونی ندارند.

---

## ۱۴. چه چیزی عمداً تغییر نکرد

- `packages/design-tokens/scripts/build.mjs` و `dist/tokens.css` دست‌نخورده‌اند.
- `packages/ui/src/styles/components.css` و `ui.css` بازنویسی نشدند.
- API کامپوننت‌های موجود (`Card`, `Tabs`, `Lightbox`, `Timeline`, `Tooltip`, `Editorial`) تغییر نکرد.
- ساختار محتوا، مسیرها، static export و ADRها تغییر نکردند.

**نتیجه:** Haft-Eghlim v2 یک لایهٔ افزوده و قابل حذف است؛ اگر روزی کنار گذاشته شود، پروژهٔ v0.17.0 بدون هیچ شکافی به کار خود ادامه می‌دهد.
