# بستهٔ کاری: تخت جمشید  (`persepolis`)

هزینهٔ تخمینی: **50 نقطه** · ادعاهای باز: 10 · تصاویر بی‌مجوز: 17

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| persepolis-01-walkway-and-columns.jpg | context | 495×619 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-02-columns-and-reliefs.jpg | detail | 663×462 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-03-gate-of-all-nations-dusk.jpg | context | 720×659 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-04-elevated-view-of-site.jpg | overview | 600×396 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-05-night-gate-figures-lowres.jpg | context | 371×539 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-06-reliefs-guards-and-winged-disc.jpg | detail | 2212×1659 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| persepolis-07-night-gate-figures.jpg | context | 796×1151 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-08-lion-bull-relief.jpg | detail | 402×497 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-09-stairway.jpg | detail | 600×340 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis-10-night-panorama-doorways.jpg | overview | 1920×1080 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| persepolis-11-dramatic-sky-hero.jpg | hero | 2000×1327 | no-source;no-author;licence-missing-or-not-allowed;WATERMARK |  |  |  | no |
| persepolis-12-sunset-colonnade.jpg | hero-secondary | 2000×1349 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| persepolis__hero__03-columns-sunset.jpg | hero | 1080×1341 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w |  |  |  | no |
| persepolis__detail__04-columns-sunset.jpg | detail | 1080×725 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis__detail__05-relief.jpg | detail | 399×501 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis__overview__04-columns-sunset.jpg | overview | 544×367 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| persepolis__context__04-naqsh-e-rostam.jpg | context | 1080×1072 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | نام باستانی «پارسه (Parsa)» | شناسنامه | | |
| 3 | موقعیت: حدود ۱۰ کیلومتری شمال‌شرقی مرودشت | شناسنامه | | |
| 4 | آغاز ساخت به فرمان داریوش اول حدود ۵۱۸ پ.م | تاریخچه | | |
| 5 | خشایارشا و اردشیر اول بخش‌های مهمی افزودند | تاریخچه | | |
| 6 | دروازه ملل در دوره خشایارشا ساخته شد | بخش‌های اصلی | | |
| 7 | تالار صدستون در دوره خشایارشا و اردشیر اول تکمیل شد | بخش‌های اصلی | | |
| 8 | کاخ تچر اختصاصی داریوش اول بود | بخش‌های اصلی | | |
| 9 | اسکندر در ۳۳۰ پ.م تخت جمشید را به آتش کشید | تاریخچه | | |
| 10 | مساحت و حریم (در متن نیامده) | — | | |
| 11 | تخت جمشید فقط پایتخت اداری نبود؛ شوش و مراکز دیگر هم نقش داشتند | تاریخچه | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- persepolis` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
