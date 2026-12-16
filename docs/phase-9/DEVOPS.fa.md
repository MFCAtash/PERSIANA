# فاز ۹ — DevOps، سخت‌سازی و عملیات (runbook فارسی)

این سند «چه‌چیز ساخته شده، چطور آزموده می‌شود، و چه‌چیز هنوز به دسترسی بیرونی نیاز دارد» را کنار هم می‌گذارد.
همهٔ ابزارهای زیر **بدون دیمن داکر و بدون هیچ حساب ابری** قابل اجرا و آزمون‌اند؛ آن‌ها را با
`npm run ops:test` و `npm run selftest:tools` بسنجید.

> **اصل حاکم:** هیچ گزارشی «انجام‌شده» نوشته نمی‌شود مگر خروجی یک فرمان یا یک فایل شاهدش باشد. هر چیزی که
> به دامنه/توکن/دیتابیس واقعی نیاز دارد، در جدول «وابسته به بیرون» می‌ماند و تا آن روز اجرا نشده است.

## ۰. آنچه امروز کار می‌کند (و آنچه نه)

| توانایی | وضعیت | شاهد |
|---|---|---|
| پشتیبان‌گیری از محتوا با مانیفست SHA-256 + نگه‌داشت ۷ روزانه/۴ هفتگی | ساخته و تست‌شده | `npm run backup` · `npm run ops:test` |
| دریل کامل پشتیبان/بازیابی (روی درخت موقت، شاهد خودکار) | اجرا و تست‌شده | `npm run backup:drill` · `docs/phase-9/BACKUP-DRILL.md` |
| دارایی‌های سرور (systemd timer + cron wrapper + رمزنگاری/انتقال اختیاری) | ساخته و تست‌شده | `deploy/systemd/` · `deploy/backup/` · `npm run deploy-backup:test` |
| پیش‌بینی استقرار (۱۸ بررسی فقط‌خواندنی، GO/NO-GO) | اجرا و تست‌شده | `npm run deploy:preflight` · `docs/phase-9/PREFLIGHT.md` |
| بازیابی امن (verify-only، نگه‌داشت درخت قبلی، `--force`) | ساخته و تست‌شده | `npm run restore` · `npm run ops:test` |
| هشدار uptime با webhook (Slack/Discord/عمومی) | ساخته و تست‌شده | `node scripts/uptime-check.mjs --webhook=…` |
| بازگردانی انتشار (redeploy تگ قبلی) | ساخته و تست‌شده | `npm run rollback` |
| تصویر API با پشتیبانی PostgreSQL + entrypoint مهاجرت/seed | ساخته؛ فقط `config` اعتبارسنجی شده | `compose.prod.yml` · `npm run compose:test` |
| اسکن آسیب‌پذیری کانتینر (Trivy image + config) | workflow آماده؛ هرگز اجرا نشده | `.github/workflows/container-scan.yml` |
| اعتبارسنجی همهٔ workflowها (YAML/پین‌بودن action/cron/env) | ساخته و تست‌شده | `npm run workflows:test` |
| گزارش آمادگی انتشار (یک نگاه، دو دروازه؛ `--gate=mvp|release`) | ساخته و تست‌شده | `docs/release/READINESS.md` · `npm run release-readiness:test` |
| تفکیک دروازهٔ انتشار MVP/release (انتخاب با `CONTENT_GATE`) | ساخته و تست‌شده | `apps/web/src/lib/content/release-gate.ts` · `npm run content:release:mvp` |

## ۱. پشتیبان‌گیری و بازیابی (ADR-0001: پایگاه داده یک ایندکس مشتق است)

سایت استاتیک است و تنها حالتِ پایدارش مخزن است؛ پس **دروازهٔ اصلی، درخت `content/`** است. پایگاه دادهٔ API
از همان محتوا ساخته می‌شود و فقط وقتی معنا دارد که واقعاً deploy شده باشد.

```bash
# پشتیبان محتوا (پیش‌فرض: content/ → backups/<stamp-UTC>/content + manifest.json) و هرس نگه‌داشت
npm run backup
npm run backup -- --dry-run --json          # فقط طرح، هیچ نوشتنی

# با دامپ دیتابیس (نیازمند pg_dump روی PATH و PERSIANA_DATABASE_URL):
PERSIANA_DATABASE_URL=postgresql://… npm run backup
PERSIANA_DATABASE_URL=… npm run backup -- --require-db   # اگر pg_dump شکست بخورد، fail کن

# بررسی سلامت یک اسنپ‌شات بدون بازنویسی هیچ فایل:
npm run restore -- --from=backups/20261216T120000Z --verify-only

# بازیابی واقعی (به مسیری دیگر، یا روی content/ با --force؛ درخت قبلی کنار گذاشته می‌شود، پاک نمی‌شود):
npm run restore -- --from=backups/20261216T120000Z --to=/tmp/restored
npm run restore -- --from=backups/20261216T120000Z --to=content --force
npm run restore -- --from=backups/20261216T120000Z --restore-db --db-url=postgresql://…
```

- **قالب اسنپ‌شات:** پوشه + `manifest.json` (`schema`, `createdAt`, `root`, `files[]` با `path/size/sha256`,
  `bytes`, `slot`, `database`). مسیرها POSIX و قابل حمل‌اند.
- **بازیابی fail-closed است:** اگر باز-هش‌کردن با مانیفست نخواند، **هیچ چیزی نوشته نمی‌شود** و exit 2 است؛
  `--force` فقط وقتی که خودتان می‌دانید فایل خراب است.
- **نگه‌داشت:** نگه‌داشتن جدیدترین اسنپ‌شات هر روز از ۷ روز اخیر + جدیدترین اسنپ‌شات هر هفتهٔ ISO از ۴ هفتهٔ اخیر
  (اسنپ‌شاتی که هم روزانه و هم هفتگی واجد باشد دو بار شمرده نمی‌شود). تنظیم: `--keep-daily` / `--keep-weekly`
  یا `PERSIANA_BACKUP_KEEP_DAILY` / `PERSIANA_BACKUP_KEEP_WEEKLY`.
- **RPO/RTO:** RPO هدف ≤ ۲۴ ساعت (یک بار در روز)، RTO هدف ≤ ۲ ساعت. **دریل بازیابی پیش از راه‌اندازی الزامی است:**
  یک بار `backup` بزنید، `--verify-only` بگیرید، بعد در یک مسیر موقت بازیابی کنید و سایت را از آن serve/بسازید.
- **دریل خودکار:** `npm run backup:drill` همین چرخه را روی یک درخت موقت اجرا می‌کند (پشتیبان → verify → بازیابی →
  مقایسهٔ SHA-256 → خراب‌کردن عمدی → اثبات رد شدن → نگه‌داشت)، و شاهدش را در `docs/phase-9/BACKUP-DRILL.md`
  می‌نویسد. گام دیتابیس فقط با `--restore-db` اجرا می‌شود (چون مخرب است).
- **زمان‌بندی روی سرور:** `deploy/systemd/persiana-backup.{service,timer}` (دوبار در روز) یا معادل cron؛ پوستهٔ
  `deploy/backup/persiana-backup.sh` قفل/لاگ/verify دارد و رمزنگاری (age) و انتقال (rclone) را اختیاری اضافه می‌کند.
  گام‌به‌گام: `docs/phase-9/BACKUP-RESTORE.fa.md`.
- پوشهٔ `backups/` در `.gitignore` است؛ **هرگز** یک نسخهٔ پشتیبان را کامیت نکنید.

### نگه‌داشت خارج از سایت

اسکریپت محلی است؛ برای «آفلاین و رمزنگاری‌شده» (که در `docs/DEVOPS.md` هدف‌گذاری شده) خروجی را با rclone/rsync
به فضایی بیرون از سرور بفرستید و در همان‌جا رمز کنید (age/gpg). این یک کار زیرساختی میزبان است و در این مخزن
کد نمی‌گیرد.

## ۲. پایش و هشدار (uptime)

`scripts/uptime-check.mjs` هدف‌ها را به‌ترتیب `--url` ← `UPTIME_URLS` ← `UPTIME_SITE_URL`+`UPTIME_API_URL`
← پیش‌فرض محلی می‌خواند. موفق = HTTP ‏2xx/3xx.

```bash
# پروب + هشدار بیرونی هنگام قطعی، و Heartbeat روزانه:
node scripts/uptime-check.mjs --url=https://example.org/ --url=https://example.org/health/ready \
  --webhook=https://hooks.example/T000/BBB --alert-on=down
node scripts/uptime-check.mjs --alert-on=always --webhook=…    # پیام «سالم» روزانه
```

- بدنهٔ webhook یک JSON فشرده است (`event: persiana.uptime`, `ok`, `down`, `failed[]`) و **آدرس webhook هرگز
  در پیام نیست** (webhook یک Credential است).
- شکست در ارسال هشدار، exit code پروب را تغییر نمی‌دهد (fail-soft): هشدار خراب‌شدن پایش را پنهان نمی‌کند.
- در CI: `.github/workflows/uptime.yml` هر ۵ دقیقه اجرا می‌شود؛ اگر secret به‌نام `ALERT_WEBHOOK_URL` ست شده
  باشد، هنگام شکست job یک پیام بیرونی هم می‌رود (علاوه بر نوتیفیکیشن GitHub).
- زمان‌بندی GitHub «بهترین تلاش» است و SLA نیست؛ برای SLA واقعی یک مانیتور مستقل (مثلاً Uptime Kuma روی سرور
  خودتان) در کنارش بگذارید. خود اسکریپت برای cron سرور هم مناسب است.

## ۳. بازگردانی انتشار (Rollback)

بازگردانی = «استقرار مجدد تگ نسخهٔ قبلی از راه همان دروازهٔ production». هیچ مسیر ویژه‌ای وجود ندارد؛
`deploy-production.yml` هم روی push تگ و هم روی `workflow_dispatch` با ورودی `tag` اجرا می‌شود، آن تگ را
checkout می‌کند و همهٔ دروازه‌ها (محتوا، مجوز، audit، CSP و تأیید مالک) را دوباره می‌گذراند.

```bash
npm run rollback                 # پیش‌فرض: dry-run؛ tگ قبلی را انتخاب و فرمان را چاپ می‌کند
npm run rollback -- --list       # تگ‌های نسخه، جدید به قدیم
npm run rollback -- --to=v1.2.2  # صریح
npm run rollback -- --execute    # اجرای `gh workflow run …` (نیازمند gh واردشده + تأیید محیط production)
```

## ۴. تصویر API و استک production

`apps/api/Dockerfile` پیش‌فرض همان تصویر «مخزن فایلی» است (بدون دیتابیس). با
`--build-arg PERSIANA_INSTALL_DB=1` افزونهٔ `db` (psycopg/SQLAlchemy/Alembic) نصب می‌شود و فایل‌های Alembic
همیشه در تصویر کپی می‌شوند (چند کیلوبایت). `compose.prod.yml` استک کامل را می‌سازد:

```
db      → postgis/postgis:16-3.4 (والیوم پایدار، healthcheck با pg_isready)
api     → تصویر API با PERSIANA_INSTALL_DB=1 و PERSIANA_RUN_MIGRATIONS=1
proxy   → nginx؛ تنها دروازهٔ عمومی؛ /api/ و /health/ را به api می‌فرستد
```

entrypoint پیش از اجرای uvicorn، `alembic upgrade head` و سپس `python -m persiana_api.seed` را اجرا می‌کند و
فرم DSN را ترجمه می‌کند (Alembic به `postgresql+psycopg://` و API/seed به `postgresql://` نیاز دارند).
اگر دیتابیس در دسترس نباشد، API طبق ADR-0018 به مخزن فایلی برمی‌گردد؛ پس سایت هرگز به‌خاطر ایندکس از دست
نمی‌رود (فقط `/health/ready` وضعیت degraded نشان می‌دهد).

```bash
PERSIANA_CORS_ORIGINS=https://example.org PERSIANA_DB_PASSWORD='…' \
  docker compose -f compose.prod.yml up -d --build
docker compose -f compose.prod.yml config --quiet     # اعتبارسنجی بدون دیمن
npm run compose:test                                  # تست‌های همین فایل + متن‌های وابسته
```

- مقادیر حساس **اجباری** هستند: بدون `PERSIANA_DB_PASSWORD` یا `PERSIANA_CORS_ORIGINS` فایل بالا نمی‌آید
  (`${VAR:?}`) تا یک سرویس نیمه‌باز راه نیفتد.
- TLS جلوی proxy می‌آید (CDN/certbot). `deploy/nginx/api-proxy.conf` هدرهای امنیتی
  `deploy/nginx/security-headers.conf` را هم می‌افزاید.
- `compose.staging.yml` همان تصویر را با **مخزن فایلی** اجرا می‌کند (بدون دیتابیس) و فقط روی loopback گوش
  می‌دهد؛ runbook فاز ۸: `docs/phase-8/STAGING.fa.md`.

## ۵. اسکن و زنجیرهٔ تأمین

| لایه | ابزار | کجا |
|---|---|---|
| آسیب‌پذیری تصویر + misconfiguration | Trivy (SARIF به Code Scanning) | `.github/workflows/container-scan.yml` |
| وابستگی‌های Node/Python | `npm audit` + `pip-audit` | `.github/workflows/security.yml` |
| تحلیل ایستا | CodeQL (JS/TS + Python) | همان |
| رازها | gitleaks | همان |
| SBOM | CycloneDX از lock | `npm run sbom` · `sbom.cdx.json` |
| اعتبار ساخت workflowها | تست آفلاین YAML/پین/cron/env | `npm run workflows:test` |

`container-scan` تصویر را با `PERSIANA_INSTALL_DB=1` می‌سازد (همان چیزی که production اجرا می‌کند) و روی
CRITICAL/HIGH fail می‌کند.

## ۶. تست‌ها

```bash
npm run ops:test             # backup + rollback + compose + backup-drill + deploy-backup
npm run compose:test         # فقط استک کانتینر
npm run backup:drill          # دریل واقعی و شاهد در docs/phase-9/BACKUP-DRILL.md
npm run deploy:preflight      # ۱۸ بررسی فقط‌خواندنی؛ --online برای DNS/API
npm run workflows:test       # همهٔ فایل‌های .github/workflows
npm run release-readiness:test
npm run selftest:tools       # همهٔ ابزارهای آفلاین (بدون داتابیس/شبکه)
```

اتصال استقرار (remote → Cloudflare → دامنه) یک‌بار برای همیشه، گام‌به‌گام:
`docs/phase-9/DEPLOY-CONNECT.fa.md`؛ خروجی زندهٔ پیش‌بینی: `docs/phase-9/PREFLIGHT.md` (اکنون NO-GO).

## ۷. وابسته به بیرون (اجرا نشده — صادقانه)

| کار | چه چیزی لازم است |
|---|---|
| اجرای واقعی workflowها | یک git remote + حساب GitHub |
| استقرار preview/staging/production | `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `vars.CF_PAGES_PROJECT` |
| دامنه و HTTPS | ثبت/تمدید دامنه + DNS + `vars.PRODUCTION_SITE_URL` |
| نشانی افشای امنیت | `vars.CONTACT_EMAIL` (جای‌گزین placeholder در production) |
| ساخت/اجرای تصویر و compose | دیمن Docker (اکنون آفلاین؛ فقط `config` اجرا شد) |
| پشتیبان خارج از سرور | میزبان پایدار + انتقال (rclone/rsync) + رمزنگاری |
| کانال هشدار | `secret: ALERT_WEBHOOK_URL` (Slack/Discord/عمومی) |

جزئیات استقرار سایت (Cloudflare Pages / Nginx) در `docs/phase-7/DEPLOY-RUNBOOK.md` و `deploy/README.md` است.
زنجیرهٔ آمادگی محتوا در `docs/content-work/README.fa.md` و `docs/release/READINESS.md` است.
