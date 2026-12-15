# وضعیت مجوز تصاویر (تولید خودکار)

اجرا: `python3 scripts/license-register.py report`  ·  ثبت و ویرایش: `docs/phase-0/image-license-register.csv`

صف اجرایی اقدام‌ها (رتبه‌بندی ارزان‌ترین شروع و فهرست هر تصویر): `docs/phase-0/LICENSE-QUEUE.md` — اجرا: `npm run license:queue`

**معیار آمادگی انتشار هر اثر:** دست‌کم `required_minimum` (پیش‌فرض ۵) تصویر با `status=approved` **و** `license_verified=yes` (منبع، عکاس، مجوز مجاز، ثبت‌شده)، بدون واترمارک/متن روی عکس/تصویر غیرعکاسی؛ و دست‌کم یک Hero آماده.

> «approved» فعلی تصمیم مالک (override) است و **مجوز را تأیید نمی‌کند**. تا verified نشدن، انتشار عمومی مجاز نیست.

| اثر | کل | approved | مجوزِ تأییدشده | آمادهٔ انتشار | مسدودکننده (واترمارک/…) | لازم | Hero آماده | وضعیت |
|---|---|---|---|---|---|---|---|---|
| persepolis | 17 | 17 | 0 | 0 | 1 | 5 | ✘ | ⛔ ناکافی |
| pasargadae | 13 | 13 | 0 | 0 | 2 | 5 | ✘ | ⛔ ناکافی |
| chogha-zanbil | 8 | 8 | 0 | 0 | 1 | 5 | ✘ | ⛔ ناکافی |
| bisotun | 8 | 8 | 0 | 0 | 3 | 5 | ✘ | ⛔ ناکافی |
| takht-e-soleyman | 8 | 8 | 0 | 0 | 2 | 5 | ✘ | ⛔ ناکافی |
| naqsh-e-jahan | 15 | 15 | 0 | 0 | 2 | 5 | ✘ | ⛔ ناکافی |
| armenian-monastic-ensembles | 6 | 6 | 0 | 0 | 1 | 5 | ✘ | ⛔ ناکافی |
| shushtar-hydraulic-system | 7 | 7 | 0 | 0 | 1 | 5 | ✘ | ⛔ ناکافی |
| persian-garden | 19 | 19 | 0 | 0 | 8 | 5 | ✘ | ⛔ ناکافی |
| hyrcanian-forests | 8 | 8 | 0 | 0 | 3 | 5 | ✘ | ⛔ ناکافی |

**جمع:** 109 تصویر؛ approved 109؛ مجوز تأییدشده 0؛ آمادهٔ انتشار 0؛ مسدودکننده 24.

## مشکلات خودکار (تعداد تصویر)

| مشکل | تعداد |
|---|---|
| no-source | 109 |
| no-author | 109 |
| licence-missing-or-not-allowed | 109 |
| low-res | 81 |
| WATERMARK | 23 |
| hero<1600w | 10 |
| non-photo? | 1 |

## ‌اقدام پیشنهادی

1. `replace`: تصاویر دارای واترمارک/متن/غیرعکاسی را با تصویر مجاز جایگزین کنید (راهنما: `docs/phase-0/image-license-guide.md`).
2. `find-licence`: برای هر عکس صفحهٔ منبع را پیدا کنید و source_url/author/license را در CSV بنویسید؛ فقط پس از بررسی `license_verified=yes`.
3. `find-larger`: نسخهٔ بزرگ‌تر (≥ ۸۰۰ پیکسل ضلع کوتاه؛ Hero ≥ ۲۴۰۰ پهنا) بگیرید.
4. `python3 scripts/license-register.py apply` سپس `report`.
