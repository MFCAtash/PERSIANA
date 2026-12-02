# پیش‌نیازهای پروژه PERSIANA

## ۱. ابزارها
| ابزار | نسخه | برای |
|---|---|---|
| Node.js | ۲۰ یا ۲۲ LTS (`.nvmrc`) | توکن‌ها، SVG، ساخت سایت (فاز ۳) |
| npm | ۱۰+ | بسته‌ها و دستورها |
| git | ۲.۳۰+ | ریپو |
| Python | ۳.۱۰+ | `scripts/*.py` |
| بسته‌های پایتون | `pip install -r requirements.txt` | Pillow، PyYAML، fontTools، brotli (اختیاری) |
| Playwright + Chromium | اختیاری | رستر و اسکرین‌شات |
| Docker | از فاز ۳ | تست بصری |

## ۲. حساب‌ها
GitHub (ریپو، Actions)، Figma (فاز ۲.۶)، هاست ایستا (پیشنهاد: Cloudflare Pages؛ ADR-0009)، دامنه (هنوز انتخاب نشده).

## ۳. فونت‌ها
امیری (تیتر و متن) و لطیف (رابط) در `packages/fonts`؛ هر دو OFL. در Figma هر دو را روی سیستم نصب کنید (TTF در `packages/fonts/src`). لاتین: Inter و Playfair Display (فاز ۳، خودمیزبان).

## ۴. راه‌اندازی
```bash
npm install            # در فاز ۰ وابستگی خارجی لازم نیست
pip install -r requirements.txt
npm run env:check:write   # تست دسترسی؛ از یک شبکهٔ دوم هم تکرار کنید
npm run design:build && npm run design:check
npm run phase0:check
```

## ۵. فایل‌هایی که فقط مالک می‌دهد
F1/F2 (`content/atlas-inbox`)، مجوز عکس‌ها (`docs/phase-0/image-license-register.csv`)، دامنه، تأیید هاست.

## ۶. اگر دسترسی مسدود بود
`env:check` علت را نشان می‌دهد (DNS، timeout، ۴۵۱/۴۰۳). راه‌ها: پروکسی/VPN مجاز (`HTTPS_PROXY`)، آینهٔ npm/pip در دسترس شما، دانلود دستی فایل‌ها، یا هاست جایگزین (GitHub Pages / VPS). رعایت شرایط استفادهٔ سرویس‌ها با خود شماست.
