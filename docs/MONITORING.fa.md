# پایش (Monitoring) — پایهٔ فعلی

سه لایه، هر سه **پیش‌فرض خاموش/ایمن**:

| لایه | چیست | کجا |
|---|---|---|
| Web Vitals سبک (RUM) | سنجش TTFB/FCP/LCP/CLS/INP در مرورگر کاربر، بدون کتابخانه | `apps/web/src/lib/monitoring/` + `src/instrumentation-client.ts` |
| Error tracking پایه | خطاهای `window.onerror`/rejection و error boundaryها به همان گیرنده | همان + `error.tsx`های هر دو گروه مسیر |
| Uptime | پروب HTTP روی سایت و `/health/ready` با retry و timeout | `scripts/uptime-check.mjs` + `.github/workflows/uptime.yml` |

## ۱. Web Vitals و خطا — چطور کار می‌کند

- `instrumentation-client.ts` (قرارداد Next.js 16) قبل از hydration، `initMonitoring()` را صدا می‌زند؛ داخل try/catch کامل.
- سنجه‌ها از PerformanceObserver خوانده می‌شوند: navigation (`responseStart` = TTFB)، paint (FCP)، `largest-contentful-paint` (آخرین نامزد رنگ‌شده)، `layout-shift` با قانون **session-window** رسمی (پنجره‌های کمتر از ۱ ثانیه با سقف ۵ ثانیه؛ CLS = بزرگ‌ترین پنجره)، و `event` (INP تقریبی: طولانی‌ترین رخداد هر تعامل، و بدترین تعامل برنده است؛ برش صدکی web-vitals برای نشست‌های خیلی طولانی اعمال نشده، پس عدد کمی بدبینانه است).
- گزارش هنگام `visibilitychange=hidden` یا `pagehide` فقط **یک بار** با `navigator.sendBeacon` (نوع `text/plain` تا CORS preflight نگیرد) فرستاده می‌شود؛ نبود beacon → `fetch` با `keepalive`.
- آستانه‌های رتبه‌بندی استانداردند: LCP ‏2500/4000ms، CLS ‏0.1/0.25، INP ‏200/500ms، FCP ‏1800/3000ms، TTFB ‏800/1800ms (`good` / `poor`).

### فعال‌سازی (opt-in، در زمان build)

```bash
NEXT_PUBLIC_VITALS_ENDPOINT=/api/v1/vitals   # یا URL کامل https
NEXT_PUBLIC_VITALS_SAMPLE_RATE=0.1            # اختیاری؛ پیش‌فرض 1 (همهٔ بازدیدها)
npm run build
```

- بدون endpoint، **هیچ چیزی جمع یا ارسال نمی‌شود** و متن صفحهٔ حریم خصوصی («هیچ ردیابی‌ای نداریم») درست می‌ماند.
- endpoint نامعتبر/پروتکل‌مبهم (`//…`، `javascript:…`) → پایش خاموش می‌ماند (fail-closed).
- `Do-Not-Track: 1` مرورگر همیشه جمع‌آوری را خاموش می‌کند.
- **پیش‌شرط فعال‌سازی:** اول متن صفحهٔ حریم خصوصی را با رفتار جدید به‌روز کنید.
- **CSP:** سیاست فعلی `connect-src 'self'` است؛ endpoint باید same-origin باشد یا `connect-src` در `scripts/lib/headers.mjs` آگاهانه گسترده شود.
- **توپولوژی استقرار:** سایت استاتیک است؛ گیرنده روی API است. یا API را پشت همان دامنه پروکسی کنید (`/api/v1/vitals`) یا endpoint را به دامنهٔ API بگذارید + CSP.

### حریم خصوصی دادهٔ ارسالی

فقط: مسیر صفحه (بدون query/hash/origin)، اعداد سنجه و رتبه‌شان؛ برای خطا: پیام (≤300 نویسه)، stack (≤2000)، digest (≤64). هیچ کوکی، شناسه کاربر، fingerprint یا IP در payload نیست (IP در لاگ سرورِ میزبان ممکن است ثبت شود — تابع زیرساخت میزبان است).

### گیرندهٔ بک‌اند

`POST /api/v1/vitals` (در قرارداد `api/openapi.yaml` با operationId ‏`postVitals`):

- بدنهٔ خام ≤ 16384 بایت (413 در غیر این صورت)، JSON نامعتبر ← 400، نقض قواعد ← 422 با قالب خطای `{code, message}` قرارداد.
- اعتبارسنجی خالص در `persiana_api/queries.py::validate_report` (فیلد ناشناخته یا سنجهٔ ناشناخته رد می‌شود؛ سقف‌ها: CLS ‏≤10، بقیه ‎≤60000ms، پیام ≤1000، stack ‏≤4000).
- پاسخ موفق: `202 {"accepted": true}` و یک خط لاگ ساخت‌یافته با logger ‏`persiana.monitoring`.
- گزارشِ معتبر به یک **sink** سپرده می‌شود (`persiana_api/reports.py`) که **پیش‌فرض خاموش** است و هرگز خطای ذخیره‌سازی خودِ beacon را نمی‌شکند (خطا فقط لاگ می‌شود و پاسخ همان 202 می‌ماند).

### ذخیره‌سازی (opt-in، مثل سمت مرورگر)

| Sink | فعال‌سازی | چه می‌کند |
|---|---|---|
| `none` (پیش‌فرض) | — | فقط لاگ؛ هیچ چیزی نوشته نمی‌شود |
| `jsonl` | `PERSIANA_REPORTS_SINK=jsonl` | یک JSON فشرده در هر خط در `PERSIANA_REPORTS_PATH` (پیش‌فرض `<repo>/var/reports/vitals.jsonl`)؛ چرخش بر پایهٔ اندازه با `PERSIANA_REPORTS_MAX_BYTES` (۵ مگابایت) و نگه‌داشت `PERSIANA_REPORTS_KEEP_FILES` (۵) نسخهٔ چرخیده |
| `postgres` | `PERSIANA_REPORTS_SINK=postgres` + `PERSIANA_DATABASE_URL` | درج ردیف در جدول `monitoring_reports` (migration ‏`0002`) |

- انتخاب با همان قانون fail-soft مخزن داده (ADR-0001/0018): `postgres` بدون URL یا با دیتابیس در دسترس‌نبودن → هشدار و سقوط به `none`.
- جدول `monitoring_reports` **بخشی از شِمای محتوا نیست** (نه در `db/schema.sql` و نه در `docs/data-model.md`)؛ فقط تلمتری عملیاتی است و در migration جدا ساخته می‌شود.
- **تجمیع (roll-up):** تابع خالص `reports.summarize` تعدادها و صدک‌های p50/p75/p95 هر سنجه را به‌تفکیک مسیر و کل می‌سازد؛
  ```bash
  python -m persiana_api.reports rollup --json          # یا npm run api:reports
  python -m persiana_api.reports rollup --database-url "$PERSIANA_DATABASE_URL"
  python -m persiana_api.reports prune --keep 10000     # نگه‌داشت نگهداشت روی دیتابیس
  ```
- **بدون endpoint خواندنی:** خروجی از CLI گرفته می‌شود تا API همان «فقط-خواندنی به‌علاوهٔ یک POST» بماند و دادهٔ پایش عمومی نشود (نبود auth تا انتخاب هاست).

## ۲. Uptime

```bash
node scripts/uptime-check.mjs --url=https://example.com/ --url=https://example.com/health/ready
UPTIME_SITE_URL=https://example.com UPTIME_API_URL=https://example.com/health/ready npm run uptime:check
node scripts/uptime-check.mjs --timeout=10000 --retries=2 --json
```

- ترتیب هدف‌ها: `--url` (تکرارپذیر) ← `UPTIME_URLS` ← `UPTIME_SITE_URL`+`UPTIME_API_URL` ← پیش‌فرض محلی (`localhost:3000` ‏و ‎`:8000/health/ready`).
- موفق = HTTP ‏2xx/3xx (ریدایرکت دنبال می‌شود). timeout با AbortController، retry با backoff خطی ۲۵۰ms. خروجی exit ‏1 اگر هدفی پایین باشد.
- تست‌ها: `node scripts/test-uptime.mjs` (داخل `selftest:tools` و CI).
- **زمان‌بندی:** `.github/workflows/uptime.yml` هر ۵ دقیقه (بهترین تلاش GitHub؛ SLA نیست) + دستی. تا وقتی متغیرهای `UPTIME_SITE_URL`/`UPTIME_API_URL` در Settings → Secrets and variables → Actions → Variables ست نشده‌اند، با notice تمیز skip می‌کند. هشدار = شکست خود job (ایمیل نوتیفیکیشن GitHub).
- **هشدار بیرونی (webhook):** با `--webhook=…` یا `$ALERT_WEBHOOK_URL` (Slack/Discord/عمومی). بدنه یک JSON فشرده است (`event: persiana.uptime`, `ok`, `down`, `failed[]`)؛ **آدرس webhook در پیام نمی‌آید** (Credential است) و شکست ارسال، exit code پروب را تغییر نمی‌دهد (fail-soft). `--alert-on=down` (پیش‌فرض) فقط هنگام قطعی و `--alert-on=always` برای Heartbeat روزانه. در CI، secret به‌نام `ALERT_WEBHOOK_URL` هنگام شکست job پیام بیرونی هم می‌فرستد.

## ۳. مرزها (صادقانه)

- بک‌اند هنوز روی زیرساخت واقعی اجرا نشده؛ گیرنده فقط وقتی معنا دارد که API deploy باشد. تست‌ها بدون deploy با TestClient پاس می‌شوند.
- INP تقریبی است (بالا). LCP/CLS/TTFB/FCP طبق تعریف رسمی‌اند.
- GitHub cron حداقل دقایقش تضمینی نیست و ممکن است با تأخیر اجرا شود؛ برای SLA باید مانیتور خارجی (مثلاً Uptime Kuma روی سرور خودتان) در کنارش باشد — خود اسکریپت برای cron سرور هم قابل استفاده است.
- ذخیره‌سازی و تجمیع vitals اکنون ساخته شده است (`PERSIANA_REPORTS_SINK`، جدول `monitoring_reports`، `reports.summarize`) اما **روی زیرساخت واقعی اجرا نشده**؛ SQL دیتابیس مثل بقیهٔ فاز ۸ فقط در CI (سرویس PostGIS) اجرا می‌شود و محلی قابل آزمون نیست. داشبورد گرافیکی و اتصال به مانیتورینگ هاست، فازهای بعدی‌اند (نگاه کنید به `docs/PROJECT-AUDIT.fa.md`).
