# PERSIANA — Cover & Poster Collection / مجموعهٔ جلدها و پوسترها

Every image in this folder is drawn locally from PERSIANA's own palette (Persian black, deep lapis, antique gold, champagne), its Faravahar symbol and its bundled fonts (Cormorant Garamond, EB Garamond, Amiri and the Persian families). No external image, font or network request is used. The main README embeds the hero cover and all 44 posters; open [`review.html`](review.html) in a browser to browse the whole collection.

همهٔ تصویرهای این پوشه به‌صورت محلی و از پالت خودِ پرشینا (مشکی پارسی، لاجورد عمیق، طلای عتیقه، شامپاین)، نماد فرَوَهَر و فونت‌های بسته‌بندی‌شدهٔ آن (Cormorant Garamond، EB Garamond، Amiri و فونت‌های پارسی) ساخته شده‌اند. هیچ تصویر، فونت یا درخواست شبکهٔ خارجی استفاده نشده است. README اصلی کاور اصلی و هر ۴۴ پوستر را نمایش می‌دهد؛ برای دیدن همهٔ مجموعه، فایل [`review.html`](review.html) را در مرورگر باز کنید.

## What is inside / فهرست

| Collection | Files | Generator |
|---|---|---|
| Hero cover + 12 section posters | `cover.png`, `poster-01.png` … `poster-12.png` | `npm run readme:art` → [`scripts/readme-art.mjs`](../../../scripts/readme-art.mjs) |
| 20 page-pattern posters | `pages/page-01.png` … `pages/page-20.png` | `npm run readme:posters` → [`scripts/readme-posters.mjs`](../../../scripts/readme-posters.mjs) |
| 12 theme-family posters | `themes/theme-01.png` … `themes/theme-12.png` | `npm run readme:posters` → [`scripts/readme-posters.mjs`](../../../scripts/readme-posters.mjs) |
| Collection browser | `review.html` | static page, works from disk |

Regenerate after a web build (`npm run build` creates `apps/web/out`, which the page posters screenshot):

```bash
npm run build
npm run readme:art       # cover.png + poster-01…12.png
npm run readme:posters   # pages/ + themes/
```

## Hero cover and section posters / جلد اصلی و پوسترهای بخش‌ها

| File | Title | عنوان |
|---|---|---|
| `cover.png` | **PERSIANA** — Persian Heritage · Atlas of Iran | **پرشینا** — میراث پارسی · اطلس ایران |
| `poster-01.png` | 01 · Heritage of Iran | ۰۱ · میراث جهانی ایران |
| `poster-02.png` | 02 · Persepolis | ۰۲ · تخت جمشید |
| `poster-03.png` | 03 · Kings of Iran | ۰۳ · پادشاهان ایران |
| `poster-04.png` | 04 · Empires & Governments | ۰۴ · حکومت‌های ایران |
| `poster-05.png` | 05 · Bilingual by Design | ۰۵ · دوزبانه، از بنیاد |
| `poster-06.png` | 06 · The Reading Room | ۰۶ · اتاق خواندن |
| `poster-07.png` | 07 · One Token Source | ۰۷ · سیستم طراحی |
| `poster-08.png` | 08 · Static, Fast, Precise | ۰۸ · فرانت‌اند |
| `poster-09.png` | 09 · FastAPI & PostGIS | ۰۹ · بک‌اند و API |
| `poster-10.png` | 10 · Accessible by Default | ۱۰ · دسترسی‌پذیری |
| `poster-11.png` | 11 · Budgets That Hold | ۱۱ · کارایی |
| `poster-12.png` | 12 · Built to Stay Up | ۱۲ · دِو‌اوپس و پایش |

## Page-pattern posters / پوسترهای الگوی صفحه

Each poster frames a real screenshot of the Persian static export (1440 × 900, captured from `apps/web/out`) in a dark lapis-and-gold window, with its number, English title, Persian title, route and palette accent. Pages 19 and 20 are three-page plates so that every page route is represented.

هر پوستر، تصویر واقعی یک صفحهٔ فارسی از خروجی ایستا (۱۴۴۰ × ۹۰۰، گرفته‌شده از `apps/web/out`) را در قابی از لاجورد و طلا نشان می‌دهد، همراه با شماره، عنوان انگلیسی، عنوان فارسی، مسیر و رنگ شاخص. صفحه‌های ۱۹ و ۲۰ سه‌صفحه‌ای هستند تا همهٔ مسیرهای سایت پوشش داده شوند.

| File | Pattern | الگو | Route(s) |
|---|---|---|---|
| `pages/page-01.png` | Home — The Front Door | خانه — در ورودی | `/fa/` |
| `pages/page-02.png` | Works — Heritage Atlas | آثار — اطلس میراث | `/fa/works/` |
| `pages/page-03.png` | Works — Persepolis | اثر — تخت جمشید | `/fa/works/persepolis/` |
| `pages/page-04.png` | Kings — Kings of Iran | پادشاهان — پادشاهان ایران | `/fa/kings/` |
| `pages/page-05.png` | King — Cyrus the Great | پادشاه — کوروش بزرگ | `/fa/kings/cyrus-the-great/` |
| `pages/page-06.png` | Empires — Empires & Governments | حکومت‌ها | `/fa/empires/` |
| `pages/page-07.png` | Empire — The Achaemenids | حکومت — هخامنشیان | `/fa/empires/achaemenid/` |
| `pages/page-08.png` | Explore — Explore the Plateau | نقشه — کاوش فلات ایران | `/fa/explore/` |
| `pages/page-09.png` | Gallery — The Image Gallery | گالری تصاویر | `/fa/gallery/` |
| `pages/page-10.png` | Timeline — A Timeline of Iran | خط زمانی ایران | `/fa/timeline/` |
| `pages/page-11.png` | Dynasties — Dynasties at a Glance | دودمان‌ها در یک نگاه | `/fa/dynasties/` |
| `pages/page-12.png` | Compare — Compare the Reigns | مقایسهٔ پادشاهان | `/fa/compare/` |
| `pages/page-13.png` | Stories — Stories from the Atlas | داستان‌های اطلس | `/fa/stories/` |
| `pages/page-14.png` | Story — The Lamassu | داستان — لاماسو | `/fa/stories/persepolis-lamassu/` |
| `pages/page-15.png` | Journal — The Journal | نشریه | `/fa/journal/` |
| `pages/page-16.png` | Article — Ten World Heritage Works | مقاله — ده اثر میراث جهانی | `/fa/journal/ten-iranian-world-heritage-works/` |
| `pages/page-17.png` | Video — Moving Images | تصاویر متحرک | `/fa/video/` |
| `pages/page-18.png` | Favorites — Your Collection | مجموعهٔ شما | `/fa/favorites/` |
| `pages/page-19.png` | Editorial — About & Editorial | صفحه‌های ثابت — درباره، تماس، حریم خصوصی | `/fa/about/`, `/fa/contact/`, `/fa/privacy/` |
| `pages/page-20.png` | Design — The Design System | سیستم طراحی — طراحی، ایده‌ها، آزمایشگاه | `/fa/design/`, `/fa/design/ideas/`, `/fa/design/lab/` |

## Theme-family posters / پوسترهای خانوادهٔ تم

Each of the twelve art-and-architecture theme families gets its cinematic palette, a line ornament drawn for that family, and the four-colour strip (accent, secondary, tertiary, surface). The Persian and English names come from `packages/design-tokens/src/theme-families.source.json`.

هر یک از دوازده خانوادهٔ هنری‑معماری، پالت سینمایی خود، نقش‌مایهٔ خطی اختصاصی همان خانواده و نوار چهاررنگ (شاخص، مکمل، سوم، سطح) را دارد. نام‌های فارسی و انگلیسی از `packages/design-tokens/src/theme-families.source.json` خوانده می‌شوند.

| File | Family | خانواده | Ornament |
|---|---|---|---|
| `themes/theme-01.png` | Stone and Gold | سنگ و زر | Persepolis column with winged disc |
| `themes/theme-02.png` | Turquoise and Tile | فیروزه و کاشی | Eight-pointed tile rosette |
| `themes/theme-03.png` | Adobe and Sun | گل و آفتاب | Chogha Zanbil ziggurat and sun |
| `themes/theme-04.png` | Green Calm and Stone | آرامش سبز و سنگ | Pasargadae cypress avenue and portico |
| `themes/theme-05.png` | Relief and Cloud | سنگ‌نگاره و ابر | Bisotun cliff, relief panel and cloud |
| `themes/theme-06.png` | Fire and Mirror | آتش و آیینه | Takht-e Soleyman fire altar and halo |
| `themes/theme-07.png` | Basalt and Brick | سنگ سیاه و سرخ آجری | Armenian conical dome and pointed arches |
| `themes/theme-08.png` | Water and Mill | آب و آسیاب | Shushtar water wheel, arches and waves |
| `themes/theme-09.png` | Chahar Bagh | چهارباغ | Chahar Bagh garden plan |
| `themes/theme-10.png` | Mist and Green | مه و سبز | Hyrcanian forest and mist bands |
| `themes/theme-11.png` | Safavid Isfahani | اصفهانی | Safavid dome, minarets and meidan arch |
| `themes/theme-12.png` | Silver and Pearl | نقره و مروارید | Sasanian pearl roundel and winged crown |
