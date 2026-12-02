# راهنمای تأمین و ثبت مجوز عکس‌ها
**مجوزهای مجاز:** CC0، PD، CC BY، CC BY-SA، own-photo، written-agreement.
1. `npm run license:export` ← `docs/phase-0/image-license-register.csv` را در Excel/Sheets (UTF-8) باز کنید.
2. برای هر عکس صفحهٔ منبع را پیدا کنید (جست‌وجوی تصویر معکوس؛ Wikimedia Commons برای هر اثر یک Category دارد). `source_url`، `author`، `license`، `license_version` را از **همان صفحه** بنویسید.
3. فقط پس از دیدن مجوز روی صفحه: `license_verified = yes`. از حافظه پر نکنید.
4. عکس‌های واترمارک‌دار، دارای متن روی عکس، غیرعکاسی یا زیر ۸۰۰ پیکسل (Hero زیر ۱۶۰۰ پهنا) را جایگزین کنید؛ ورود با `scripts/media-intake.py`.
5. CC BY / CC BY-SA متن انتساب می‌خواهند؛ اگر خالی بماند خودکار ساخته می‌شود.
6. `npm run license:apply` سپس `npm run license:report`. انتشار عمومی فقط وقتی `npm run license:gate` موفق باشد.
عکس‌های سایت یونسکو و رسانه‌های خبری معمولاً آزاد نیستند؛ بدون اجازهٔ کتبی استفاده نکنید.
