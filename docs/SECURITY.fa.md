# امنیت PERSIANA — وضعیت سخت‌سازی

> این سند مکمل `SECURITY.md` (سیاست افشا، انگلیسی) است و تصویر واقعیِ «چه چیزی اکنون اعمال می‌شود»
> را به فارسی می‌دهد. هر ردیف با یک گیت یا فایل قابل راستی‌آزمایی گره خورده است؛ هیچ ادعای اثبات‌نشده‌ای
> اینجا نیست. آخرین به‌روزرسانی: ۲۰۲۶-۱۲-۱۴ (گام A4).

## ۱. سطح حمله (چه چیزی واقعاً وجود دارد)

| دارایی | ماهیت | ریسک اصلی |
|---|---|---|
| سایت استاتیک (`apps/web`) | خروجی کاملاً استاتیک، بدون backend در زمان اجرا | XSS از محتوای MDX، کلیک‌ربایی، افشای منبع بیرونی |
| API فقط‌خواندنی (`apps/api`) | یک سرویس FastAPI نازک روی `content/` | پارامترهای بدشکل، سوءاستفاده از تنها نوشتن (vitals) |
| پیکربندی هدر/CSP (`scripts/`, `deploy/`) | متن، دو میزبان (Cloudflare / Nginx) | واگرایی، افت هدر در locationهای Nginx |
| پایش (اختیاری، پیش‌فرض خاموش) | RUM/خطا در مرورگر کاربر | جمع‌آوری داده بدون رضایت، افشای هویت |

## ۲. آنچه اعمال می‌شود (و گیتش)

| کنترل | فایل/گیت |
|---|---|
| CSP در حالت **enforce** (نه Report-Only) | `scripts/lib/csp.mjs` → `deploy/…`؛ `npm run csp:test` و `headers:audit` |
| `object-src 'none'`, `frame-ancestors 'none'`, **`frame-src 'none'`**, **`script-src-attr 'none'`**, `base-uri 'self'`, `form-action 'self'` | همان |
| `script-src 'self' 'unsafe-inline'` (اسکریپت‌های درون‌خطی Next) — تا وقتی هش‌های صفحه‌به‌صفحه ثابت شود (ADR-0015) | `csp:audit` اعداد را می‌شمارد؛ چیزی فرض نمی‌شود |
| HSTS، COOP، CORP، `X-Content-Type-Options`، `X-Frame-Options`، `Referrer-Policy`، `Permissions-Policy` | `scripts/lib/headers.mjs`؛ `npm run headers:audit` |
| هیچ درخواست بیرونی (فونت/تصویر/ویدئو/اسکریپت همه خودی) | `npm run net:audit` |
| API فقط‌خواندنی؛ تنها POST = `POST /api/v1/vitals` | تست `tests/test_routes_static.py` + تست HTTP جدید `tests/test_security.py` |
| هدرهای امنیتی پاسخ API + CSP سخت `default-src 'none'` | `apps/api/persiana_api/security.py` (ADR-0020)؛ `tests/test_security.py` |
| سد اندازه/اعتبارسنجی ورودی vitals (۴۱۳/۴۰۰/۴۲۲) | `queries.py::validate_report`؛ `tests/test_monitoring.py` |
| پایش پیش‌فرض خاموش، `Do-Not-Track` مقدم، بدون کوکی/شناسه | `docs/MONITORING.fa.md` |
| اسکن راز (gitleaks) و وابستگی (`npm audit`, `pip-audit`, CodeQL, Dependency review) | `.github/workflows/security.yml` |
| `.env` در گیت نادیده گرفته می‌شود (`!.env.example` استثنا) | `.gitignore` |

## ۳. مرز فقط‌خواندنی API

- تنها متد نوشتنی `POST /api/v1/vitals` است؛ هر مسیر محتوایی با POST/PUT/PATCH/DELETE **۴۰۵** می‌دهد
  (تست HTTP جدید روی `/heritage`، `/provinces`، `/search` هر چهار متد را می‌آزماید).
- قرارداد (`api/openapi.yaml`) و کد (`app.py`) با تست AST هم‌مجموعه نگه داشته می‌شوند
  (`tests/test_routes_static.py`): افزودن مسیر بدون به‌روزرسانی قرارداد، تست را می‌شکند.
- `/health` و `/health/ready` بدون دادهٔ حساس‌اند؛ آمادگی (readiness) فقط `{status, version}` می‌دهد.

## ۴. سیاست افشا و `security.txt`

- `SECURITY.md` کانال افشای خصوصی، دامنه، خارج از دامنه و SLA نخستین پاسخ (۷/۱۴ روز) را تعریف می‌کند.
- `deploy/well-known/security.txt` یک **قالب RFC 9116** است (Contact/Expires/Canonical). گیت:
  `npm run security-txt:test` (فیلدهای الزامی، https بودن canonical، Expires آینده).
- ⛔ **کار مالک:** نشانی ایمیل و دامنهٔ واقعی باید جایگزین مقادیر جانگهدار شود؛ همچنین
  `/.well-known/security.txt` باید پیش از انتشار در ریشهٔ سایت کپی شود. (همان مورد باز ADR-0017.)

## ۵. چیزهایی که هنوز نیست (صادقانه)

- **Rate limiting** روی گیرندهٔ vitals در خود اپ نیست؛ چون نوشتن حساس نیست و سد اندازه وجود دارد،
  مهار نرخ آگاهانه به لبهٔ میزبان/CDN واگذار شده (مستند در `docs/MONITORING.fa.md`).
- **`upgrade-insecure-requests`** و **`require-trusted-types-for 'script'`** اضافه نشده‌اند:
  اولی روی محیط محلی دردسر می‌سازد و دومی تا وقتی `unsafe-inline` هست بی‌اثر است.
- **`/.well-known/security.txt` زنده و دامنه/HSTS نهایی** منتظر تصمیم مالک‌اند.
- **`docs_url` API** در تولید بسته نشده؛ اگر مالک بخواهد، با `docs_url=None` خاموش می‌شود
  (هدرهای سختِ CSP فقط روی `/docs` خبری نمی‌شود، به همین دلیل مسیر `/docs` از CSP سخت مستثنا است).
- **DB/PostgreSQL** هنوز اجرا نشده (فاز ۸)؛ سخت‌سازی دیتابیس به آن فاز می‌ماند.

## ۶. اجرای گیت‌های مرتبط

```bash
npm run csp:test        # unit تست قواعد CSP
npm run headers:test    # unit تست هدرها
npm run headers:audit   # تطابق دو فایل میزبان با منبع واحد
npm run security-txt:test
npm run selftest:tools  # همهٔ ابزارهای بالا + بقیه در یک‌جا
cd apps/api && python -m pytest -q   # شامل تست‌های امنیتی و فقط‌خواندنی
```
