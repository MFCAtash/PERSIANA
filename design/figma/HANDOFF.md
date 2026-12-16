# تحویل Figma ↔ کد — چک‌لیست (تولید خودکار)

تولید با `npm run figma:handoff`. نسخهٔ توکن‌ها: **1.1.0** · وضعیت: **✅ ساختار توکن‌ها سالم است**.

این سند دو بخش دارد که باید از هم جدا بمانند: **آنچه ماشین می‌تواند اثبات کند** (سالم‌بودن توکن‌ها و
هم‌خوانی پلاگین) و **آنچه فقط انسان می‌تواند تأیید کند** (صنعت بصری). هرگز با «تولید شد» جای دومی را پر نکنید.

## ۱. توکن‌ها (اثبات‌شده ماشینی)

**7** مجموعه · **151** متغیر · 37 رنگ پایه · 56 ارجاع (alias) · 77 متغیر دومُدی.

| مجموعه | حالت‌ها | متغیر | رنگ | عدد | متن |
|---|---|---|---|---|---|
| Primitives | Value | 37 | 37 | 0 | 0 |
| Theme | Dark Luxury / Editorial | 41 | 41 | 0 | 0 |
| Spacing | Value | 16 | 0 | 16 | 0 |
| Radius | Value | 7 | 0 | 7 | 0 |
| Typography | Mobile / Desktop | 36 | 0 | 30 | 6 |
| Motion | Value | 9 | 0 | 5 | 4 |
| Breakpoints | Value | 5 | 0 | 5 | 0 |

## ۲. ورود توکن‌ها به Figma

- **مسیر A (توصیه‌شده):** افزونهٔ Tokens Studio → `packages/design-tokens/dist/tokens-studio.json`؛ ست‌ها: `global`، `dark`، `editorial`؛ تم‌ها: `Dark Luxury` و `Editorial`.
- **مسیر B:** Figma Desktop → Plugins → Development → Import plugin from manifest… → `design/figma/plugin/manifest.json` → Run.
- اگر Figma از چند حالت پشتیبانی نکند، پلاگین پیام «Mode limit» می‌دهد (شکست نمی‌کند)؛ آن‌وقت مسیر A.

## ۳. ساختار فایل (باید ساخته شود)

صفحه‌ها: `Cover` · `Foundations` · `Brand` · `SVG Library` · `Components` · `Patterns (Hero, Listing)` · `Pages`

## ۴. کامپوننت‌ها (همه با هر دو تم و LTR/RTL)

- [ ] Button
- [ ] Badge
- [ ] Filter chip
- [ ] Header nav
- [ ] HeritageCard
- [ ] Footer
- [ ] Lightbox
- [ ] Input
- [ ] Breadcrumb
- [ ] Facts box
- [ ] Pull quote
- [ ] TOC
- [ ] Timeline
- [ ] Map pin
- [ ] Gallery tile
- [ ] Note
- [ ] Hero arch frame
- [ ] Card (arch crop)

هر کامپوننت باید **Default، Hover، Focus، Active، Disabled** داشته باشد؛ دکمه/کارت همچنین **Loading**، و فیلتر/ناوبری **Selected**. حالت‌ها
نباید به‌جای variantهای واقعی کپی شوند؛ از Component Properties (`label`, `icon`, `loading`) استفاده کنید.

## ۵. قاعده‌های سخت (از `docs/design/05-components.md`)

- رنگ/فاصله/شعاع/حرکت **فقط** از توکن‌ها؛ هیچ مقدار خارج از توکن.
- فوکوس: حلقهٔ ۲px `focus.ring` با آفست ۲px `focus.offset`؛ هرگز حذف نشود.
- جهت: ویژگی‌های منطقی (`padding-inline`, `inset-inline-start`)؛ آیکون‌های جهت‌دار آینه، بقیه نه.
- ناحیهٔ لمس ≥ ۴۴px؛ رنگ هرگز تنها نشانه نباشد (متن/آیکون هم بیاید).
- کپشن تصویر **همیشه** اعتبار عکاس و مجوز را نشان می‌دهد (بخشی از قصهٔ محصول).

## ۶. معیار «انجام‌شده» (داوری شما)

| بررسی | کی | ☐ |
|---|---|---|
| همهٔ صفحه‌ها و کامپوننت‌ها ساخته و نام‌گذاری‌شده‌اند | طراح | ☐ |
| هر دو تم روی یک frame با تغییر تم عوض می‌شود | طراح | ☐ |
| هر دو جهت LTR/RTL بازبینی شده | طراح | ☐ |
| هیچ رنگ/فاصلهٔ دستی بیرون از توکن نیست | بازبین | ☐ |
| «حس معماری ایران بدون کلیشه» تأیید شد | بازبین | ☐ |
| لینک فایل `.fig` اینجا ثبت شد | طراح | ☐ |

شاهد بصری: `design/components/components-sheet.html` و `design/components/components-extended.html` (رندرشده با همان توکن‌ها).
پس از ساخت فایل، پیوند آن را در همین سند ثبت کنید تا تحویل واقعی (نه فقط مشخصات) قابل ارجاع باشد.

مرجع‌ها: `design/figma/README.md` · `docs/design/05-components.md` · `docs/design/06-figma-build-guide.md`.
