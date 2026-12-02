# ۱۴ — الحاقات انتخابشده توسط صاحب پروژه

پس از نمایش بصری پیشنمایشها (تمها، فونتها و قابلیتها)، موارد زیر انتخاب شدند و **همه بهصورت افزوده به پروژه اضافه گردیدند**.

## ۱) سه تم/پسزمینهٔ جدید (مجموع مقامها: ۹)

| مقام | نام فارسی | تم | الگوی پسزمینه |
| --- | --- | --- | --- |
| `carpet-lapis` | قالیِ لاجورد | dark | ترنج قالی + گره ۸پر (SVG data-URI، طلا/فیروزه با شفافیت کم) |
| `kashi-turquoise` | کاشیِ فیروزه | dark | شبکهٔ موزاییک کاشی (لاجوردی/طلایی) |
| `carpet-cinnabar` | قالیِ شنگرف | editorial | لوزیهای قالی سرخ و طلا بر عاج |

الگوها در `packages/design-tokens/src/maqams.css` بهصورت `--he-bg-pattern` تعریف و روی `body` و `.ui-maqam` اعمال میشوند. هیچ تصویر خارجی یا CDNای وجود ندارد.

استفاده:

```tsx
<Maqam name="carpet-lapis">…</Maqam>
<html data-theme="dark" data-maqam="kashi-turquoise" />
```

## ۲) فونت نستعلیق (OFL)

- `packages/fonts/src/Gulzar/Gulzar-Regular.ttf` + `OFL.txt` (SIL OFL 1.1).
- `packages/fonts/nastaliq.css` (جدا از `fonts.css` تولیدشده) با `font-family: 'Gulzar'`.
- `sync-to-web.mjs` فونت و CSS را به `apps/web/public/fonts` کپی میکند.
- `LocaleShell` استایل `nastaliq.css` را بارگذاری میکند؛ Storybook آنرا ایمپورت میکند.
- `--font-nastaliq` ابتدا Gulzar، سپس Noto Nastaliq Urdu، سپس Amiri است و **فقط** در `.he-nastaliq` (اپیگراف/شعر/نقلقول) بهکار میرود.

> شهرزاد بهدلیل مجوز تجاری احتمالی اضافه نشد؛ در صورت تأیید مجوز میتوان آنرا بههمان شیوه اضافه کرد.

## ۳) هشت قابلیت متصلشده

| قابلیت | پیادهسازی | محل اتصال |
| --- | --- | --- |
| مقایسهٔ سابق/امروز | `CompareSlider` + `apps/web/src/lib/restoration.ts` | صفحهٔ اثر (فقط در صورت وجود جفت تصویر تأییدشده) |
| نقشهٔ قالی | `CarpetIndex` + `Toranj` | صفحهٔ آثار |
| مسیر کاروان | `CaravanseraiCarousel` + `apps/web/src/lib/caravan-routes.ts` | صفحهٔ کاوش، زیر نقشه |
| شعر در حاشیه | `PoeticEpigraph` + `apps/web/src/lib/poetry.ts` | صفحهٔ اثر |
| پوسترساز چاپی | `PosterMaker` (SVG، دانلود + چاپ) | صفحهٔ درباره |
| روایت صوتی | `AudioFacade` + `apps/web/src/lib/narration.ts` | صفحهٔ اثر (فقط با فایل تأییدشده) |
| آسایش خواندن | `ReadingComfort` | کنار ابزارهای مقاله |
| مقام فصلی | `SeasonalMaqam` + `html[data-season]` | `LocaleShell` (نوروز/یلدا/مهرگان) |

پیامهای موردنیاز (`carpetIndex`، `poeticMargin`، `readingComfort`، `compareTitle`، `audioTitle`) به `messages/fa.json` و `messages/en.json` اضافه شدند.

## ۴) تضمین کیفیت

```bash
npm run design:gate:v2   # 35/35 PASS
```

- ۴۰ تست Vitest در `packages/ui/tests/haft-eghlim.test.tsx` (همه PASS).
- ۲۰ فایل منبع UI با `strict` و `noUncheckedIndexedAccess` تایپچک شدند.
- الگوها self-hosted، فونت OFL، بدون CDN و بدون ردیابی.

همه موارد بالا additiveاند؛ `use client` فقط در کامپوننتهای دارای هوک است و هیچ کامپوننت موجودی حذف یا بازنویسی نشد.
