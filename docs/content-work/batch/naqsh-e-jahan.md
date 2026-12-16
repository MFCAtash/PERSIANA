# بستهٔ کاری: میدان نقش جهان  (`naqsh-e-jahan`)

هزینهٔ تخمینی: **42 نقطه** · ادعاهای باز: 8 · تصاویر بی‌مجوز: 15

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| naqsh-e-jahan__context__01.jpg | context | 1080×1080 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| naqsh-e-jahan__detail__01.jpg | detail | 588×393 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__detail__02.jpg | detail | 588×330 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__hero__01.jpg | context | 1400×800 | no-source;no-author;licence-missing-or-not-allowed;WATERMARK |  |  |  | no |
| naqsh-e-jahan__overview__01.jpg | overview | 500×500 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__overview__02.jpg | overview | 588×441 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__overview__03.jpg | overview | 495×619 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__portrait__01.jpg | portrait | 335×597 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__hero__02-square.jpg | hero | 1600×2000 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| naqsh-e-jahan__hero-secondary__01-night-pavilion.jpg | hero-secondary | 1400×1758 | no-source;no-author;licence-missing-or-not-allowed;WATERMARK |  |  |  | no |
| naqsh-e-jahan__hero__03-shah-mosque.jpg | hero | 1024×1280 | no-source;no-author;licence-missing-or-not-allowed;hero<1600w |  |  |  | no |
| naqsh-e-jahan__interior__01-lotfollah-glass.jpg | interior | 1080×1526 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| naqsh-e-jahan__detail__03-lotfollah-dome.jpg | detail | 1080×1080 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| naqsh-e-jahan__interior__02-glass-corridor.jpg | interior | 1080×716 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| naqsh-e-jahan__interior__03-lotfollah-dome-gold.jpg | interior | 1080×1615 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | بنیان‌گذار شاه عباس اول؛ اوایل قرن هفدهم م | شناسنامه | | |
| 3 | ابعاد تقریبی ۵۱۲×۱۶۰ متر | معماری | | |
| 4 | «مهم‌ترین نهادهای قدرت در چهار سوی آن: حکومت، مذهب و تجارت» | تاریخچه | | |
| 5 | مسجد شاه در ضلع جنوبی؛ طراحی برای هماهنگی با جهت قبله | معماری | | |
| 6 | مسجد شیخ لطف‌الله بدون مناره و حیاط مرکزی متعارف | معماری | | |
| 7 | عالی‌قاپو ضلع غربی؛ تالار موسیقی با تزئینات گچی و ساختار آکوستیکی | معماری | | |
| 8 | سردر قیصریه ضلع شمالی؛ ورودی بازار | معماری | | |
| 9 | کارکردها: چوگان، جشن، تجمعات، تجارت، مراسم مذهبی، پذیرش سفیران | کارکرد اجتماعی | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- naqsh-e-jahan` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
