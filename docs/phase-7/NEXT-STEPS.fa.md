# گام‌های بعدی فرانت‌اند — یک فهرست مرتب (v0.17.0)

وضعیت عددی: `npm run progress` ← `docs/PROGRESS.md`. هر گام زیر فقط وقتی «انجام‌شده» است که خروجی‌اش را دیده باشید؛ «نوشته‌شده» یعنی کد/سند هست، نه اینکه کار می‌کند.

| # | گام | چه کسی | فرمان / سند | خروجی که باید ببینید |
|---|---|---|---|---|
| 1 | اجرای واقعی (۷.۰) | شما (دستگاه خودتان) | `npm run phase7:run` — راهنما: `STEP-7.0-RUNBOOK.fa.md` | `docs/phase-7/phase7-return-pack.zip` را برای من بفرستید |
| 2 | رفع خطاهای اجرا، بازبینی screenshotها، baseline بصری | من (روی خروجی گام ۱) + شما (داوری بصری) | `npm run review:shots`, `npm run e2e:docker -- --update` | `PROBLEMS.md` خالی؛ baselineها commit شده |
| 3 | ممیزی‌ها (۷.۱ تا ۷.۳) | شما اجرا، من رفع | `npm run phase7:run -- --browsers`, `npm run csp:enforce`, `npm run sbom` | `npm run phase7:check`: ستون build/security همه PASS |
| 4 | محتوا: ۳ اثر اول | شما (منبع‌یابی)، ابزار فقط چک‌لیست | `npm run content:brief` ← `docs/content-work/<slug>.md`؛ سپس `content-promote.py <slug>` | `npm run content:mvp` با خروج ۰ (≥ ۳ اثر READY) |
| 5 | طراحی: Figma، ۷.۴، تست کاربر ۲ (۷.۱۱) | شما | `docs/phase-7/FIGMA-COMPARE.md`, `docs/phase-6/USER-TEST-2.md` | جدول مقایسه پر شده؛ ۵ تستر روی staging |
| 6 | انتشار (۷.۵ و ۷.۶) | شما (دامنه/هاست/تأیید)، workflow آماده | `docs/phase-7/DEPLOY-RUNBOOK.md`, `npm run case-study:fill` | تگ `v1.0.0`؛ Case Study بدون `[MEASURE]` |

ترتیب واقعی: ۱ ← ۲ ← ۳ سری است. ۴ و ۵ موازی با آن‌ها پیش می‌روند. ۶ فقط پس از سبز بودن ۳، READY بودن ≥ ۳ اثر و تأیید مجوز تصاویر آن اثرها.

## چیزی که کد نمی‌تواند جایگزین شود
- منبع واقعی برای هر ادعا، مجوز واقعی هر عکس، شناسهٔ یونسکو و مختصات تأییدشده.
- فایل Figma، تستر واقعی، دامنه و هاست.
- اجرای واقعی روی ماشین شما؛ تا آن موقع درصد «اثبات‌شده» پروژه پایین می‌ماند.
