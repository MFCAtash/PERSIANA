# بستهٔ کاری: پاسارگاد  (`pasargadae`)

هزینهٔ تخمینی: **37 نقطه** · ادعاهای باز: 7 · تصاویر بی‌مجوز: 13

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| pasargadae__context__01.jpg | context | 399×501 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| pasargadae__context__02.jpg | context | 515×596 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| pasargadae__context__03.jpg | context | 547×365 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| pasargadae__hero__01.jpg | context | 800×573 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| pasargadae__overview__01.jpg | overview | 387×516 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| pasargadae__portrait__01.jpg | portrait | 465×659 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| pasargadae__portrait__02.jpg | portrait | 399×501 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| pasargadae__hero__02-night.jpg | hero | 1400×1824 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w |  |  |  | no |
| pasargadae__hero-secondary__01-cloudy.jpg | hero-secondary | 1400×1758 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| pasargadae__hero__03-cyrus-milky-way.jpg | hero | 1080×1364 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w |  |  |  | no |
| pasargadae__detail__03-cyrus-dusk.jpg | detail | 485×632 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| pasargadae__detail__04-cyrus-golden.jpg | detail | 1080×828 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| pasargadae__detail__05-cyrus-sunset.jpg | detail | 1080×730 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | نخستین پایتخت دودمانی هخامنشیان، به فرمان کوروش دوم (بزرگ) در قرن ششم پ.م | تاریخچه | | |
| 3 | امپراتوری «در دوران او و جانشینانش» تا مصر و دره سند گسترش یافت | تاریخچه | | |
| 4 | اداره سرزمین‌ها با حفظ بخشی از ساختارهای فرهنگی و سنت‌های محلی | تاریخچه | | |
| 5 | آرامگاه کوروش: سکوی شش‌پله و اتاقک با سقف شیروانی‌مانند | آرامگاه | | |
| 6 | تأثیر سنت‌های معماری مختلف در آرامگاه | آرامگاه | | |
| 7 | بخش‌ها: تل تخت، کاخ دروازه، کاخ بارعام، کاخ اختصاصی، باغ سلطنتی | سایر بخش‌ها | | |
| 8 | باغ سلطنتی در شکل‌گیری الگوی باغ ایرانی اهمیت دارد | سایر بخش‌ها | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- pasargadae` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
