# PERSIANA — Cover & Plate Collection / مجموعهٔ جلد و پوسترها

**Gate of the Atlas / دروازهٔ اطلس** — one hero cover and fourteen plates, fifteen original pieces in total. Every image is drawn locally from PERSIANA's own palette (deep lapis, Persian black, antique gold, champagne and turquoise), its Faravahar symbol, its bundled fonts (Cormorant Garamond, EB Garamond, Amiri and the Persian families) and real screenshots of the Persian static export (`apps/web/out`). No external image, font, CDN or network request is used. The main README embeds the cover and all fourteen plates; open [`review.html`](review.html) in a browser to browse the set.

**دروازهٔ اطلس** — یک کاور اصلی و چهارده پوستر، در مجموع پانزده اثر اصلی. هر تصویر به‌صورت محلی از پالت خودِ پرشینا (لاجورد عمیق، مشکی پارسی، طلای عتیقه، شامپاین و فیروزه‌ای)، نماد فرَوَهَر، فونت‌های بسته‌بندی‌شده (Cormorant Garamond، EB Garamond، Amiri و فونت‌های پارسی) و اسکرین‌شات واقعی خروجی ایستای فارسی (`apps/web/out`) ساخته شده است. هیچ تصویر، فونت، CDN یا درخواست شبکهٔ خارجی استفاده نشده است. README اصلی کاور و هر چهارده پوستر را نمایش می‌دهد؛ برای دیدن مجموعه، فایل [`review.html`](review.html) را در مرورگر باز کنید.

## What is inside / فهرست

| Collection | Files | Generator |
|---|---|---|
| Hero cover + 14 plates | `cover.png`, `poster-01.png` … `poster-14.png` | `npm run readme:art` → [`scripts/readme-art.mjs`](../../../scripts/readme-art.mjs) |
| Collection browser | `review.html` | static page, works from disk |
| Archived earlier sets | `archive/legacy-v1/` | `npm run readme:posters:legacy` → [`scripts/readme-posters.mjs`](../../../scripts/readme-posters.mjs) |

Regenerate after a web build (`npm run build` creates `apps/web/out`, which the generator screenshots):

```bash
npm run build
npm run readme:art                 # cover.png + poster-01…14.png
npm run readme:art -- --only=cover,02   # rebuild selected pieces while iterating
```

## Hero cover / جلد اصلی

| File | Title | عنوان |
|---|---|---|
| `cover.png` | **PERSIANA** — Gate of the Atlas · 2400 × 1350 | **پرشینا** — دروازهٔ اطلس · ۲۴۰۰ × ۱۳۵۰ |

The cover frames the real Persian homepage in a golden iwan, indexes eight major sections with real thumbnails, and closes with the atlas statistics: 10 UNESCO works, 22 kings, 9 empires and 12 theme families.

کاور، صفحهٔ اصلی واقعی فارسی را در یک ایوان طلایی قاب می‌کند، هشت بخش اصلی را با تصویر بندانگشتی واقعی فهرست می‌کند و با آمار اطلس پایان می‌یابد: ۱۰ اثر میراث جهانی، ۲۲ پادشاه، ۹ حکومت و ۱۲ خانوادهٔ تم.

## The fourteen plates / چهارده پوستر

| File | Title | عنوان | Subject |
|---|---|---|---|
| `poster-01.png` | 01 · Heritage of Iran | ۰۱ · میراث جهانی ایران | `/fa/works/` — the heritage atlas index |
| `poster-02.png` | 02 · Persepolis | ۰۲ · تخت جمشید | `/fa/works/persepolis/` — featured vertical slice |
| `poster-03.png` | 03 · Kings of Iran | ۰۳ · پادشاهان ایران | `/fa/kings/` — the royal archive |
| `poster-04.png` | 04 · Empires & Governments | ۰۴ · حکومت‌های ایران | `/fa/empires/` — dynasties and governments |
| `poster-05.png` | 05 · Explore the Plateau | ۰۵ · کاوش فلات ایران | `/fa/explore/` — the accessible map |
| `poster-06.png` | 06 · A Timeline of Iran | ۰۶ · گاه‌شمار ایران | `/fa/timeline/` — three thousand years in order |
| `poster-07.png` | 07 · The Image Gallery | ۰۷ · گالری تصاویر | `/fa/gallery/` — captioned image galleries |
| `poster-08.png` | 08 · The Reading Room | ۰۸ · اتاق خواندن | `/fa/journal/` — long-form essays and sources |
| `poster-09.png` | 09 · The Design System | ۰۹ · سیستم طراحی | `/fa/design/` — one token source, twelve families |
| `poster-10.png` | 10 · Stone, Tile & Sun | ۱۰ · سنگ، کاشی و آفتاب | Theme families I: Persepolis stone, Naqsh tile, Chogha adobe, Pasargadae green |
| `poster-11.png` | 11 · Relief, Fire & Water | ۱۱ · سنگ‌نگاره، آتش و آب | Theme families II: Bisotun stone, Takht fire, Armenian basalt, Shushtar water |
| `poster-12.png` | 12 · Garden, Mist & Silver | ۱۲ · باغ، مه و نقره | Theme families III: Persian garden, Hyrcanian mist, Safavid Isfahani, Sasanian silver |
| `poster-13.png` | 13 · FastAPI & PostGIS | ۱۳ · بک‌اند و API | Read-only API contract, 16 routes, PostgreSQL/PostGIS and the FileRepository fallback |
| `poster-14.png` | 14 · Quality Without Exceptions | ۱۴ · کیفیت، بدون استثنا | Local verification chain: 627 unit tests, 326 E2E journeys, 504 axe checks, 0 violations |

Plates 01–09 use real screenshots of the Persian static export; plates 10–12 read each family's palette and names directly from `packages/design-tokens/src/theme-families.source.json`; plate 13 diagrams the documented API; plate 14 reports the locally measured verification chain and states openly that hosted CI is the next gate, not a passed one. Nothing in these plates claims release verification that has not happened.

پوسترهای ۰۱ تا ۰۹ از اسکرین‌شات واقعی خروجی ایستای فارسی استفاده می‌کنند؛ پوسترهای ۱۰ تا ۱۲ پالت و نام هر خانواده را مستقیماً از `packages/design-tokens/src/theme-families.source.json` می‌خوانند؛ پوستر ۱۳ قرارداد مستند API را ترسیم می‌کند؛ و پوستر ۱۴ زنجیرهٔ تأیید محلی را گزارش می‌دهد و صریح می‌گوید که CI میزبانی‌شده گام بعدی است، نه گامی که با موفقیت گذرانده شده باشد. هیچ‌کدام از این پوسترها تأیید انتشار یا راستی‌آزمایی‌ای را که رخ نداده ادعا نمی‌کنند.

## Archived earlier collection / مجموعهٔ بایگانی‌شدهٔ پیشین

The earlier 20 page-pattern posters and 12 theme-family posters (32 images) are kept in [`archive/legacy-v1/`](archive/legacy-v1/README.md) for reference and are no longer embedded in the README or presented as the current collection. They can still be regenerated with `npm run readme:posters:legacy`.

بیست پوستر الگوی صفحه و دوازده پوستر خانوادهٔ تم از مجموعهٔ پیشین (۳۲ تصویر) برای مراجعه در [`archive/legacy-v1/`](archive/legacy-v1/README.md) نگه داشته شده‌اند و دیگر در README نمایش داده نمی‌شوند یا به‌عنوان مجموعهٔ فعلی معرفی نمی‌شوند. بازسازی آن‌ها همچنان با `npm run readme:posters:legacy` ممکن است.
