# خط محتوا و آمادگی انتشار — راهنمای مالک

این سند کارِ **مالک** است، نه کد: ترتیب درست پر کردن ادعاها و مجوزها تا اینکه آثار از `draft` به `published`
و سایت از `noindex` به `index` برسد. هیچ‌چیز اینجا خودکار «تأیید» نمی‌شود؛ هر ادعا فقط با **بازکردن صفحهٔ منبع
توسط مالک** و هر مجوز فقط با **دیدن اجازهٔ صریح تصویر** تأیید می‌شود.

## ۱. دو دروازهٔ متفاوت (مهم‌ترین نکتهٔ این سند)

| دروازه | شرط | ابزار |
|---|---|---|
| **MVP** (معیار خروجی فاز ۵) | ≥ ۳ اثر **منتشرشده** (`status: published`) READY | `npm run content:mvp` + `npm run content:release:mvp` |
| **release** (دروازهٔ استقرار) | **همهٔ** ۱۰ اثر READY + `_geo.yaml` تأییدشده | `npm run content:release` |

**READY یعنی** (هر چهار مورد با هم): ۱) هر ادعای `facts.md` منبع واقعی (نه `TODO`) و درجهٔ اطمینان غیر از
`unverified` دارد؛ ۲) `fa.mdx` وجود دارد؛ ۳) در `meta.yaml` هم `status: published` و هم `verified: true`؛
۴) هیچ تصویر `approved` بدون `license_verified` نیست.

> **تصمیم سیاست انتشار (اجرا شد — ۲۰۲۶-۱۲-۱۶):** `apps/web/scripts/release-check.ts` اکنون دو حالت دارد:
> `--gate=mvp` فقط آثار `status: published` را می‌سنجد و با ۳ اثر READY سبز می‌شود (همان قاعدهٔ
> `content-queue.py --mvp`)؛ `--gate=release` (پیش‌فرض) همان دروازهٔ سخت است (همهٔ ۱۰ اثر + `_geo.yaml`).
> `scripts/release-readiness.py` هم دقیقاً همین دو دروازه را جدا گزارش می‌کند (`--gate=mvp` / `--gate=release` /
> `--gate` = هر دو). در `deploy-production` هر دو گیت محتوا اجرا می‌شوند و **حالت نهایی** با متغیر مخزن
> `CONTENT_GATE` انتخاب می‌شود: مقدار `release` (پیش‌فرض) یا `mvp`. مختصات تأییدشده شرط **release** است، نه MVP.
> یعنی این بنبست برطرف شد: با ۳ اثر منتشرشده، انتشار MVP ممکن است در حالی که دروازهٔ release همچنان سخت می‌ماند.

## ۲. وضعیت فعلی (تولید خودکار — `docs/release/READINESS.md`)

| سنجه | مقدار |
|---|---|
| آثار READY | **۰ از ۱۰** |
| ادعاهای باز | **۷۳ از ۸۴** (۵۲ اولویت H) |
| تصاویر بدون مجوز تأییدشده | **۱۰۹ از ۱۰۹** |
| مختصات تأییدشده (`_geo.yaml`) | **خیر** (۳ اثر سری: باغ ایرانی، جنگل هیرکانی، مجموعه‌های ارمنی) |

## ۳. ترتیب پیشنهادی کار (کم‌هزینه‌ترین شروع)

### گام ۰ — تصویر وضعیت
```bash
npm run content:queue        # چه چیزی هر اثر را مسدود می‌کند (→ docs/phase-5/CONTENT-QUEUE.md)
npm run content:claims       # هر ادعای باز، ارزان‌ترین اثر اول (→ docs/phase-5/CLAIMS-QUEUE.md)
npm run release:readiness    # گزارش واحد آمادگی (→ docs/release/READINESS.md)
```

### گام ۱ — مجوز تصاویر (بزرگ‌ترین انسداد: ۱۰۹ تصویر)
```bash
npm run license:export       # پرکردن docs/phase-0/image-license-register.csv
#   → برای هر تصویر: صفحهٔ منبع را باز کنید، مجوز را بخوانید، ستون‌ها را پر کنید
npm run license:apply        # بازتاب ثبت CSV در media.yaml
npm run license:report       # خلاصهٔ وضعیت
npm run license:queue        # فهرست اقدام مجوز، اثر به اثر
npm run license:gate         # دروازهٔ سخت (عمداً تا کامل‌شدن قرمز است)
```

### گام ۲ — ادعاها (۷۳ ادعای باز)
```bash
npm run content:claims       # فهرست رتبه‌بندی‌شده در docs/phase-5/CLAIMS-QUEUE.md
#   → برای هر ادعا یک صفحهٔ واقعی پیدا کنید و Source/Confidence را در facts.md پر کنید
#   → ادعایی که منبع نمی‌گیرد، در زمان promotion از متن حذف می‌شود (باقی نمی‌ماند)
npm run content:promote -- <slug>     # fa.draft.md → fa.mdx (فقط وقتی همهٔ ادعاها منبع دارند)
npm run content:promote -- <slug> --dry-run
```

### گام ۲-الف — میز کار ادعاها (ویرایش ایمن و حسابرسی‌شده، بدون تأیید خودکار)

`scripts/claims-workbench.py` همان صف گام ۲ را به یک ویرایش ایمن تبدیل می‌کند: **هرگز ادعایی را خودکار تأیید
نمی‌کند** — فقط آنچه شما با منبع واقعی تأیید می‌کنید را در همان ردیف `facts.md` می‌نویسد، با پشتیبان زمان‌دار و یک
خط `audit.jsonl`.

```bash
npm run content:claims:workbench -- list            # هر ادعای باز، ارزان‌ترین اثر اول (بدون تغییر فایل)
npm run content:claims:workbench -- list --json     # همان، ماشین‌خوان
npm run content:claims:workbench -- show <slug> <n> # نمایش یک ادعا با وضعیت فعلی
npm run content:claims:workbench -- verify <slug> <n> \
  --source-url https://whc.unesco.org/en/list/1222/ \
  --accessed 2026-01-01 --confidence confirmed|probable|disputed \
  [--note "…"] [--dry-run]
npm run content:claims:workbench -- verify --from-csv rows.csv [--dry-run]   # دسته‌ای
```

- **fail-closed**: منبع غیر http(s)، میزبان placeholder/محلی، تاریخ نامعتبر/آینده، مقدار `unverified`، هر نشانهٔ
  `TODO/TBD/FIXME/XXX`، و ادعای ناشناخته یا ازپیش‌حل‌شده (بدون `--force`) رد می‌شوند.
- **ایمن**: فقط همان یک ردیف بازنویسی می‌شود؛ بقیهٔ بایت‌های فایل (و `LF`/`CRLF`) دست‌نخورده می‌مانند. پیش از نخستین
  تغییر، پشتیبان در `docs/content-work/backups/facts/<slug>/` و یک خط در `docs/content-work/audit.jsonl` ثبت می‌شود.
- **دستی‌بودن حفظ می‌شود**: این ابزار `meta.yaml`، `fa.mdx` یا `media.yaml` را دست نمی‌زند و `status`/`verified` را
  ست نمی‌کند؛ آن تصمیم مالک است (`content:promote` + ویرایش دستی).
- تست: `npm run claims-workbench:test` (۲۲ تست؛ از جمله تطابق شمار ادعاهای باز با `content-queue` روی مخزن واقعی).

### گام ۳ — تأیید دستی و مختصات
- پس از خواندن متن نهایی، خودتان در `meta.yaml` و frontmatter `status: published` و `verified: true` را ست کنید.
- برای ۷ اثر تک‌سایتی، مختصات رسمی در `_geo.yaml` هست؛ برای ۳ اثر سری، مختصات هر مؤلفه را از صفحهٔ رسمی
  Maps بردارید و آن‌گاه `_geo.yaml → verified: true` را فقط با تأیید خودتان بگذارید.

### گام ۴ — بستن دروازه
```bash
npm run content:queue        # READY چقدر است؟
npm run release:readiness    # گزارش واحد
npm run content:mvp          # دروازهٔ MVP (≥۳ اثر منتشرشده) — content-queue
npm run content:release:mvp  # دروازهٔ MVP — همان قاعده روی محتوای بارگذاری‌شده
npm run content:release      # دروازهٔ release (همهٔ آثار + مختصات)
npm run release:readiness:gate        # دروازهٔ deploy (هر دو با هم)
npm run release:readiness:mvp         # فقط دروازهٔ MVP
```

### گام ۵ — متن انگلیسی (اختیاری برای index شدن)
هر اثر منتشرشده بدون متن انگلیسی، صفحهٔ EN آن `noindex` می‌ماند و در sitemap نمی‌آید. متن انگلیسی را با
`npm run royal:en` (کارگاه متن رویال) بسازید/بررسی کنید.

## ۴. چرا این ترتیب؟

- **مجوز اول** است چون ۱۰۹ تصویر در برابر ۸۴ ادعا، و چون مجوز یک «بله/خیر ساده» است (باز کردن یک صفحه).
  ادعاها بیشتر وقت می‌برند (جست‌وجو + قضاوت).
- **متن‌ها آخر** می‌آیند چون promotion فقط وقتی معنا دارد که ادعاها منبع گرفته باشند.
- **همهٔ ابزارها یک منطق READY مشترک دارند** (content-queue / release-readiness / `release-check.ts`) و
  `scripts/test-release-readiness.py` ثابت می‌کند این‌ها روی مخزن واقعی **هیچ‌وقت واگرا نمی‌شوند**؛
  `apps/web/tests/release-gate.test.ts` هم هر دو حالت MVP/release را روی فیکسچرهای مصنوعی می‌سنجد.

## ۵. چک‌لیست مالک (به ترتیب)

- [ ] `docs/phase-0/image-license-register.csv` پرشده و `npm run license:apply && npm run license:report` سبز
- [ ] هر ادعای `facts.md` منبع + درجهٔ اطمینان دارد (۰ عدد `TODO`/`unverified`)
- [ ] `fa.mdx` هر اثر منتشرشده موجود است (`npm run content:promote`)
- [ ] `status: published` + `verified: true` در متای آثار منتشرشده
- [ ] `_geo.yaml → verified: true` پس از گرفتن مختصات ۳ اثر سری
- [ ] دروازهٔ مناسب را در `deploy-production` انتخاب کنید: متغیر مخزن `CONTENT_GATE` = `release` (پیش‌فرض) یا `mvp`
- [ ] متن انگلیسی آثار منتشرشده (برای index شدن EN)
- [ ] About/Privacy/Contact بازبینی و `CONTACT_EMAIL` و `PRODUCTION_SITE_URL` ست شد
- [ ] سپس (و فقط سپس) `npm run release:readiness:gate` سبز → انتشار با تگ `v1.0.0`

## ۶. شتاب‌دهندهٔ محتوا — کم‌هزینه‌ترین مسیر (بدون تأیید خودکار)

سه ابزار بالا «چه چیزی مانده» را می‌گویند؛ این ابزار «از کجا شروع کنیم تا زودتر به دروازه برسیم» را می‌گوید و
بستهٔ کار هر اثر را می‌سازد. هیچ‌چیز را تأیید یا ویرایش نمی‌کند.

```bash
npm run content:accelerate -- simulate   # → docs/phase-5/READY-SIM.md : مدل هزینه + سه اثر ارزان تا MVP
npm run content:accelerate -- batch      # → docs/content-work/batch/INDEX.md + <slug>.md برای هر ۱۰ اثر
                                         #   + docs/phase-0/licence-todo.csv (همهٔ تصاویر بی‌مجوز، ارزان‌ترین اثر اول)
npm run content:accelerate -- review     # → docs/phase-5/REVIEW-FLAGS.md : تناقض‌های داده‌ای (نه صحت تاریخی)
npm run content:accelerate -- all        # هر سه
```

- **مدل هزینه صریح است** (هر ادعا ۳، هر مجوز ۱، promotion ۲، پرچم انتشار ۱ — در `scripts/content-accelerate.py`).
  این اعداد قضاوت‌اند؛ اگر با آن‌ها موافق نیستید، همان ثابت‌ها را عوض کنید تا رتبه‌بندی هم عوض شود.
- **همان قاعدهٔ READY** در `content:queue` استفاده می‌شود و `scripts/test-content-accelerate.py` ثابت می‌کند این
  دو روی مخزن واقعی واگرا نمی‌شوند (یک منبع حقیقت، نه دو نظر).
- `batch` فقط **چک‌لیست** است؛ پر کردنش کار شماست. `review` مثلاً «تأییدشده ولی بدون مجوز» را پیدا می‌کند که یک
  خطای داده‌ای است، نه یک ادعای تاریخی.
- خروجی `simulate` امروز ۰ از ۱۰ READY و هزینهٔ کل ۳۵۸ نقطه را نشان می‌دهد؛ عددها را به‌عنوان **برآورد** بخوانید.

## ۷. فایل‌های مرتبط

- گزارش واحد: `docs/release/READINESS.md` (`npm run release:readiness`)
- صف محتوا: `docs/phase-5/CONTENT-QUEUE.md` (`npm run content:queue`)
- صف ادعاها: `docs/phase-5/CLAIMS-QUEUE.md` (`npm run content:claims`)
- میز کار ادعاها: `scripts/claims-workbench.py` (`npm run content:claims:workbench`) — لاگ حسابرسی: `docs/content-work/audit.jsonl` · پشتیبان‌ها: `docs/content-work/backups/facts/`
- ثبت مجوز: `docs/phase-0/image-license-register.csv`
- چک‌لیست انتشار: `docs/release/RELEASE-CHECKLIST.md`
- عمل مالک روی هر اثر: `docs/content-work/<slug>.md`
- بستهٔ کاری و شبیه‌ساز: `docs/content-work/batch/INDEX.md` · `docs/phase-5/READY-SIM.md` · `docs/phase-5/REVIEW-FLAGS.md`
- عملیات و آماده‌سازی: `docs/phase-9/DEVOPS.fa.md`
