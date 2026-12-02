#!/usr/bin/env python3
"""PERSIANA media intake (Phase 0.2).

Put incoming photos in content/media-inbox/ named  {slug}__{role}__{nn}.{ext}
(e.g. persepolis__hero__01.jpg). Optional content/media-inbox/credits.csv with columns:
file_name,source_url,author,license,license_version,attribution_text,alt_fa,alt_en,notes

Dry run (default) prints a report only. --commit moves originals to
content/media-originals/{slug}/, appends to content/heritage/{slug}/media.yaml and
content/media-manifest/audit-2026-11.csv.

Status rule: approved only when license is allowed AND author is present AND
(source_url present OR license is own-photo/written-agreement) AND attribution_text
is present for CC BY / CC BY-SA. Anything else = needs-review (reasons in notes).
"""
import argparse, csv, hashlib, os, re, shutil, sys
from pathlib import Path
import yaml
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
HERITAGE = ROOT / 'content' / 'heritage'
AUDIT = ROOT / 'content' / 'media-manifest' / 'audit-2026-11.csv'
COLS = ['work_slug','file_name','source_url','author','license','license_version','attribution_text',
        'width','height','orientation','role','sha256','accessed_at','status','notes']
ALLOWED = {'CC0','PD','CC BY','CC BY-SA','own-photo','written-agreement'}
NEEDS_ATTR = {'CC BY','CC BY-SA'}
NO_URL_OK = {'own-photo','written-agreement'}
PAT = re.compile(r'^(?P<slug>[a-z0-9-]+)__(?P<role>[a-z0-9-]+)__(?P<nn>\d{2})\.(jpe?g|png|webp|tiff?)$', re.I)
ROLE_GROUP = {'hero':'hero-landscape-2400w','portrait':'portrait-crop','overview':'overview-or-aerial','detail':'architectural-detail'}

def sha(p):
    h = hashlib.sha256()
    with open(p,'rb') as f:
        for b in iter(lambda: f.read(1<<20), b''): h.update(b)
    return h.hexdigest()

def load_audit():
    if not AUDIT.exists(): return []
    with open(AUDIT, newline='', encoding='utf-8') as f: return list(csv.DictReader(f))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--inbox', default=str(ROOT/'content'/'media-inbox'))
    ap.add_argument('--commit', action='store_true')
    ap.add_argument('--today', default=None, help='accessed_at override (YYYY-MM-DD)')
    a = ap.parse_args()
    inbox = Path(a.inbox)
    slugs = {w['slug'] for w in yaml.safe_load(open(HERITAGE/'_pilot.yaml', encoding='utf-8'))['works']}
    credits = {}
    cp = inbox/'credits.csv'
    if cp.exists():
        with open(cp, newline='', encoding='utf-8') as f:
            for r in csv.DictReader(f): credits[r['file_name']] = r
    audit = load_audit()
    seen = {r['sha256'] for r in audit if r.get('sha256')}
    today = a.today or __import__('datetime').date.today().isoformat()
    files = sorted(p for p in inbox.glob('*') if p.is_file() and p.name != 'credits.csv') if inbox.exists() else []
    rows, problems = [], []
    for p in files:
        m = PAT.match(p.name)
        if not m: problems.append(f'SKIP {p.name}: name must be {{slug}}__{{role}}__{{nn}}.ext'); continue
        slug, role = m['slug'], m['role']
        if slug not in slugs: problems.append(f'SKIP {p.name}: unknown slug {slug}'); continue
        try:
            with Image.open(p) as im: w, h = im.size
        except Exception as e:
            problems.append(f'SKIP {p.name}: unreadable image ({e})'); continue
        d = sha(p)
        if d in seen: problems.append(f'SKIP {p.name}: duplicate of an already recorded image'); continue
        seen.add(d)
        c = credits.get(p.name, {})
        lic = (c.get('license') or '').strip()
        author = (c.get('author') or '').strip()
        url = (c.get('source_url') or '').strip()
        attr = (c.get('attribution_text') or '').strip()
        why = []
        if lic not in ALLOWED: why.append('license missing/not allowed')
        if not author: why.append('author missing')
        if lic not in NO_URL_OK and not url: why.append('source_url missing')
        if lic in NEEDS_ATTR and not attr: why.append('attribution_text missing')
        if role == 'hero' and w < 2400: why.append(f'hero width {w}<2400 (low-res)')
        if min(w, h) < 800: why.append('shorter side <800px')
        status = 'approved' if not why else 'needs-review'
        notes = '; '.join(filter(None, [c.get('notes','').strip(), *why]))
        rows.append(dict(work_slug=slug, file_name=p.name, source_url=url, author=author, license=lic,
            license_version=(c.get('license_version') or '').strip(), attribution_text=attr, width=w, height=h,
            orientation='landscape' if w > h else 'portrait' if h > w else 'square', role=role, sha256=d,
            accessed_at=today, status=status, notes=notes, _alt_fa=c.get('alt_fa',''), _alt_en=c.get('alt_en',''), _src=p))
    # ---- report
    print(f'inbox: {inbox}  files: {len(files)}  accepted: {len(rows)}  mode: {"COMMIT" if a.commit else "dry-run"}')
    for r in rows: print(f"  {r['status']:12} {r['file_name']}  {r['width']}x{r['height']}  {r['notes']}")
    for x in problems: print('  '+x)
    if a.commit and rows:
        AUDIT.parent.mkdir(parents=True, exist_ok=True)
        new = not AUDIT.exists() or AUDIT.stat().st_size == 0
        with open(AUDIT, 'a', newline='', encoding='utf-8') as f:
            wr = csv.DictWriter(f, fieldnames=COLS, extrasaction='ignore')
            if new: wr.writeheader()
            for r in rows: wr.writerow(r)
        for slug in {r['work_slug'] for r in rows}:
            mp = HERITAGE/slug/'media.yaml'
            doc = yaml.safe_load(open(mp, encoding='utf-8')) or {}
            doc.setdefault('images', [])
            for r in [x for x in rows if x['work_slug'] == slug]:
                dest_dir = ROOT/'content'/'media-originals'/slug; dest_dir.mkdir(parents=True, exist_ok=True)
                shutil.move(str(r['_src']), str(dest_dir/r['file_name']))
                doc['images'].append({k: r[k] for k in ['file_name','source_url','author','license','license_version',
                    'attribution_text','width','height','role','sha256','accessed_at','status','notes']}
                    | {'alt_fa': r['_alt_fa'], 'alt_en': r['_alt_en']})
            yaml.safe_dump(doc, open(mp,'w',encoding='utf-8'), allow_unicode=True, sort_keys=False, width=100)
    # ---- per-work coverage (from media.yaml after commit, or including this dry run)
    print('\ncoverage (approved / required_minimum):')
    for slug in sorted(slugs):
        doc = yaml.safe_load(open(HERITAGE/slug/'media.yaml', encoding='utf-8')) or {}
        imgs = list(doc.get('images') or [])
        if not a.commit: imgs += [{'role': r['role'], 'status': r['status']} for r in rows if r['work_slug'] == slug]
        ok = [i for i in imgs if i.get('status') == 'approved']
        roles = {i.get('role') for i in ok}
        missing = [v for k, v in ROLE_GROUP.items() if k not in roles]
        print(f"  {slug:32} {len(ok)}/{doc.get('required_minimum',5)}  missing roles: {', '.join(missing) if missing else '-'}")

if __name__ == '__main__':
    main()
