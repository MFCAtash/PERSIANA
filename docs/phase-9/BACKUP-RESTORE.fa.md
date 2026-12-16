# فاز ۹ — پشتیبان‌گیری، بازیابی و دریل (runbook گام‌به‌گام فارسی)

این سند روی «چطور در عمل پشتیبان می‌گیریم، چطور مطمئن می‌شویم سالم است، و اگر فاجعه رخ داد چطور برمی‌گردانیم»
تمرکز دارد. **قالب اسنپ‌شات و نگه‌داشت** در بخش ۱ سند `docs/phase-9/DEVOPS.fa.md` توضیح داده شده و اینجا تکرار
نمی‌شود؛ اینجا فقط عملیات و شاهد اجرا آمده است.

> **اصل حاکم:** هیچ پشتیبانی «سالم» شمرده نمی‌شود مگر با `--verify-only` باز-هش شود، و هیچ بازیابی‌ای «تمرین‌شده»
> شمرده نمی‌شود مگر یک بار روی یک درخت موقت انجام و بایت‌به‌بایت مقایسه شده باشد. این دریل خودکار است.

## ۰. یک نگاه

| کار | فرمان | نیاز به بیرون |
|---|---|---|
| دریل کامل بازیابی (شاهد خودکار) | `npm run backup:drill` | ندارد |
| پشتیبان محتوا | `npm run backup` | ندارد |
| بررسی سلامت یک اسنپ‌شات | `npm run restore -- --from=… --verify-only` | ندارد |
| بازیابی واقعی | `npm run restore -- --from=… --to=…` | ندارد |
| پشتیبان زمان‌بندی‌شده روی سرور | `deploy/systemd/persiana-backup.timer` | سرور + systemd |
| پشتیبان + دامپ PostgreSQL | `PERSIANA_DATABASE_URL=… npm run backup` | pg_dump |
| رمزنگاری/انتقال بیرونی | `age` + `rclone` | کلید/مقصد |

## ۱. دریل بازیابی — چرا و چطور

دریل، یک پشتیبانِ واقعی می‌گیرد، آن را آزمایش می‌کند، در پوشه‌ای دیگر بازیابی می‌کند، خروجی را
بایت‌به‌بایت می‌سنجد، یک اسنپ‌شات را **عمداً خراب** می‌کند تا ثابت شود بازیابی آن را رد می‌کند، و در پایان
نگه‌داشت را با پیش‌بینی همان تابع خالص می‌سنجد. همهٔ این کارها روی یک درخت **موقت** انجام می‌شود؛
هرگز به `content/` واقعی دست نمی‌زند.

```bash
npm run backup:drill                       # محتوایی (بدون دیتابیس): ۸ گام اجرا + ۱ گام DB رد می‌شود
npm run backup:drill -- --json             # خروجی ماشین‌خوان
npm run backup:drill -- --no-md            # گزارش ننویس
npm run backup:drill -- --keep-workspace   # پوشهٔ موقت را برای بازرسی نگه دار
npm run backup:drill -- --db-url=postgresql://… --restore-db   # مخرب: دیتابیس هم دامپ و بازیابی می‌شود
```

گزارش هر اجرا در `docs/phase-9/BACKUP-DRILL.md` بازنویسی می‌شود (شاهد زمان‌دار با PASS/FAIL). این فایل
**خروجی واقعی** یکی از اجراهاست، نه طرح روی کاغذ. در اصل چه چیزی اثبات می‌شود:

1. چرخهٔ `backup → verify-only → restore → compare` می‌بندد و درخت بازیابی‌شده **دیگرگون نیست** (SHA-256).
2. اسنپ‌شاتِ دست‌کاری‌شده **رد می‌شود** (exit 2، هیچ نوشتنی) — یعنی بازیابی fail-closed است.
3. هرس نگه‌داشت **دقیقاً** همان‌قدر که `selectRetention` پیش‌بینی می‌کند نگه می‌دارد.
4. گام دیتابیس فقط با `--restore-db` اجرا می‌شود؛ پیش‌فرض عمداً رد (SKIP) می‌شود چون مخرب است.

## ۲. پشتیبان و بازیابی روزمره

```bash
# پشتیبان محتوا: content/ → backups/<stamp-UTC>/content + manifest.json (و هرس خودکار)
npm run backup
npm run backup -- --dry-run --json          # فقط طرح

# با دیتابیس:
PERSIANA_DATABASE_URL=postgresql://… npm run backup
PERSIANA_DATABASE_URL=… npm run backup -- --require-db    # اگر pg_dump شکست خورد، fail کن

# بررسی سلامت، بدون بازنویسی هیچ فایل:
npm run restore -- --from=backups/20261216T120000Z --verify-only

# بازیابی در مسیر دیگر (بازرسی)، یا روی content/ با --force:
npm run restore -- --from=backups/20261216T120000Z --to=/tmp/restored
npm run restore -- --from=backups/20261216T120000Z --to=content --force
```

- **بازیابی fail-closed است:** اگر باز-هش با مانیفست نخواند، **هیچ‌چیز** نوشته نمی‌شود و exit 2 است.
- روی `content/` بدون `--force` نوشته نمی‌شود؛ با `--force` درخت قبلی به‌جای پاک‌شدن در
  `<to>.pre-restore-<stamp>` نگه داشته می‌شود (بن‌بست نمی‌سازیم).
- `backups/` در `.gitignore` است؛ **هیچ پشتیبانی را کامیت نکنید.**

## ۳. زمان‌بندی روی سرور (systemd یا cron)

چرا **دو بار در روز (۰۲ و ۱۴ UTC)**: تا نگه‌داشت ۷ روزانه معنای واقعی داشته باشد (هر روز قطعاً یک اسنپ‌شات)
و RPO ≤ ۱۲–۲۴ ساعت بماند. `Persistent=true` یعنی اگر سرور هنگام اجرا خاموش بود، بعد از بالا آمدن جبران می‌کند.

```bash
# نصب (به‌جای /opt/persiana مسیر checkout خودتان):
sudo cp deploy/systemd/persiana-backup.service /etc/systemd/system/
sudo cp deploy/systemd/persiana-backup.timer   /etc/systemd/system/
sudo install -d -o persiana -g persiana /etc/persiana
sudo install -m 0640 -o persiana -g persiana deploy/backup/backup.env.example /etc/persiana/backup.env
sudoedit /etc/persiana/backup.env            # PERSIANA_ROOT، دیتابیس، age/rclone (اختیاری)
sudo systemctl daemon-reload
sudo systemctl enable --now persiana-backup.timer
systemctl list-timers persiana-backup.timer
sudo systemctl start persiana-backup.service # یک‌بار دستی
journalctl -u persiana-backup.service -n 50 --no-pager
```

معادل cron (اگر systemd را ترجیح نمی‌دهید) — اسکریپت خودش قفل، لاگ و verify دارد:

```cron
14 2,14 * * *  PERSIANA_ROOT=/opt/persiana /opt/persiana/deploy/backup/persiana-backup.sh
```

`deploy/backup/persiana-backup.sh` فقط پوستهٔ نازکی حول CLI خودِ مخزن است: قالب پشتیبان، مانیفست SHA-256 و
نگه‌داشت **داخل `scripts/backup.mjs`** می‌مانند تا یک پیاده‌سازی واحد باشد. پوسته فقط آنچه مخصوص سرور است
می‌افزاید: قفل اجرای هم‌زمان، خط لاگ، یک verify پس از پشتیبان، و دو گام **اختیاری** (رمزنگاری و انتقال).
هر گام اختیاری اگر ابزارش نصب نباشد فقط هشدار می‌دهد و رد می‌شود؛ پشتیبان محتوایی هیچ‌وقت به `age`/`rclone`
وابسته نیست.

## ۴. رمزنگاری و انتقال بیرونی (اختیاری، توصیه‌شده)

```bash
# یک‌بار: تولید کلید؛ کلید خصوصی را آفلاین و بیرون از سرور نگه دارید
age-keygen -o /etc/persiana/age.key
grep public /etc/persiana/age.key        # مقدار age1… را در backup.env بگذارید
# در backup.env:
# PERSIANA_AGE_RECIPIENT=age1…
# PERSIANA_RCLONE_REMOTE=b2:persiana-backups
```

نتیجهٔ فعال‌بودن این‌ها: یک فایل `backups/<slot>.tar.gz.age` و یک کپی در
`<remote>/snapshots/<slot>`. **بازیابی از نسخهٔ رمزنگاری‌شده:**

```bash
age -d -i /etc/persiana/age.key backups/20261216T120000Z.tar.gz.age | tar -xzf - -C /tmp/restore-age
npm run restore -- --from=/tmp/restore-age/20261216T120000Z --verify-only
```

## ۵. بازیابی فاجعه (سناریو، گام‌به‌گام)

1. **آرام باش و بسنج.** `npm run restore -- --from=<slot> --verify-only`. اگر OK نشد، سراغ اسنپ‌شات دیگری برو
   (جدیدترین کافی نیست؛ **سالم‌ترین** را می‌خواهی).
2. **روی مسیر خالی بازیابی کن و بساز:** `npm run restore -- --from=<slot> --to=/tmp/restored` و بعد
   `cd /tmp/restored && …` سایت را بساز/serve کن و یک smoke بزن.
3. **تأیید که شد**، روی محل اصلی برگردان: `npm run restore -- --from=<slot> --to=content --force`
   (درخت خراب در `<to>.pre-restore-<stamp>` حفظ می‌شود).
4. **دیتابیس (اگر جدا deploy شده):** `npm run restore -- --from=<slot> --restore-db --db-url=postgresql://…`
   یادآوری: دیتابیس یک **ایندکس مشتق** است (ADR-0001)؛ اگر دامپ خراب بود، می‌توان از `content/` با seed بازساخت.
5. **نتیجه را ثبت کن:** در `docs/phase-9/BACKUP-DRILL.md` و پیام کامیت، slot، بازهٔ از‌دست‌رفته و زمان
   بازیابی را بنویس (بازخورد به RPO/RTO).

- **RPO هدف:** ≤ ۲۴ ساعت (با دوبار اجرا، عملاً ≤ ۱۲). **RTO هدف:** ≤ ۲ ساعت.

## ۶. تست‌ها

```bash
npm run backup:drill:test        # دریل + توابع خالص (۷ بررسی)
npm run ops:test                 # backup + rollback + compose
npm run deploy-backup:test       # دارایی‌های سرور (systemd/شل/env)
npm run selftest:tools           # همهٔ ابزارهای آفلاین
```

## ۷. وابسته به بیرون (اجرا نشده — صادقانه)

| کار | چه چیزی لازم است |
|---|---|
| زمان‌بندی واقعی روی سرور | یک میزبان با systemd/cron + کاربر `persiana` |
| رمزنگاری واقعی | `age` + کلید خصوصی آفلاین |
| انتقال بیرونی واقعی | `rclone` پیکربندی‌شده + مقصد (B2/S3/…) |
| دامپ/بازیابی دیتابیس | `pg_dump`/`pg_restore` + یک PostgreSQL واقعی (fallback مخزن فایلی هم موجود است) |
| هشدار شکست پشتیبان | `PERSIANA_NOTIFY_WEBHOOK` |

پس‌زمینهٔ تصمیم‌ها: `docs/DEVOPS.md` · `docs/adr/0001-…` · شاهد اجرا: `docs/phase-9/BACKUP-DRILL.md`.
