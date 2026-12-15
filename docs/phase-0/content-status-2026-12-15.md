# گزارش وضعیت محتوا — خروجی تازهٔ ابزارها (2026-12-15)

این گزارش هیچ متن تاریخی تازه‌ای تولید نمی‌کند؛ فقط خروجی‌های امروزِ ابزارهای مخزن روی فایل‌های واقعی است:
`pilot:status`، `content:queue`، `media:intake` (dry-run)، `license:report`، `license:gate`، `content:mvp` و `scripts/phase0-check.py`.
فایل‌های تولیدشدهٔ به‌روزشده: `docs/phase-0/pilot-status.md`، `docs/phase-5/CONTENT-QUEUE.md` (بدون تغییر نسبت به نسخهٔ قبلی)،
`docs/phase-0/image-license-status.md` و `docs/phase-0/phase0-exit-check.md`.

## تیتر واقعی امروز

| معیار | نتیجه |
|---|---|
| اثر READY | **0 از 10** (معیار خروج فاز ۵: ≥ 3) |
| ادعاهای facts تأییدشده | **0 از 84** (همهٔ 84 ادعا هنوز `unverified`؛ 56 ادعای H) |
| فیلدهای الزامی غایب در frontmatter | **40** (در هر 10 اثر: `unesco_id`, `coordinates`, `voice`, `sources`) |
| تصویر approved (override مالک) | **109 از 109** |
| مجوزِ تأییدشده | **0 از 109** |
| تصویر آمادهٔ انتشار | **0** |
| تصویر مسدودکننده | **24** (23 واترمارک + 1 غیرعکاسی) |
| عکس تازه در inbox | **0** (`content/media-inbox/` فقط README دارد) |
| دروازهٔ مجوز انتشار | **FAIL** — هر 10 اثر NOT READY (خروج 1) |
| دروازهٔ MVP محتوا | **FAIL** — 0 از 3 اثر READY لازم (خروج 1) |
| بررسی خروج فاز ۰ | PASS 5 · OWNER 9 · WARN 0 · FAIL 0 |

نکتهٔ مهم: `approved` در `media.yaml` تصمیم مالک است و **مجوز را تأیید نمی‌کند**. تا وقتی برای هر عکس
`source_url` و `author` و مجوز مجاز ثبت و پس از بررسی صفحهٔ منبع `license_verified=yes` نشود،
هیچ اثری آمادهٔ انتشار عمومی نیست (`docs/phase-0/image-license-status.md`).

## جدول یکپارچهٔ هر اثر

| # | slug | ادعای باز (H) | کلمه/بخش | تصویر approved/لازم | مجوز تأییدشده | مسدود | نقش‌های غایب (از intake) | READY |
|---|---|---|---|---|---|---|---|---|
| 1 | persepolis | 11/11 (2) | 512/5 | 17/5 | 0 | 1 | portrait-crop | no |
| 2 | pasargadae | 8/8 (4) | 401/5 | 13/5 | 0 | 2 | — | no |
| 3 | chogha-zanbil | 9/9 (6) | 462/5 | 8/5 | 0 | 1 | portrait-crop | no |
| 4 | bisotun | 7/7 (5) | 466/5 | 8/5 | 0 | 3 | — | no |
| 5 | takht-e-soleyman | 7/7 (5) | 389/5 | 8/5 | 0 | 2 | portrait-crop | no |
| 6 | naqsh-e-jahan | 9/9 (6) | 525/5 | 15/5 | 0 | 2 | — | no |
| 7 | armenian-monastic-ensembles | 8/8 (6) | 590/6 | 6/5 | 0 | 1 | overview-aerial, detail | no |
| 8 | shushtar-hydraulic-system | 8/8 (6) | 515/5 | 7/5 | 0 | 1 | — | no |
| 9 | persian-garden | 9/9 (8) | 733/5 | 19/5 | 0 | 8 | — | no |
| 10 | hyrcanian-forests | 8/8 (8) | 486/6 | 8/5 | 0 | 3 | portrait-crop | no |

همهٔ 10 اثر: `status=draft`، `verified=False`، بدون `fa.mdx`، بدون بدنهٔ انگلیسی.
کم‌ادعاترین اثرها برای شروع: `bisotun` و `takht-e-soleyman` (هرکدام 7 ادعا)؛ ولی هر دو 5 ادعای H و مجوز صفر دارند،
پس «ساده‌ترین» به‌معنای آماده نیست.

## مشکلات خودکار تصاویر (از license register)

| مشکل | تعداد تصویر |
|---|---|
| no-source (`source_url` خالی) | 109 |
| no-author (`author` خالی) | 109 |
| licence-missing-or-not-allowed | 109 |
| low-res (ضلع کوتاه < 800px) | 81 |
| WATERMARK | 23 |
| hero<1600w (در ثبت مجوز؛ intake برای فایل تازه Hero زیر 2400px را هم رد می‌کند) | 10 |
| non-photo? | 1 |

## چه چیزی در اسناد قبلی کهنه بود و اصلاح شد

- `pilot-status.md` قدیمی، شمارش approved شش اثر را کمتر از واقعیت نشان می‌داد (مثلاً persepolis ‏10 به‌جای 17،
  naqsh-e-jahan ‏8 به‌جای 15)؛ بازتولید شد.
- `phase0-exit-check.md`: بند P0-2 از «81 تصویر» به **109 تصویر** اصلاح شد؛ P0-3b (WOFF2) اکنون ✅ است (جمع: 5 PASS · 9 OWNER).
- سربرگ فعلی `docs/STATUS.md`: «0/81 verified» به **0/109** اصلاح شد (ارجاع‌های تاریخیِ داخل لاگِ زمان‌دار دست نخورده‌اند).
- عدد 81 که در اسناد قدیمی به‌عنوان مجموع تصاویر چرخ می‌خورد، امروز فقط تعداد تصاویر کم‌وضوح (81) است؛ مجموع واقعی 109 است.

## رفع اشکال ابزار (کرش خروجی فارسی روی ویندوز)

`scripts/pilot-status.py` و `scripts/phase0-check.py` بعد از نوشتن فایل، هنگام `print` روی کنسول cp1256 با
`UnicodeEncodeError` می‌مردند و خروج 1ِ گمراه‌کننده می‌دادند. هر دو با `sys.stdout.reconfigure(encoding='utf-8')`
اصلاح شدند و اکنون خروج 0 می‌دهند؛ محتوای فایل‌های تولیدشده بدون تغییر منطقی بازتولید شده است.

## اقدام‌های بعدی مالک (به ترتیب، بدون متن اختراعی)

1. **ادعاها:** هر 84 ادعای `facts.md`ها را با منبع واقعی راستی‌آزمایی کنید (اول 56 ادعای H)؛ فقط پس از ثبت منبع،
   اعتماد را از `unverified` تغییر دهید.
2. **مجوزها:** گردش `license:export` ← پر کردن `source_url/author/license/license_version/attribution_text` در CSV از
   صفحهٔ واقعی منبع ← `license:apply` ← `license:report`. ‏`license_verified=yes` فقط پس از بررسی واقعی منبع.
3. **جایگزینی مسدودها:** 24 تصویر (23 واترمارک + 1 غیرعکاسی) با اصلِ مجازدار جایگزین شود؛ ورود فقط از
   `content/media-inbox/` با نام `{slug}__{role}__{nn}.ext` و اجرای `media:intake`.
4. **وضوح:** نسخهٔ بزرگ‌تر برای 81 تصویر کم‌وضوح؛ Hero هر اثر دست‌کم 1600px (ثبت مجوز) و برای intake تازه ≥ 2400px.
5. **نقش‌های غایب:** `portrait-crop` برای persepolis، chogha-zanbil، takht-e-soleyman و hyrcanian-forests؛
   ‏`overview/aerial` و `architectural-detail` برای armenian-monastic-ensembles.
6. **فراداده:** برای هر 10 اثر، `unesco_id` (تأیید برابر صفحهٔ رسمی یونسکو طبق ADR-0007؛ فعلاً کاندیداست)،
   `coordinates`، `voice` و `sources` در frontmatter تکمیل شود.
7. **تبلیغ اثر:** پس از رفع مسدودهای همان اثر، `content-promote.py <slug>`؛ هدف مرحله: دست‌کم 3 اثر READY
   (`content:mvp` خروج 0) و `license:gate` سبز پیش از انتشار عمومی.

## بازتولید

```bash
npm run pilot:status      # -> docs/phase-0/pilot-status.md
npm run content:queue     # -> docs/phase-5/CONTENT-QUEUE.md (READY 0/10)
npm run media:intake      # dry-run؛ inbox اکنون فقط README دارد
npm run license:report    # -> docs/phase-0/image-license-status.md (ready 0/109, blocked 24)
npm run license:gate      # عمداً FAIL تا READY شدن (خروج 1)
npm run content:mvp       # عمداً FAIL تا >=3 READY (خروج 1)
python3 scripts/phase0-check.py   # -> docs/phase-0/phase0-exit-check.md
```
