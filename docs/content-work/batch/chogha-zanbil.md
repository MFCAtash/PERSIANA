# بستهٔ کاری: چغازنبیل  (`chogha-zanbil`)

هزینهٔ تخمینی: **35 نقطه** · ادعاهای باز: 8 · تصاویر بی‌مجوز: 8

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| chogha-zanbil-01-front-overview.jpg | context | 750×500 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| chogha-zanbil-02-corner-low-angle.jpg | detail | 768×1024 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| chogha-zanbil-03-aerial.webp | overview | 1080×1350 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| chogha-zanbil-04-stairs-and-round-structure.jpg | detail | 640×457 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| chogha-zanbil-05-front-warm-light.jpg | context | 640×426 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| chogha-zanbil__hero__03-blue-sky.jpg | hero | 1400×1867 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w;WATERMARK |  |  |  | no |
| chogha-zanbil__hero__03-aerial.jpg | hero | 1080×808 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w |  |  |  | no |
| chogha-zanbil__overview__03-ziggurat.jpg | overview | 399×501 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | بنیان‌گذار: اونتاش ناپیریشا؛ نام باستانی دوراونتاش «شهر اونتاش» | تاریخچه | | |
| 3 | دوره ساخت حدود ۱۲۵۰ تا ۱۲۴۰ پ.م (و «قرن سیزدهم») | شناسنامه/تاریخچه | | |
| 4 | ریشه نام: «چغا» = تپه، «زنبیل» = سبد (شکل سبد وارونه) | تاریخچه | | |
| 5 | بزرگ‌ترین زیگورات شناخته‌شده خارج از بین‌النهرین | معماری | | |
| 6 | یکی از سالم‌ترین نمونه‌های باقی‌مانده این نوع معماری در جهان | معماری | | |
| 7 | آجرهای کتیبه‌دار با زبان ایلامی | معماری | | |
| 8 | سامانه پیشرفته انتقال و تصفیه آب | معماری | | |
| 9 | در ۱۹۷۹ «در نخستین گروه آثار ایرانی» ثبت شد | علت ثبت | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- chogha-zanbil` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
