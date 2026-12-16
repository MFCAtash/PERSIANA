# دریل پشتیبان‌گیری و بازیابی (تولید خودکار)

اجرا: `npm run backup:drill` · تاریخ: 2026-12-16T12:02:12.655Z · محیط موقت: `<temp>/persiana-drill-7KiHyg`

**PASS** — 8 گام موفق · 0 ناموفق · 1 رد‌شده

| # | گام | وضعیت | جزئیات |
|---|---|---|---|
| 1 | fixture content written (never the real content/) | ✅ | 4 file(s) in a throwaway temp dir |
| 2 | backup (content-only) | ✅ | 4 file(s), 197 B → 20261216T120212Z |
| 3 | verify-only re-hashes the snapshot | ✅ | 4/4 match |
| 4 | restore to a fresh directory | ✅ | restored to a fresh temp directory |
| 5 | restored tree is byte-identical (SHA-256) | ✅ | 4 file(s); missing 0, extra 0, changed 0 |
| 6 | a snapshot file was deliberately corrupted | ✅ | heritage/demo/meta.yaml |
| 7 | restore refuses the damaged snapshot (exit 2, writes nothing) | ✅ | exit 2 |
| 8 | prune keeps exactly 7 daily + 4 weekly | ✅ | 9 kept, 4 removed (predicted 9 keep / 4 drop) |
| 9 | database dump + restore | ⏭️ | set --db-url (and --restore-db) to include the database |

## معنا

- این دریل روی یک درخت محتوای **موقت** اجرا می‌شود، نه روی `content/` واقعی؛ هیچ فایل مخزن تغییر نمی‌کند.
- «اسنپ‌شات خراب رد شد» یعنی بازیابی **fail-closed** است: اگر باز-هش با مانیفست نخواند، هیچ چیزی نوشته نمی‌شود.
- «بازیابی بایت‌به‌بایت» یعنی `restore` همان SHA-256 را برمی‌گرداند که `backup` دید.
- بخش دیتابیس فقط با `--db-url` و `--restore-db` اجرا می‌شود (چون مخرب است)؛ وگرنه SKIP گزارش می‌شود.

> این فایل شاهد اجرای واقعی است، نه طرح. جزئیات عملیات: `docs/phase-9/BACKUP-RESTORE.fa.md`.
