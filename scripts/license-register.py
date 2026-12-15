#!/usr/bin/env python3
"""PERSIANA image licence register (Phase 0: "ممیزی مجوز تصاویر").

One spreadsheet for all images of the ten works, so licences can be filled in bulk and written back to media.yaml.

  python3 scripts/license-register.py export   # media.yaml -> docs/phase-0/image-license-register.csv  (keeps what you already typed)
  python3 scripts/license-register.py apply    # CSV -> media.yaml (+ content/media-manifest/audit-2026-11.csv), validated
  python3 scripts/license-register.py report   # docs/phase-0/image-license-status.md (per work: verified / blocked / missing)
  python3 scripts/license-register.py gate     # exit 1 unless every work is release-ready (use before public release)

Workflow: export -> open CSV in Excel/Sheets (UTF-8) -> fill source_url, author, license (+version), set license_verified=yes
only when you really checked the source page -> apply -> report.   Never mark a licence verified from memory.
Allowed licences: CC0, PD, CC BY, CC BY-SA, own-photo, written-agreement (docs/phase-0/image-intake-checklist.md).
"""
import csv, re, sys, hashlib
from pathlib import Path
import yaml
try:
    from PIL import Image
except ImportError:
    Image = None

ROOT = Path(__file__).resolve().parents[1]
H = ROOT / 'content' / 'heritage'
REG = ROOT / 'docs' / 'phase-0' / 'image-license-register.csv'
REPORT = ROOT / 'docs' / 'phase-0' / 'image-license-status.md'
AUDIT = ROOT / 'content' / 'media-manifest' / 'audit-2026-11.csv'
ALLOWED = ['CC0', 'PD', 'CC BY', 'CC BY-SA', 'own-photo', 'written-agreement']
NEEDS_ATTR = {'CC BY', 'CC BY-SA', 'written-agreement'}
YES = {'yes', 'y', 'true', '1', 'بله', 'x'}
COLS = ['work_slug', 'file_name', 'role', 'width', 'height', 'status', 'auto_issues', 'suggested_action',
        'source_url', 'author', 'license', 'license_version', 'attribution_text', 'license_verified',
        'alt_fa', 'alt_en', 'your_notes']
EDIT = ['status', 'source_url', 'author', 'license', 'license_version', 'attribution_text', 'license_verified', 'alt_fa', 'alt_en']

def works():
    return [w['slug'] for w in yaml.safe_load(open(H / '_pilot.yaml', encoding='utf-8'))['works']]

def load(slug):
    p = H / slug / 'media.yaml'
    return p, yaml.safe_load(open(p, encoding='utf-8')) or {}

def norm_license(v: str) -> str:
    v = (v or '').strip()
    for a in ALLOWED:
        if v.lower().replace('_', '-') == a.lower(): return a
    return v

def issues(slug, im, media):
    out = []
    n = (im.get('notes') or '')
    if not im.get('source_url'): out.append('no-source')
    if not im.get('author'): out.append('no-author')
    if norm_license(im.get('license')) not in ALLOWED: out.append('licence-missing-or-not-allowed')
    w, h = int(im.get('width') or 0), int(im.get('height') or 0)
    if w and h and min(w, h) < 800: out.append('low-res(<800 short side)')
    if im.get('role') == 'hero' and w and w < 1600: out.append('hero<1600w')
    low = n.lower()
    if 'واترمارک' in n or 'watermark' in low or 'karnaval' in low or 'respina' in low or 'logo' in low: out.append('WATERMARK')
    if 'overlay' in low or 'متن روی' in n or 'text overlay' in low: out.append('text-overlay')
    if 'غیرعکاسی' in n or 'render' in low or 'بازسازی' in n: out.append('non-photo?')
    f = H / slug / 'images' / im['file_name']
    if not f.exists(): out.append('FILE-MISSING')
    elif Image:
        try:
            with Image.open(f) as I:
                if (w, h) != I.size: out.append(f'size-mismatch({I.size[0]}x{I.size[1]})')
        except Exception: out.append('unreadable')
    return out

def action(iss):
    if 'FILE-MISSING' in iss or 'WATERMARK' in iss or 'non-photo?' in iss or 'text-overlay' in iss: return 'replace'
    if any(i.startswith('licence') or i in ('no-source', 'no-author') for i in iss): return 'find-licence'
    if any(i.startswith('low-res') or i.startswith('hero') for i in iss): return 'find-larger'
    return 'ok'

def verified(im): return str(im.get('license_verified', '')).strip().lower() in YES or im.get('license_verified') is True

def export():
    old = {}
    if REG.exists():
        for r in csv.DictReader(open(REG, encoding='utf-8-sig', newline='')): old[(r['work_slug'], r['file_name'])] = r
    rows = []
    for s in works():
        _, m = load(s)
        for im in m.get('images') or []:
            iss = issues(s, im, m)
            r = {c: '' for c in COLS}
            r.update(work_slug=s, file_name=im['file_name'], role=im.get('role', ''), width=im.get('width', ''), height=im.get('height', ''),
                     status=im.get('status', ''), auto_issues=';'.join(iss), suggested_action=action(iss))
            for c in ['source_url', 'author', 'license', 'license_version', 'attribution_text', 'alt_fa', 'alt_en']: r[c] = im.get(c, '') or ''
            r['license_verified'] = 'yes' if verified(im) else 'no'
            prev = old.get((s, im['file_name']))
            if prev:
                for c in EDIT + ['your_notes']:
                    if (prev.get(c) or '').strip(): r[c] = prev[c]
            rows.append(r)
    REG.parent.mkdir(parents=True, exist_ok=True)
    with open(REG, 'w', encoding='utf-8-sig', newline='') as f:
        w = csv.DictWriter(f, COLS); w.writeheader(); w.writerows(rows)
    print(f'exported {len(rows)} images -> {REG.relative_to(ROOT)}')

def make_attr(r):
    lic = f"{r['license']} {r['license_version']}".strip()
    return f"{r['author']} — {lic} — {r['source_url']}"

def apply(path=None):
    path = Path(path) if path else REG
    rows = list(csv.DictReader(open(path, encoding='utf-8-sig', newline='')))
    by = {}
    for r in rows: by.setdefault(r['work_slug'], []).append(r)
    errors, changed = [], 0
    audit_rows = None
    if AUDIT.exists():
        with open(AUDIT, encoding='utf-8-sig', newline='') as f: rd = csv.DictReader(f); audit_fields = rd.fieldnames; audit_rows = list(rd)
    for s, rs in by.items():
        p, m = load(s)
        idx = {im['file_name']: im for im in (m.get('images') or [])}
        dirty = False
        for r in rs:
            im = idx.get(r['file_name'])
            if im is None: errors.append(f"{s}/{r['file_name']}: not in media.yaml"); continue
            r['license'] = norm_license(r['license'])
            wants = (r.get('license_verified') or '').strip().lower() in YES
            if wants:
                miss = [c for c in ('source_url', 'author', 'license') if not (r.get(c) or '').strip()]
                if miss: errors.append(f"{s}/{r['file_name']}: license_verified=yes but missing {miss}"); wants = False
                elif r['license'] not in ALLOWED: errors.append(f"{s}/{r['file_name']}: licence '{r['license']}' not in {ALLOWED}"); wants = False
                elif r['license'] in NEEDS_ATTR and not (r.get('attribution_text') or '').strip(): r['attribution_text'] = make_attr(r)
            new = {c: (r.get(c) or '').strip() for c in EDIT if c != 'license_verified'}
            new['license'] = r['license']
            for c, v in new.items():
                if c == 'status' and v not in ('approved', 'needs-review', 'rejected'): continue
                if v != (im.get(c) or '') and (v or c in ('source_url', 'author', 'license', 'license_version', 'attribution_text')):
                    # do not blank an existing value with an empty cell
                    if not v and im.get(c): continue
                    im[c] = v; dirty = True
            if bool(im.get('license_verified')) != wants: im['license_verified'] = wants; dirty = True
            if wants and 'OWNER OVERRIDE' in (im.get('notes') or '') and 'licence verified' not in im['notes']:
                im['notes'] += f"; licence verified (register {Path(path).name}); override no longer relevant"; dirty = True
        if dirty:
            changed += 1
            yaml.safe_dump(m, open(p, 'w', encoding='utf-8'), allow_unicode=True, sort_keys=False, width=1000)
    if audit_rows is not None:
        key = {(r['work_slug'], r['file_name']): r for r in audit_rows}
        for r in rows:
            a = key.get((r['work_slug'], r['file_name']))
            if a:
                for c in ('source_url', 'author', 'license', 'license_version', 'attribution_text', 'status'):
                    if c in a and (r.get(c) or '').strip(): a[c] = r[c].strip()
        with open(AUDIT, 'w', encoding='utf-8-sig', newline='') as f:
            w = csv.DictWriter(f, audit_fields); w.writeheader(); w.writerows(audit_rows)
    for e in errors: print('ERROR', e)
    print(f'applied: {changed} media.yaml file(s) updated, {len(errors)} row(s) rejected')
    return 1 if errors else 0

BLOCK = ('WATERMARK', 'non-photo?', 'FILE-MISSING', 'text-overlay', 'unreadable')

def stats():
    res = []
    for s in works():
        _, m = load(s); ims = m.get('images') or []; need = int(m.get('required_minimum', 5))
        det = []
        for im in ims:
            iss = issues(s, im, m)
            ready = im.get('status') == 'approved' and verified(im) and not any(b in iss for b in BLOCK) and norm_license(im.get('license')) in ALLOWED
            det.append((im, iss, ready))
        total = len(ims); appr = sum(1 for im in ims if im.get('status') == 'approved')
        ver = sum(1 for d in det if verified(d[0])); ready = sum(1 for d in det if d[2])
        block = sum(1 for d in det if any(b in d[1] for b in BLOCK))
        hero_ok = any(d[0].get('role') == 'hero' and d[2] for d in det)
        res.append(dict(slug=s, total=total, approved=appr, verified=ver, ready=ready, blocked=block, need=need, hero_ok=hero_ok,
                        ok=(ready >= need and hero_ok), det=det))
    return res

def report():
    r = stats()
    L = ['# وضعیت مجوز تصاویر (تولید خودکار)', '', 'اجرا: `python3 scripts/license-register.py report`  ·  ثبت و ویرایش: `docs/phase-0/image-license-register.csv`', '',
         'صف اجرایی اقدام‌ها (رتبه‌بندی ارزان‌ترین شروع و فهرست هر تصویر): `docs/phase-0/LICENSE-QUEUE.md` — اجرا: `npm run license:queue`', '',
         '**معیار آمادگی انتشار هر اثر:** دست‌کم `required_minimum` (پیش‌فرض ۵) تصویر با `status=approved` **و** `license_verified=yes` (منبع، عکاس، مجوز مجاز، ثبت‌شده)، بدون واترمارک/متن روی عکس/تصویر غیرعکاسی؛ و دست‌کم یک Hero آماده.', '',
         '> «approved» فعلی تصمیم مالک (override) است و **مجوز را تأیید نمی‌کند**. تا verified نشدن، انتشار عمومی مجاز نیست.', '',
         '| اثر | کل | approved | مجوزِ تأییدشده | آمادهٔ انتشار | مسدودکننده (واترمارک/…) | لازم | Hero آماده | وضعیت |', '|---|---|---|---|---|---|---|---|---|']
    for x in r: L.append(f"| {x['slug']} | {x['total']} | {x['approved']} | {x['verified']} | {x['ready']} | {x['blocked']} | {x['need']} | {'✔' if x['hero_ok'] else '✘'} | {'✅ آماده' if x['ok'] else '⛔ ناکافی'} |")
    tot = lambda k: sum(x[k] for x in r)
    L += ['', f"**جمع:** {tot('total')} تصویر؛ approved {tot('approved')}؛ مجوز تأییدشده {tot('verified')}؛ آمادهٔ انتشار {tot('ready')}؛ مسدودکننده {tot('blocked')}.", '']
    cnt = {}
    for x in r:
        for im, iss, _ in x['det']:
            for i in iss: cnt[i.split('(')[0]] = cnt.get(i.split('(')[0], 0) + 1
    L += ['## مشکلات خودکار (تعداد تصویر)', '', '| مشکل | تعداد |', '|---|---|'] + [f'| {k} | {v} |' for k, v in sorted(cnt.items(), key=lambda kv: -kv[1])]
    L += ['', '## ‌اقدام پیشنهادی', '', '1. `replace`: تصاویر دارای واترمارک/متن/غیرعکاسی را با تصویر مجاز جایگزین کنید (راهنما: `docs/phase-0/image-license-guide.md`).',
          '2. `find-licence`: برای هر عکس صفحهٔ منبع را پیدا کنید و source_url/author/license را در CSV بنویسید؛ فقط پس از بررسی `license_verified=yes`.',
          '3. `find-larger`: نسخهٔ بزرگ‌تر (≥ ۸۰۰ پیکسل ضلع کوتاه؛ Hero ≥ ۲۴۰۰ پهنا) بگیرید.', '4. `python3 scripts/license-register.py apply` سپس `report`.']
    REPORT.write_text('\n'.join(L) + '\n', encoding='utf-8')
    print(f'written {REPORT.relative_to(ROOT)}: ready {tot("ready")}/{tot("total")}, blocked {tot("blocked")}')

def gate():
    r = stats(); bad = [x for x in r if not x['ok']]
    for x in bad: print(f"NOT READY {x['slug']}: ready {x['ready']}/{x['need']} hero_ok={x['hero_ok']} blocked={x['blocked']}")
    print('GATE', 'PASS' if not bad else f'FAIL ({len(bad)}/{len(r)} works not release-ready)')
    return 1 if bad else 0

if __name__ == '__main__':
    cmd = sys.argv[1] if len(sys.argv) > 1 else 'report'
    if cmd == 'export': export()
    elif cmd == 'apply': sys.exit(apply(sys.argv[2] if len(sys.argv) > 2 else None))
    elif cmd == 'report': report()
    elif cmd == 'gate': sys.exit(gate())
    else: print(__doc__)
