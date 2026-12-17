# Archived poster collection — legacy v1 / آرشیو مجموعهٔ پوسترها

These 32 images (20 page-pattern posters and 12 theme-family posters) were replaced by the curated 15-piece **Gate of the Atlas** collection in `docs/media/covers/`. They are retained here for reference only and are not embedded in the README. Regenerate them with `npm run readme:posters:legacy` (screenshots `apps/web/out`, so run `npm run build` first).

این ۳۲ تصویر (۲۰ پوستر الگوی صفحه و ۱۲ پوستر خانوادهٔ تم) با مجموعهٔ گزیدهٔ ۱۵ اثری **دروازهٔ اطلس** در `docs/media/covers/` جایگزین شده‌اند. آن‌ها فقط برای مراجعه این‌جا نگه داشته شده‌اند و در README نمایش داده نمی‌شوند. بازسازی با `npm run readme:posters:legacy` انجام می‌شود (از `apps/web/out` اسکرین‌شات می‌گیرد، پس ابتدا `npm run build`).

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
