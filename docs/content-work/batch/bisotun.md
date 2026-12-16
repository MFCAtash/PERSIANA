# بستهٔ کاری: بیستون  (`bisotun`)

هزینهٔ تخمینی: **29 نقطه** · ادعاهای باز: 6 · تصاویر بی‌مجوز: 8

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| bisotun__context__01.jpg | context | 335×597 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);non-photo? |  |  |  | no |
| bisotun__detail__01.jpg | detail | 950×767 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| bisotun__detail__02.jpg | detail | 588×474 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| bisotun__hero__01.jpg | context | 1050×445 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| bisotun__overview__01.jpg | overview | 678×452 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| bisotun__portrait__01.jpg | portrait | 360×513 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| bisotun__portrait__02.jpg | portrait | 416×738 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| bisotun__hero__02-relief-darius.jpg | hero | 1400×1758 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | کتیبه داریوش اول حدود ۵۲۱ تا ۵۲۰ پ.م | شناسنامه | | |
| 3 | حدود ۱۲۰۰ سطر در سه زبان: فارسی باستان، ایلامی، بابلی | تاریخچه | | |
| 4 | نقش‌برجسته: داریوش با کمان؛ زیر پای او گئوماته (به روایت داریوش) | تاریخچه | | |
| 5 | نقش کتیبه در رمزگشایی خط میخی؛ هنری راولینسون در قرن نوزدهم | زبان‌شناسی | | |
| 6 | آثار جانبی: مجسمه هرکول، مهرداد دوم، گودرز، بقایای ساسانی، کاروانسرا | سایر آثار | | |
| 7 | منبع در متن: «پرونده رسمی بیستون» (بدون نشانی) | پایان متن | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- bisotun` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
