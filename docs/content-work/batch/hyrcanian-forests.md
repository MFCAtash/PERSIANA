# بستهٔ کاری: جنگل‌های هیرکانی  (`hyrcanian-forests`)

هزینهٔ تخمینی: **26 نقطه** · ادعاهای باز: 5 · تصاویر بی‌مجوز: 8

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| hyrcanian-forests__context__01.jpg | context | 750×500 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| hyrcanian-forests__context__02.jpg | context | 750×500 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| hyrcanian-forests__context__03.jpg | context | 678×452 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| hyrcanian-forests__detail__01.jpg | detail | 269×187 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| hyrcanian-forests__hero__01.jpg | context | 696×441 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| hyrcanian-forests__overview__01.jpg | overview | 423×300 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| hyrcanian-forests__overview__02.jpg | overview | 400×400 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| hyrcanian-forests__hero__02-misty-valley.jpg | hero | 1600×855 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 4 | قدمت زیست‌بومی حدود ۲۵ تا ۵۰ میلیون سال | معرفی | | |
| 5 | بیش از ۳۲۰۰ گونه گیاه آوندی | ویژگی‌ها | | |
| 6 | حدود ۱۸۰ گونه پرنده و ۵۸ گونه پستاندار (به استناد یونسکو) | حیات‌وحش | | |
| 7 | گونه‌های شاخص: انجیلی (پارتیا)، راش شرقی، بلوط، ممرز، توسکا، شمشاد | پوشش گیاهی | | |
| 8 | پلنگ ایرانی، خرس قهوه‌ای، گرگ، بز وحشی | حیات‌وحش | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- hyrcanian-forests` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
