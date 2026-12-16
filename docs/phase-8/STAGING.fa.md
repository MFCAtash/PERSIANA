# استقرار staging — بستن فاز ۸ (اجراشده در ۲۰۲۶-۱۲-۱۶)

این سند همان «مسیر A» است: از کد تا یک staging کارکردی. هرچه در اینجا «تأیید شد» می‌نویسد، روی همین ماشین اجرا و اندازه‌گیری شده است؛ هرچه «مسدود مالک» است صریحاً همان‌جا می‌ماند.

## آنچه امروز واقعاً تأیید شد

| مورد | شاهد |
|---|---|
| API روی زنجیرهٔ فایل | `/health`, `/health/ready` → `{"status":"ok","version":"1.0.0-draft"}`؛ `/api/v1/heritage/persepolis?locale=fa` → ۲۰۰ با `unesco_id: 9999` |
| API روی PostgreSQL 18.7 + PostGIS 3.7.0 | دیتابیس `persiana_staging` ساخته، `alembic upgrade head`، seed از fixture → `rows … heritage_sites=1`؛ `/health/ready` ok؛ `/api/v1/map/nearby?lat=29.9&lng=52.9&radius_km=50` → `distance_km: 3.5` |
| CORS | درخواست با `Origin: http://127.0.0.1:4173` → `Access-Control-Allow-Origin: http://127.0.0.1:4173` و `X-Request-ID` |
| ساخت نسخهٔ API-محور | `NEXT_PUBLIC_USE_API=true NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8010 npm run build` → سبز، ۱۶۷ صفحهٔ استاتیک |
| جست‌وجوی زنده | `GET /api/v1/search?q=تخت&locale=fa&limit=50` → ۲۰۰؛ هیچ درخواستی به `/data/search.fa.json` نرفت؛ «تخت جمشید» در نتایج |
| نقشهٔ زندهٔ کاوش | `GET /api/v1/map/sites?locale=fa`؛ برچسب پین = «تخت جمشید (نمونهٔ staging)» یعنی دادهٔ زنده جای پین‌های سرور را گرفت |
| اطلاعات زندهٔ اثر | جعبهٔ «اطلاعات کلیدی»: شناسهٔ یونسکو ۹۹۹۹، استان «استان آزمایشی»، دورهٔ «دورهٔ آزمایشی»، نوع فرهنگی، ثبت ۱۹۷۹، معیارها i, iii؛ پیام `اطلاعات از دادهٔ زندهٔ API خوانده شد.` |
| بازگشت ایستا (API خاموش) | کاوش: پین ثابت «تخت جمشید» + پیام `دادهٔ زنده در دسترس نیست…`؛ اثر: اطلاعات ثابت سرور + پیام آفلاین، بدون ۹۹۹۹ |
| دارایی‌های استقرار | `node scripts/deploy-assets.mjs --noindex` → `_redirects`، `_headers` (+`X-Robots-Tag: noindex, nofollow`)، `.well-known/security.txt`؛ سرو واقعی: `GET /.well-known/security.txt` → **۲۰۰** (پیش از این تغییر ۴۰۴ بود) |
| تست دارایی‌ها | `node scripts/test-deploy-assets.mjs` → **۱۲/۱۲** و در `selftest:tools` |

> نکتهٔ کش: API هدر `Cache-Control: public, max-age=60` می‌دهد (عمدی). برای دیدن بازگشت ایستا باید ۶۰ ثانیه صبر کرد یا با `ignoreCache` بارگذاری کرد؛ در همان پنجرهٔ ۶۰ ثانیه‌ای، آخرین دادهٔ زنده از کش مرورگر نمایش داده می‌شود (رفتار مطلوب).

## پیش‌نیازها

- Node 22+، Python 3.12+، `pip install -e ".[dev]"` در `apps/api`، `npm ci` در ریشه.
- اختیاری برای مسیر Postgres: یک PostgreSQL + PostGIS قابل دسترس (اینجا `127.0.0.1:55433`) و `pip install psycopg[binary] sqlalchemy alembic`.

## گام ۱ — fixture مصنوعی (فقط برای تأیید)

محتوا ۰ اثر منتشرشده دارد و API درست خالی برمی‌گرداند. برای تمرین مسیر زنده، یک اثر **مصنوعی و صریحاً برچسب‌خورده** بسازید:

```bash
python scripts/staging-fixture.py            # مسیر پوشهٔ موقت را چاپ می‌کند
# یا: python scripts/staging-fixture.py --out .staging   (هرگز کامیت نشود)
```

این اسکریپت عمداً بیرون از `content/` می‌نویسد و هرگز بخشی از محتوا یا استقرار نیست.

## گام ۲ — اجرای API

```bash
cd apps/api
export PERSIANA_CONTENT_DIR=<مسیر خروجی گام ۱>
export PERSIANA_CORS_ORIGINS=http://127.0.0.1:4173,https://<staging-domain>
uvicorn persiana_api.app:app --host 127.0.0.1 --port 8010
```

مسیر Postgres (اختیاری، همان چیزی که تست شد):

```bash
createdb -h 127.0.0.1 -p 55433 persiana_staging
export PERSIANA_DATABASE_URL=postgresql+psycopg://postgres@127.0.0.1:55433/persiana_staging
python -m alembic upgrade head
python -m persiana_api.seed --content-dir <مسیر گام ۱> --database-url postgresql://postgres@127.0.0.1:55433/persiana_staging
PERSIANA_REPOSITORY=postgres PERSIANA_DATABASE_URL=postgresql://postgres@127.0.0.1:55433/persiana_staging \
  uvicorn persiana_api.app:app --host 127.0.0.1 --port 8010
```

⚠️ هرگز `PERSIANA_REPOSITORY=postgres` را روی دیتابیس **خالی** روشن نکنید: مخزن Postgres آن را «در دسترس» می‌داند و لیست خالی می‌دهد (برخلاف قطعی DB که به فایل برمی‌گردد).

## گام ۳ — ساخت نسخهٔ API-محور

```bash
NEXT_PUBLIC_USE_API=true \
NEXT_PUBLIC_API_BASE_URL=http://127.0.0.1:8010 \
NEXT_PUBLIC_ALLOW_INDEXING=false \
npm run build
```

بدون `NEXT_PUBLIC_USE_API=true`، `next.config.ts` دو جزیرهٔ زنده را به `src/lib/live-islands-off.ts` alias می‌کند و ساخت ایستا **صفر** کد اضافه می‌فرستد.

## گام ۴ — سرو و تأیید زنده

```bash
npx serve apps/web/out -l 4173
```

- `/fa/works/persepolis/` → جعبهٔ اطلاعات از API پر می‌شود (شناسهٔ ۹۹۹۹) و پیام «اطلاعات از دادهٔ زندهٔ API خوانده شد.» دیده می‌شود.
- `/fa/explore/` → پین با نام fixture؛ در تب Network درخواست `/api/v1/map/sites?locale=fa` دیده می‌شود.
- `/fa/works/?q=تخت` → نتیجه از `/api/v1/search…` می‌آید، نه `/data/search.fa.json`.

## گام ۵ — آزمون سقوط (بازگشت ایستا)

API را متوقف کنید، ۶۰ ثانیه صبر کنید (انقضای کش) و همان صفحه‌ها را دوباره بارگذاری کنید:

- کاوش: پین‌های ثابت سرور + پیام `دادهٔ زنده در دسترس نیست؛ اطلاعات ثابت نمایش داده می‌شود.`
- اثر: اطلاعات ثابت (بدون ۹۹۹۹) + همان پیام آفلاین.

هیچ خطای کنسولی و هیچ صفحهٔ خالی دیده نشد.

## گام ۶ — اسمبل دارایی‌های استقرار (قبل از هر استقرار)

```bash
node scripts/deploy-assets.mjs --noindex     # preview / staging
# production:
node scripts/csp.mjs --write --mode=enforce
node scripts/deploy-assets.mjs --contact="$CONTACT_EMAIL" --site-url="$PRODUCTION_SITE_URL"
```

این کار `_redirects`، `_headers` و `.well-known/security.txt` را می‌سازد. سه workflow استقرار (`deploy-preview`, `deploy-staging`, `deploy-production`) همه از همین اسکریپت استفاده می‌کنند و تست `scripts/test-deploy-assets.mjs` جلوی واگرایی را می‌گیرد. در production اگر `security.txt` هنوز `example.org` داشته باشد یا `CONTACT_EMAIL`/`PRODUCTION_SITE_URL` خالی باشند، job **fail** می‌شود.

## گام ۷ — استقرار واقعی

### الف) سایت ایستا روی Cloudflare Pages

1. یک پروژهٔ Pages (Direct Upload) بسازید؛ `vars.CF_PAGES_PROJECT`.
2. GitHub → Settings → Secrets: `CLOUDFLARE_API_TOKEN`، `CLOUDFLARE_ACCOUNT_ID`.
3. Variables: `DEPLOY_TARGET=cloudflare`، `CF_PAGES_PROJECT`، `PRODUCTION_SITE_URL`، `CONTACT_EMAIL`.
4. GitHub Environments: `staging` و `production` (برای production بازبین الزامی).
5. `npm run cf:setup` این‌ها را با `gh` ست می‌کند (یا دستی).

### ب) API روی VPS (اختیاری، چون سایت ایستا با API هم می‌تواند کار کند)

```bash
PERSIANA_CORS_ORIGINS=https://<staging-domain> docker compose -f compose.staging.yml up -d --build
# پشت Nginx: deploy/nginx/persiana.conf ؛ پورت ۸۰۰۰ فقط روی loopback
```

`compose.staging.yml` از مخزن فایلی استفاده می‌کند (بدون DB، همیشه درست). برای Postgres، فایل‌های Alembic را به `apps/api/Dockerfile` اضافه کنید (توضیح داخل همان فایل).

## گام ۸ — چک نهایی

```bash
npm run phase7:check
curl -fsS https://<staging-domain>/api/v1/../health/ready   # یا مسیر API
node scripts/uptime-check.mjs --url https://<staging-domain>/api/health/ready
```

## چه چیزی هنوز مسدود مالک است (بدون این‌ها staging واقعی منتشر نمی‌شود)

1. حساب Cloudflare + توکن/شناسهٔ حساب (یا یک VPS و دامنه).
2. دامنهٔ staging و رکورد DNS.
3. ایمیل واقعی افشا (`CONTACT_EMAIL`) و `PRODUCTION_SITE_URL` — وگرنه job تولید عمداً fail می‌شود.
4. محتوا/مجوز: ۰/۱۰ اثر READY و ۰/۱۰۹ مجوز تأییدشده؛ staging با fixture مصنوعی تمرین شد، نه با محتوای واقعی.

> جمع‌بندی: مسیر فنی فاز ۸ (فایل + Postgres، جست‌وجو/نقشه/اطلاعات اثر، بازگشت ایستا، CORS، هدرها، security.txt) **اجرا و اثبات شد**. تنها چیزی که «کد» نیست، حساب/دامنه و محتوای تأییدشده است.

## اسناد مرتبط

- `docs/phase-8/API-CONTRACT.fa.md` — سخت‌سازی قرارداد API (صفحه‌بندی + cursor، تاکسونومی خطا، مثال‌ها).
- `docs/phase-8/SEARCH-EVAL.fa.md` — دروازهٔ عددی کیفیت جست‌وجو (MRR/recall/top-1).
- `docs/phase-9/DEPLOY-CONNECT.fa.md` و `docs/phase-9/PREFLIGHT.md` — اتصال استقرار و پیش‌پرواز.