# فاز ۹ — اتصال استقرار (git remote → Cloudflare → دامنه) — runbook فارسی

این سند همان کاری است که اکنون **باز** مانده: مخزن هیچ remote ندارد، هیچ حساب Cloudflare وصل نیست، هیچ دامنه‌ای
ثبت نشده و هیچ‌یک از ۱۰ workflow هرگز اجرا نشده است. پیش از هر استقرار، `npm run deploy:preflight` را اجرا کنید؛
تا وقتی خروجی **GO** نشود، استقرار واقعی انجام نمی‌شود.

> **اصل:** preflight فقط **می‌خواند** (git، ابزارها، فایل‌ها) و هیچ‌چیز را تغییر نمی‌دهد. تنها با `--online` دو
> بررسی شبکه (DNS دامنه و `/health/ready` API) اضافه می‌شود.

## ۰. preflight را چطور بخوانیم

```bash
npm run deploy:preflight                 # جدول فارسی/انگلیسی، ۱۸ بررسی
npm run deploy:preflight -- --json       # ماشین‌خوان (برای CI)
npm run deploy:preflight -- --md         # docs/phase-9/PREFLIGHT.md
npm run deploy:preflight -- --online     # DNS + API readiness هم بررسی شود
npm run deploy:preflight -- --soft       # هرگز exit≠0 (برای selftest)
```

خروجی سه وضعیت دارد: **OK**، **FAIL** (الزامی؛ استقرار را متوقف می‌کند)، **SKIP** (بدون `--online`) و **WARN**
(نگاه کنید، مانع نیست). جمع‌بندی یا `GO` است یا `NO-GO` با فهرست «قدم‌های بعدی». اگر همهٔ الزامی‌ها OK باشند و
فقط بررسی‌های آنلاین در دسترس نباشند، جمع‌بندی `(optional)` است — نه GO کامل. **SKIP هرگز PASS نیست.**

## ۱. git remote (پیش‌نیاز همه‌چیز)

```bash
git remote add origin git@github.com:<owner>/<repo>.git
# یا اگر هنوز مخزن GitHub ندارید:
gh repo create <owner>/<repo> --private --source=. --remote=origin --push
git push -u origin release/p0-hygiene
```

پس از این، همهٔ ۱۰ workflow در GitHub دیده می‌شوند (ولی تا وقتی secret/variable نباشند، deployها بی‌صدا skip می‌شوند).

## ۲. حساب Cloudflare و توکن

1. در Cloudflare یک حساب بسازید و دامنه را add کنید (یا از دامنهٔ موجود استفاده کنید).
2. **Account ID** را از داشبورد (کنار نام حساب) بردارید.
3. یک **API Token** با دسترسی حداقلی بسازید: `Account → Cloudflare Pages → Edit` برای همان حساب. چیز بیشتری ندهید.
4. توکن را **هرگز** در مخزن نگذارید؛ فقط secret است.

## ۳. تنظیم متغیرها و رازها (یک‌بار)

```bash
# رازها (secret) — خوانده‌شدنی نیستند:
gh secret set CLOUDFLARE_API_TOKEN
gh secret set CLOUDFLARE_ACCOUNT_ID
gh secret set ALERT_WEBHOOK_URL        # اختیاری: هشدار uptime

# متغیرها (variable) — قابل مشاهده:
gh variable set DEPLOY_TARGET       --body cloudflare
gh variable set CF_PAGES_PROJECT    --body persiana
gh variable set CF_STORYBOOK_PROJECT --body persiana-storybook   # اختیاری
gh variable set PRODUCTION_SITE_URL --body https://persiana.example   # دامنهٔ نهایی، https و بدون مسیر
gh variable set CONTACT_EMAIL       --body security@persiana.example
gh variable set CONTENT_GATE        --body release   # یا mvp برای انتشار با معیار فاز ۵ (≥۳ اثر منتشرشده)
```

**preflight از کجا می‌خواند:** ابزار `deploy:preflight` وقتی `gh` احراز هویت شده و remote وجود دارد، متغیرها را با
`gh variable list --json name,value` و رازها را فقط با **نام** از `gh secret list` می‌خواند. پس اجرای دقیق همین
دستورها کافی است و **نیازی نیست مقادیر را در shell export کنید**. مقدار محیطی محلی بر مقدار مخزن مقدم است. اگر
`gh` در دسترس نباشد یا remote نباشد، هر تنظیم به‌صورت صریح «missing» گزارش می‌شود، با همان فرمان درست
(برای متغیر `gh variable set` و برای راز `gh secret set`).

**چرا `CONTENT_GATE` مهم است:** `deploy-production` دو گیت محتوا را اجرا می‌کند؛ `CONTENT_GATE` تعیین می‌کند
دروازهٔ نهایی کدام باشد: `release` (پیش‌فرض؛ همهٔ ۱۰ اثر + `_geo.yaml` تأییدشده) یا `mvp` (فقط ≥۳ اثر
منتشرشده READY — معیار خروجی فاز ۵). مقدار نامعتبر، job را با خطا متوقف می‌کند. جزئیات: `docs/content-work/README.fa.md`.

**چرا `DEPLOY_TARGET` حیاتی است:** در workflowها، deploy jobها شرط `if: vars.DEPLOY_TARGET == 'cloudflare'`
دارند. بدون آن، jobها **بی‌صدا skip می‌شوند** — نه خطا، نه استقرار. preflight همین را FAIL می‌کند.

## ۴. دامنه و DNS

- در Cloudflare، یک رکورد `CNAME` برای دامنه به `<project>.pages.dev` بسازید (یا دامنه را از Pages وصل کنید).
- **HTTPS را اجباری کنید** (Always Use HTTPS). `PRODUCTION_SITE_URL` باید همان origin نهایی باشد
  (`https://…`، بدون `/` انتهایی، بدون مسیر) — چون `security.txt` و canonical از آن ساخته می‌شوند.
- پس از propagate شدن DNS، `npm run deploy:preflight -- --online` باید «DNS resolves» را OK بدهد.

## ۵. بررسی پیش از استقرار

```bash
npm run deploy:preflight -- --online
```

انتظار: همهٔ FAILها رفع شده باشند. سپس تست‌های آفلاین:

```bash
npm run selftest:tools
npm run typecheck && npm run lint && npm test
```

## ۶. اجرای workflowها (به ترتیب)

```bash
gh workflow run ci.yml
gh workflow run security.yml
gh workflow run deploy-staging.yml        # پیش‌نمایش staging
gh workflow run deploy-production.yml     # نیازمند تأیید محیط production
```

`deploy-production` خودش دروازه‌های محتوا/مجوز/audit/CSP و تأیید مالک را دوباره می‌گذراند. اگر محتوا ناقص باشد،
**قبل از** انتشار متوقف می‌شود؛ همین ویژگی است که استقرار را امن می‌کند. دروازهٔ نهایی محتوا با متغیر مخزن
`CONTENT_GATE` انتخاب می‌شود (`release` پیش‌فرض، یا `mvp`).

## ۷. بازگردانی (اگر بد شد)

بازگردانی = استقرار مجدد تگ قبلی از راه همان دروازه:

```bash
npm run rollback -- --list
npm run rollback -- --to=v<tag>          # پیش‌فرض dry-run؛ فرمان gh را چاپ می‌کند
npm run rollback -- --to=v<tag> --execute
```

## ۸. آنچه هنوز فقط با شما ممکن است

| کار | لازم است |
|---|---|
| remote و اجرای workflowها | دسترسی GitHub |
| توکن/حساب Cloudflare | حساب واقعی |
| دامنه + HTTPS | ثبت دامنه + DNS |
| `PRODUCTION_SITE_URL` | دامنهٔ نهایی |
| `CONTACT_EMAIL` | ایمیل پایش‌شدهٔ افشا |
| تأیید محیط production | دسترسی محیط در GitHub |

شاهد اینکه این‌ها انجام نشده‌اند: `docs/phase-9/PREFLIGHT.md` (تولید خودکار؛ اکنون NO-GO) و بخش ۷
`docs/phase-9/DEVOPS.fa.md`. پس از انجام، preflight را دوباره بزنید و همین فایل را با تاریخ GO به‌روز کنید.