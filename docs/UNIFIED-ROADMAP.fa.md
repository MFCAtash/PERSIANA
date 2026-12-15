# نقشه راه یکپارچه — از وضعیت فعلی (v0.17.0) تا نسخه ۲٫۰٫۰

> **به‌روزرسانی 2026-12-16:** این سند نقشهٔ تاریخی 2026-11-15 است. وضعیت واقعی و اندازه‌گیری‌شده در `docs/STATUS.md` و `docs/PROGRESS.md` است؛ فازهای ۰ تا ۷ اجرا و سبز شده‌اند و فاز ۸ (بک‌اند FastAPI + PostGIS) روی PostgreSQL 18.7 + PostGIS 3.7.0 اجرا و تأیید شده است. تنها بخش بازِ فاز ۸ استقرار staging با `NEXT_PUBLIC_USE_API` است (نیازمند دامنه/سکرت).

این سند فازهای باقی‌مانده را در **یک مسیر** جمع می‌کند. منبع حقیقت برای جزئیات هر گام همان اسناد فاز است (`docs/phase-7/`، `docs/release/`، نقشه راه v6.5). درصدها: `npm run progress` ← `docs/PROGRESS.md`.

## ۱. الان کجاییم
- **فاز فعال:** ۷٫۰ — «اجرای واقعی». فازهای ۰ تا ۴ در کد کامل‌اند، ۵ و ۶ و ۶b نوشته‌شده‌اند، ابزار فاز ۷ نوشته و آفلاین خودآزمایی شده است.
- **نوشته‌شده ≈ ۵۹٪ · اجراشده/تأییدشده ≈ ۲۰٪** (مدل `progress-model.json`).
- هنوز هیچ‌وقت `npm install`، `tsc`، `next build`، Playwright، axe یا Lighthouse اجرا نشده است. کد نوشته‌شده ولی اجرانشده بالقوه خطا دارد.

## ۲. مسیر یکپارچه

| مرحله | کار | کی | پیش‌نیاز | معیار پایان |
|---|---|---|---|---|
| **A** | اجرای واقعی ۷٫۰: `npm install` ← `npm run phase7:run` | شما | ماشین با اینترنت، Node از `.nvmrc` | `docs/phase-7/phase7-return-pack.zip` ساخته شد |
| **B** | رفع خطاهای اجرا، baseline بصری | Claude روی خروجی A + داوری بصری شما | A | `PROBLEMS.md` خالی؛ build سبز؛ baselineها commit |
| **C** | ممیزی‌ها: e2e، axe، Lighthouse، ماتریس مرورگر، CSP، SBOM | شما اجرا، Claude رفع | B | `npm run phase7:check` بدون FAIL در ستون build/security |
| **D** | محتوا (موازی با A–C): ۳ اثر اول (تخت جمشید، باغ ایرانی، تخت سلیمان) | شما (منبع‌یابی) | `docs/content-work/*.md` | `npm run content:mvp` با ≥ ۳ اثر READY |
| **E** | مجوز تصاویر آن ۳ اثر (+۵ تصویر مجاز و یک Hero برای هر اثر) | شما | رجیستر `docs/phase-0/image-license-register.csv` | `npm run license:gate` برای ۳ اثر PASS |
| **F** | متن‌های ثابت (About/Privacy/Contact) + ایمیل تماس + دامنه و هاست | شما | — | `OWNER-DECISIONS.fa.md` بند ۳ و ۴ بسته |
| **G** | طراحی: فایل Figma (۲٫۶)، مقایسه ۷٫۴، تست کاربر دور ۲ روی staging | شما | staging از C | جدول `FIGMA-COMPARE.md` پر؛ ۵ تستر |
| **H** | **انتشار v1.0.0** (۷٫۵ و ۷٫۶): production، Storybook عمومی، Case Study | شما + workflow | C و D و E و F | تگ `v1.0.0`؛ Case Study بدون `[MEASURE]` |
| **I** | **فاز ۸ — بک‌اند:** FastAPI + PostGIS + Alembic + seed از `content/`، endpointهای جست‌وجو/نقشه/health، Pytest + Schemathesis | Claude + شما | H؛ `api/openapi.yaml` | `NEXT_PUBLIC_USE_API` روی staging روشن؛ قطع API ⇒ بازگشت به شاخص ایستا |
| **J** | **فاز ۹ — DevOps کامل و نسخه ۲٫۰٫۰:** Docker/Nginx/HTTPS کل پشته، Backup/Restore، Rollback، Monitoring، Trivy، SBOM کامل | Claude + شما | I | چک‌لیست بخش ۱۴ نقشه راه تأیید؛ تگ `v2.0.0` |
| **K** | پس از v2: اطلس کامل (۲۹ اثر)، تور ۳۶۰/سه‌بعدی، حساب کاربری و نظرات (فقط با تأیید صریح؛ طبق «خارج از Scope») | شما تصمیم | J | — |

**ترتیب واقعی:** A → B → C سری است. D، E، F، G موازی‌اند. H فقط وقتی C سبز و D/E/F بسته باشند. I و J بعد از H.

## ۳. دو مسیر بحرانی
1. **فنی:** A (اجرای واقعی). تا آن اتفاق نیفتد درصد «تأییدشده» عملاً حرکت نمی‌کند و ممکن است خطاهای build پنهان باشد.
2. **محتوایی:** منبع‌یابی ۸۴ ادعا و مجوز ۸۱ تصویر. کد جایگزین این‌ها نیست؛ بدون ≥ ۳ اثر READY انتشار v1.0.0 ممکن نیست.

## ۴. ایده‌های ارتقا (فهرست کامل در گزارش تحلیل)
ایده‌ها خارج از Scope رسمی v1.0.0 هستند مگر با تأیید شما:
- **کامپوننت‌ها:** پانوشت/ارجاع درون‌متنی (Citation) که به Sources list لینک شود؛ Accordion؛ Toast؛ Select/Combobox؛ Popover؛ Compare slider؛ Callout/Pull-quote؛ Stat card.
- **UX:** مقایسهٔ دو اثر؛ نوار زمان روی نقشه؛ مسیر بازدید از علاقه‌مندی‌ها؛ دورنمای چاپ/PDF هر اثر؛ تولید تصویر OG در build؛ حالت خواندن متمرکز؛ تاریخ هجری شمسی/میلادی.
- **بک‌اند:** جست‌وجوی تقریبی (pg_trgm) با normalizeFa، endpoint «نزدیک من»، rate-limit، ETag/کش، Health با نسخهٔ شاخص.
