#!/usr/bin/env python3
"""PERSIANA Phase 0 exit check (roadmap §9, phase 0 "معیار خروج").
Reads the repository and the owner's evidence files and prints/writes the real state of every Phase 0 item.
  python3 scripts/phase0-check.py            print + write docs/phase-0/phase0-exit-check.md
  python3 scripts/phase0-check.py --strict   exit 1 unless every item is PASS (CI / "may I start Phase 3?")
Status:  PASS = done and verifiable here · OWNER = needs an action/decision/file only the owner can supply
         WARN = done but with a caveat that blocks public release · FAIL = a defect in the repo (fix it)
"""
import json, re, subprocess, sys
from pathlib import Path
import yaml

# Persian/emoji output crashes on a legacy Windows console codepage (cp1256)
# after the file is written; force UTF-8 stdout like pilot-status.py.
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
rows = []
def add(id_, title, status, detail): rows.append((id_, title, status, detail))
def has(p): return (ROOT / p).exists()
def read(p): return (ROOT / p).read_text(encoding='utf-8', errors='ignore') if has(p) else ''

# 0.1 pilot list
pilot = yaml.safe_load(read('content/heritage/_pilot.yaml'))['works']
n_id = sum(1 for w in pilot if w.get('unesco_id_verified'))
add('P0-1', 'فهرست ۱۰ اثر پایلوت قفل شده (D1)', 'PASS' if len(pilot) == 10 else 'FAIL', f'{len(pilot)} اثر در _pilot.yaml، ADR-0007')
add('P0-1b', 'تطبیق شناسه/سال/معیار با صفحهٔ رسمی یونسکو (C2)', 'PASS' if n_id == 10 else 'OWNER', f'{n_id}/10 شناسه تأییدشده؛ نیازمند مراجعه به whc.unesco.org (شناسه‌ها هنوز کاندیدا هستند)')

# 0.2 images
r = subprocess.run([sys.executable, str(ROOT / 'scripts/license-register.py'), 'gate'], capture_output=True, text=True)
imgs = sum(len((yaml.safe_load(read(f'content/heritage/{w["slug"]}/media.yaml')) or {}).get('images') or []) for w in pilot)
lic = sum(1 for w in pilot for i in ((yaml.safe_load(read(f'content/heritage/{w["slug"]}/media.yaml')) or {}).get('images') or []) if i.get('license_verified') is True)
add('P0-2', 'ممیزی مجوز تصاویر (منبع/عکاس/مجوز ثبت و تأیید)', 'PASS' if r.returncode == 0 else 'OWNER',
    f'{imgs} تصویر ثبت‌شده (همه approved با override مالک)؛ مجوز تأییدشده: {lic}. ' + r.stdout.strip().splitlines()[-1] + '. ابزار: scripts/license-register.py، راهنما: docs/phase-0/image-license-guide.md')

# 0.3 fonts
tok = read('packages/design-tokens/src/tokens.source.json')
fonts_ok = all(has(p) for p in ['packages/fonts/fonts.css', 'packages/fonts/src/Amiri/OFL.txt', 'packages/fonts/src/Lateef/OFL.txt',
                                'packages/fonts/web/Amiri-Regular.woff', 'packages/fonts/web/Lateef-Regular.woff', 'apps/web/public/fonts/fonts.css', 'docs/adr/0008-persian-fonts-amiri-lateef.md'])
stale = [k for k in ('Vazirmatn', 'Estedad', 'Morabba') if k in tok]
add('P0-3', 'فونت فارسی: امیری + لطیف (مجوز OFL، فایل‌ها، توکن، تست جفت‌شدن)', 'PASS' if fonts_ok and not stale and 'Lateef Persiana' in tok else 'FAIL',
    f'ADR-0008؛ stale refs در توکن‌ها: {stale or "ندارد"}؛ تست: docs/phase-0/fonts/font-pairing-test.html')
w2 = has('packages/fonts/web/Amiri-Regular.woff2')
add('P0-3b', 'فایل‌های WOFF2 (حجم کمتر؛ نیاز به brotli)', 'PASS' if w2 else 'OWNER', 'WOFF2 ساخته شده' if w2 else 'اجرا: pip install brotli && npm run fonts:build && npm run fonts:sync، سپس commit (پیش از فاز ۳)')
add('P0-3c', 'Inter و Playfair Display (لاتین) خودمیزبان', 'OWNER', 'در این محیط دانلود ممکن نبود؛ فاز ۳: دانلود یک‌باره از منبع رسمی و قرار دادن در packages/fonts (مجوز OFL را تأیید کنید)')

# 0.4 tools access
rep = ROOT / 'docs/phase-0/env-report.json'
if rep.exists():
    d = json.loads(rep.read_text(encoding='utf-8'))
    bad = [x['name'] for x in d['network'] if x['req'] and x['verdict'] != 'OK'] + [x['name'] for x in d['local'] if x['req'] and not x['ok']]
    add('P0-4', 'تست دسترسی ابزارها (npm، GitHub، فونت، Figma، CDN)', 'PASS' if not bad else 'OWNER', f'گزارش {d["date"][:10]}؛ ناموفقِ الزامی: {bad or "ندارد"}')
else:
    add('P0-4', 'تست دسترسی ابزارها (npm، GitHub، فونت، Figma، CDN)', 'OWNER', 'ابزار آماده است؛ باید روی رایانه/شبکهٔ شما اجرا شود: npm run env:check:write (از یک شبکهٔ دوم هم تکرار کنید)')

# 0.5 repo + README
git_ok = has('.git')
repo_files = ['README.md', '.gitignore', '.gitattributes', '.editorconfig', '.nvmrc', 'requirements.txt', 'CONTRIBUTING.md', 'NOTICE.md', '.github/workflows/phase0-checks.yml', '.github/pull_request_template.md', 'docs/phase-0/PREREQUISITES.md']
miss = [p for p in repo_files if not has(p)]
add('P0-5', 'ریپو و README اولیه', 'PASS' if not miss and git_ok else 'FAIL', f'git: {"هست" if git_ok else "نیست"}؛ فایل‌های غایب: {miss or "ندارد"}')
add('P0-5b', 'انتشار ریپو روی GitHub (remote)', 'OWNER', 'نیاز به حساب شما: scripts/publish-repo.sh (یا gh repo create) — محلی ساخته شد، remote تنظیم نشده')

# 0.6 host
adr = read('docs/adr/0009-static-host-cloudflare-pages.md')
add('P0-6', 'تصمیم هاست ایستا', 'PASS' if 'Status: accepted' in adr else 'OWNER', 'ADR-0009 «proposed»: Cloudflare Pages (اصلی) + VPS/Nginx (جایگزین آماده)؛ تأیید نهایی پس از گزارش env:check و انتخاب دامنه')

# 0.7 F1/F2
f1 = list((ROOT / 'content/atlas-inbox').glob('F1*')) if has('content/atlas-inbox') else []
f2 = list((ROOT / 'content/atlas-inbox').glob('F2*')) if has('content/atlas-inbox') else []
add('P0-7', 'F1: persepolis.fa.mdx + facts-persepolis.md', 'PASS' if f1 else 'OWNER', f'{len(f1)} فایل در content/atlas-inbox' if f1 else 'ارسال نشده؛ راهنما: docs/phase-0/F1-F2-handoff.md')
add('P0-7b', 'F2: ضمیمهٔ اطلس (نام ۱۴ بخش + Voice Guide)', 'PASS' if f2 else 'OWNER', f'{len(f2)} فایل' if f2 else 'ارسال نشده')
add('P0-7c', 'تبدیل fa.draft.md ← fa.mdx (C3)', 'OWNER', 'بدون F1/F2 شروع نمی‌شود؛ قالب موقت آماده: content/_templates/fa.mdx.template.md')

# 0.8 design pipeline health
try:
    cr = json.loads(read('packages/design-tokens/dist/contrast-report.json'))
    fails = [x for x in cr if not x.get('pass', True) and not x.get('advisory')]
    add('P0-8', 'سلامت توکن‌ها و کنتراست پس از تغییر فونت', 'PASS' if not fails else 'FAIL', f'{len(cr)} بررسی، {len(fails)} خطای الزامی')
except Exception as e:
    add('P0-8', 'سلامت توکن‌ها', 'FAIL', str(e))

ICON = {'PASS': '✅', 'OWNER': '⏳', 'WARN': '⚠️', 'FAIL': '❌'}
cnt = {k: sum(1 for r in rows if r[2] == k) for k in ICON}
out = ['# بررسی معیار خروج فاز ۰ (تولید خودکار)', '', 'اجرا: `python3 scripts/phase0-check.py`', '',
       '✅ انجام و قابل راستی‌آزمایی · ⏳ نیازمند اقدام/فایل/تصمیم مالک · ⚠️ انجام با محدودیت · ❌ نقص در ریپو', '',
       '| # | مورد | وضعیت | توضیح |', '|---|---|---|---|'] + [f'| {i} | {t} | {ICON[s]} | {d} |' for i, t, s, d in rows] + ['',
       f'**جمع:** ✅ {cnt["PASS"]} · ⏳ {cnt["OWNER"]} · ⚠️ {cnt["WARN"]} · ❌ {cnt["FAIL"]}', '',
       '**معیار خروج نقشه راه:** «هر اثر پایلوت تصاویر و منابع مجاز کافی دارد؛ ابزارهای فرانت‌اند در دسترس‌اند.» ← بسته شدن ⏳ بندهای P0-2، P0-4 (و P0-6) لازم است. P0-7 برای شروع فاز ۳ لازم نیست، اما برای انتشار متن‌ها لازم است.']
(ROOT / 'docs/phase-0/phase0-exit-check.md').write_text('\n'.join(out) + '\n', encoding='utf-8')
for i, t, s, d in rows: print(f'{ICON[s]} {i:<6} {t}\n        {d}')
print(f'\nPASS {cnt["PASS"]} · OWNER {cnt["OWNER"]} · WARN {cnt["WARN"]} · FAIL {cnt["FAIL"]}')
if cnt['FAIL'] or (('--strict' in sys.argv) and (cnt['OWNER'] or cnt['WARN'])): sys.exit(1)
