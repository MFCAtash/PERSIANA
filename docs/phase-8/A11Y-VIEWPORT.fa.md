# دسترس‌پذیری چندمقصد و چک‌لیست دستی

این سند توضیح می‌دهد که `npm run a11y:audit` ( `apps/web/scripts/a11y-audit.mjs` ) حالا روی **چند viewport** اجرا می‌شود و چک‌لیست دستی برای آن چیزهایی است که axe در Chromium نمی‌تواند تشخیص دهد.

## ۱. چه چیزی اتوماسیونی انجام می‌شود

- ابزار: `node scripts/a11y-audit.mjs` (یا `npm run a11y:audit -w @persiana/web`).
- تگ‌های axe: `wcag2a`, `wcag2aa`, `wcag21a`, `wcag21aa`؛ همهٔ شدت‌ها (critical/serious/moderate/minor) گزارش می‌شوند؛ خروج ۱ وقتی critical یا serious وجود داشته باشد (یا `--strict` با هر violation).
- viewports (پیش‌فرض): `mobile` (390×844)، `tablet` (768×1024)، `desktop` (1280×800).
- `reducedMotion: 'reduce'` ثابت است؛ برای تست حرکت (reduced motion off) باید صدور جدید انجام شود.
- تعداد checks = تعداد صفحه‌ها × تعداد viewports (مثلاً ۱۶۶ × ۳ = ۴۹۸).

گزینه‌های جدید:

```bash
npm run a11y:audit -- --viewports=mobile,desktop   # فقط دو viewport
npm run a11y:audit -- --viewports=mobile --json=out/a11y.json
npm run a11y:audit -- --filter=persepolis --viewports=tablet
```

پارامترهای مقداردهی (تولید‌شده در `apps/web/scripts/lib/a11y-viewports.mjs`، تستشده): `parseViewports` نام‌های شناخته‌شده (`mobile|tablet|desktop`) را می‌پذیرد و نام ناشناخته با خطا fail می‌کند.

CI (`.github/workflows/ci.yml`) این ابزار را روی تمام صفحه‌ها و سه viewport اجرا می‌کند (گیت chromium در آن job اضافه شد).

## ۲. چک‌لیست دستی (حدود ۱۵ دقیقه؛ لازم نیست axe را تکمیل کند)

| دستی | چک | pass criteria |
|---|---|---|
| کیبورد | در هر صفحه `Tab` تا پایان می‌رود، فوکوس فوکوس‌کننده در هر تاریکی/غیر فعال به visible می‌شود، skip link اولین تاریک است، ترتیب تاریک با خروج از حالت فرود/منطقه درست است | |
| تک‌تک | دکمه‌های آیکون (زمان/باز و بسته) نام accessible دارند (aria-label یا متن) | |
| Contrast | هر متن ≥ ۴٫۵:۱ در هر viewport | |
| تصاویر | هر `<img>` یا `<svg>` با `alt` (تصویر بدون نمایه) یا `aria-hidden="true"` (غیر-تک می‌تواند) | |
| زبان و RTL | با ناوبری جاگیر به زبان دیگر (در آدرس) و با RTL فارسی بررسی می‌شود | |
| Reduced motion | با reduced motion فعال، انیمیشن‌ها (اسلاید شو، کاروسل، lightbox) غیرفعال/کم حرکت‌اند | |
| زوم | زوم ۲۰۰٪ همه صفحه‌ها بدون افقی اسکرول/پرش | |
| Target اندازه | تمام کنترل‌های تعاملی ≥ ۴۴×۴۴ px | |
| Screen reader | با NVDA/VoiceOver: home → یکی از کارها → صفحه اثر → نقشه (alternative برای نقشه) | |
| سرعت | LCP روی موبایل ≤ ۲۵۰۰ ms | |

یافته‌ها را در `docs/phase-7/browser-results.md` ثبت کنید (دستگاه، نسخه، یافته، فیصل).

## ۳. فصل‌های مرتبط

- `apps/web/e2e/a11y.spec.ts` — گیت sampled (serious/critical فقط) در e2e job.
- `docs/phase-7/BROWSER-MATRIX.md` — ماتریس دستگاه/browser و مرورگرهای اضافه.
- `docs/phase-8/SEARCH-EVAL.fa.md` و `docs/phase-8/API-CONTRACT.fa.md` — گیت‌های عددی اخیر.

## ۴. ابزارهای تست

- `node apps/web/scripts/test-a11y-viewports.mjs` — تست parseViewports و تنظیم viewports (به `selftest:tools` اضافه شد).
