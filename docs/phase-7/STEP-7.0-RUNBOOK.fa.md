# گام ۷.۰ تا ۷.۳ — بستن راستی‌آزمایی (روی ماشین شما، با اینترنت)

تا اینجا هیچ‌چیز از کد فاز ۵ تا ۷ نصب، type-check، build یا در مرورگر اجرا نشده است. از نسخه 0.16.0 کل زنجیره با **یک دستور** اجرا می‌شود و همهٔ خروجی‌ها در یک فایل zip جمع می‌شود.

## ۱. پیش‌نیاز
Node 22، Python 3.10+، Docker (فقط برای baselineهای visual)، اینترنت.
```bash
cd persiana
pip install -r requirements.txt
npm run phase7:plan          # فقط فهرست گام‌ها را نشان می‌دهد (بدون اجرا)
```

## ۲. اجرای کامل (۷.۰ تا ۷.۳ و ۷.۶)
```bash
npm run phase7:run
```
ترتیب: doctor ← install (و ساخت `package-lock.json`) ← tokens/contrast/fixtures ← lint ← typecheck ← unit با coverage ← ratchet ← build ← smoke + ds + net ← links/hreflang/sitemap ← perf ← CSP ← SBOM ← npm audit ← Storybook ← Playwright (e2e + axe) ← Lighthouse CI ← review:shots ← پر کردن اعداد Case Study ← `phase7:check`.
**هیچ گامی بقیه را متوقف نمی‌کند** (مگر با `--stop`)، چون یک خطا معمولاً چند گام بعدی را هم می‌شکند و ما هر دو را می‌بینیم.

گزینه‌ها:
- `-- --quick` بدون e2e، Lighthouse، Storybook و عکس‌ها
- `-- --browsers` ماتریس Firefox، WebKit، Pixel 7، iPhone 14 (۷.۲)
- `-- --docker` baselineهای visual در Docker (۷.۱؛ ابتدا تصاویر را ببینید و بعد commit کنید)
- `-- --only=build,links` فقط گام‌های نام‌برده

## ۳. چه چیزی را بفرستید
فقط یک فایل: `docs/phase-7/phase7-return-pack.zip` (گزارش اجرا، `phase7-check.txt`، perf، coverage، manifest Lighthouse، SBOM، PROBLEMS.md). نیازی به حدس زدن علت نیست؛ اولین گام شکست‌خورده معمولاً توضیح بقیه است.

## ۴. بعد از سبز شدن
1. `package-lock.json` و `coverage-baseline.json` را commit کنید.
2. بررسی ظاهر: `docs/phase-5/review-shots/` (هدر در ۱۰۲۴px، سرریز افقی، RTL، تصویر شکسته، لمس ۴۴px).
3. baselineهای visual: `npm run phase7:run -- --only=visual --docker` (فقط پس از تأیید ظاهر).
4. `npm run case-study:fill` اعداد واقعی را در Case Study می‌گذارد؛ هر سلولی که داده ندارد `[MEASURE]` می‌ماند.
5. `npm run phase7:check` را بزنید؛ فقط ردیف‌های `[owner]` باید باقی بمانند.
