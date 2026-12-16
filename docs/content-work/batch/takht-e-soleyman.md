# بستهٔ کاری: تخت سلیمان  (`takht-e-soleyman`)

هزینهٔ تخمینی: **29 نقطه** · ادعاهای باز: 6 · تصاویر بی‌مجوز: 8

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| takht-e-soleyman__context__01.jpg | context | 640×480 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| takht-e-soleyman__detail__01.jpg | detail | 800×557 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| takht-e-soleyman__detail__02.jpg | detail | 1000×707 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| takht-e-soleyman__hero__01.jpg | hero | 740×411 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);hero<1600w |  |  |  | no |
| takht-e-soleyman__overview__01.jpg | overview | 800×600 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| takht-e-soleyman__overview__02.jpg | overview | 659×466 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| takht-e-soleyman__overview__03.jpg | overview | 516×387 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| takht-e-soleyman__overview__04.jpg | overview | 678×452 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | نزدیکی تکاب؛ دوره‌ها: ماد، هخامنشی، اشکانی، ساسانی، ایلخانی | شناسنامه | | |
| 3 | آتشکده آذرگشنسب مرکز مهم مذهبی ساسانی؛ ارتباط با پادشاهان و جنگاوران | تاریخچه | | |
| 4 | بازسازی و استفاده حکومتی/اقامتی در دوره ایلخانی (قرن ۱۳ م) | تاریخچه | | |
| 5 | دریاچه طبیعی از فعالیت زمین‌شناختی و چشمه‌ها | ویژگی‌های طبیعی | | |
| 6 | «معبد آناهیتا» وجود داشته و به الهه آب اختصاص داشت | بخش‌های مجموعه | | |
| 7 | استمرار آیین‌های آب و آتش حدود ۲۵۰۰ سال | اهمیت | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- takht-e-soleyman` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
