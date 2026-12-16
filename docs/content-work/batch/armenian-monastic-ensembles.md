# بستهٔ کاری: مجموعه کلیساهای ارامنه ایران  (`armenian-monastic-ensembles`)

هزینهٔ تخمینی: **30 نقطه** · ادعاهای باز: 7 · تصاویر بی‌مجوز: 6

این فایل یک چک‌لیست عملی است؛ هیچ فایلی را ویرایش نمی‌کند و هیچ‌چیز را تأیید نمی‌کند.

## ۱. مجوز تصاویر

| فایل | نقش | ابعاد | ایرادهای خودکار | منبع (پر کنید) | نویسنده (پر کنید) | مجوز (پر کنید) | تأیید؟ |
|---|---|---|---|---|---|---|---|
| armenian-monastic-ensembles__component-2__01.jpg | component-2 | 588×441 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| armenian-monastic-ensembles__context__01.jpg | context | 557×551 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);WATERMARK |  |  |  | no |
| armenian-monastic-ensembles__hero__01.jpg | hero | 588×393 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side);hero<1600w |  |  |  | no |
| armenian-monastic-ensembles__interior__01.jpg | interior | 678×452 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |
| armenian-monastic-ensembles__portrait__01.jpg | portrait | 800×1083 | no-source;no-author;licence-missing-or-not-allowed |  |  |  | no |
| armenian-monastic-ensembles__portrait__02.jpg | portrait | 476×644 | no-source;no-author;licence-missing-or-not-allowed;low-res(<800 short side) |  |  |  | no |

مجوزهای مجاز: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement. پر کردن: `docs/phase-0/image-license-register.csv` → `npm run license:apply` → `npm run license:report`.

## ۲. ادعاها

| # | ادعا | بخش | منبع (پر کنید) | اطمینان (پر کنید) |
|---|---|---|---|---|
| 2 | قره‌کلیسا (تادئوس مقدس): چالدران، آذربایجان غربی؛ بخش‌هایی از قرن هفتم م | مجموعه نخست | | |
| 3 | پیوند با تادئوس مقدس در سنت ارمنی | مجموعه نخست | | |
| 4 | محل زیارت سالانه ارامنه جهان | مجموعه نخست | | |
| 5 | سنت استپانوس: جلفا، دره ارس، آذربایجان شرقی؛ بارها بازسازی شده | مجموعه دوم | | |
| 6 | نمازخانه زورزور: ماکو/دره زنگمار، آذربایجان غربی؛ کوچک‌ترین بنا | مجموعه سوم | | |
| 7 | زورزور برای پروژه سد جابه‌جا و بازسازی شد | مجموعه سوم | | |
| 8 | پرونده یونسکو سه مجموعه را شامل می‌شود، نه همه کلیساها | پیشینه | | |

درجهٔ اطمینان: `confirmed` / `probable` / `disputed` / `unverified`. ادعای بدون منبع در متن می‌ماند فقط اگر حذف شود.

## ۳. انتشار

1. با تمام‌شدن ادعاها: `npm run content:promote -- armenian-monastic-ensembles` (بدون ادعای باقی‌مانده `fa.mdx` می‌سازد).
2. با تمام‌شدن مجوزها: در `meta.yaml` خودتان `status: published` و `verified: true` را بگذارید.
3. بررسی: `npm run content:queue` و `npm run release:readiness` (باید این اثر READY شود).
