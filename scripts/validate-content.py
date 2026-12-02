#!/usr/bin/env python3
"""Dependency-light content validator (PyYAML only). Mirrors apps/web/src/lib/content/schema.ts (Zod).
Policy (ADR-0011): draft-tolerant, publish-strict.
  python3 scripts/validate-content.py              validate content/heritage/*  (exit 1 on errors)
  python3 scripts/validate-content.py --fixtures   run content-schema/fixtures/cases.json against these rules
  python3 scripts/validate-content.py --json       machine-readable issues
The Zod schema is authoritative for the Next.js build; this script lets CI and contributors check content without npm.
"""
import json, re, sys
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parents[1]
H = ROOT / 'content' / 'heritage'
SLUG = re.compile(r'^[a-z0-9-]+$'); DATE = re.compile(r'^\d{4}-\d{2}-\d{2}$'); ROMAN = re.compile(r'^(i|ii|iii|iv|v|vi|vii|viii|ix|x)$')
CATS = {'cultural', 'natural', 'intangible', 'tentative'}; STAT = {'draft', 'reviewed', 'published'}; CONF = {'confirmed', 'probable', 'disputed', 'unverified'}
PUBLISHED_REQUIRED = ['unesco_id', 'unesco_year', 'serial', 'province', 'coordinates', 'period', 'voice', 'sources']
isnum = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)
isint = lambda v: isinstance(v, int) and not isinstance(v, bool)

def validate_frontmatter(fm):
    """returns list of (path, message)"""
    e = []
    if not isinstance(fm, dict): return [('', 'frontmatter missing or not a mapping')]
    def need(k, ok, msg):
        if k not in fm: e.append((k, 'required')); return
        if not ok(fm[k]): e.append((k, msg))
    need('slug', lambda v: isinstance(v, str) and SLUG.match(v), 'slug: lowercase latin letters, digits, hyphen')
    need('locale', lambda v: v in ('fa', 'en'), 'must be fa|en')
    need('name_fa', lambda v: isinstance(v, str) and v, 'non-empty string')
    need('name_en', lambda v: isinstance(v, str) and v, 'non-empty string')
    need('category', lambda v: v in CATS, f'one of {sorted(CATS)}')
    need('status', lambda v: v in STAT, f'one of {sorted(STAT)}')
    need('verified', lambda v: isinstance(v, bool), 'boolean')
    need('confidence', lambda v: v in CONF, f'one of {sorted(CONF)}')
    for k in ('slug_fa', 'slug_en'):
        if k in fm and not (isinstance(fm[k], str) and SLUG.match(fm[k])): e.append((k, 'bad slug'))
    if 'unesco_id' in fm and not (isint(fm['unesco_id']) and fm['unesco_id'] >= 1): e.append(('unesco_id', 'integer >= 1'))
    if 'unesco_year' in fm and not (isint(fm['unesco_year']) and fm['unesco_year'] >= 1978): e.append(('unesco_year', 'integer >= 1978'))
    if 'criteria' in fm and not (isinstance(fm['criteria'], list) and all(isinstance(c, str) and ROMAN.match(c) for c in fm['criteria'])): e.append(('criteria', 'list of roman numerals i..x'))
    if 'serial' in fm and not isinstance(fm['serial'], bool): e.append(('serial', 'boolean'))
    if 'coordinates' in fm:
        c = fm['coordinates']
        if not (isinstance(c, list) and len(c) == 2 and all(isnum(x) for x in c) and 43 <= c[0] <= 64 and 24 <= c[1] <= 40): e.append(('coordinates', '[lng 43..64, lat 24..40]'))
    for k in ('verified_at',):
        if fm.get(k) is not None and not (isinstance(fm[k], str) and DATE.match(fm[k])): e.append((k, 'YYYY-MM-DD'))
    if 'sources' in fm:
        s = fm['sources']
        if not isinstance(s, list): e.append(('sources', 'list'))
        else:
            for i, it in enumerate(s):
                if not (isinstance(it, dict) and isinstance(it.get('title'), str) and it['title'] and isint(it.get('tier')) and 1 <= it['tier'] <= 5):
                    e.append(('sources', f'item {i}: needs title and tier 1..5'))
                elif 'accessed_at' in it and not DATE.match(str(it['accessed_at'])): e.append(('sources', f'item {i}: accessed_at YYYY-MM-DD'))
    if fm.get('status') == 'published':
        for k in PUBLISHED_REQUIRED:
            if k not in fm: e.append((k, 'required when status is "published"'))
        if fm.get('verified') is not True: e.append(('verified', 'published content must have verified: true'))
        if not fm.get('sources'): e.append(('sources', 'published content needs at least one source'))
    return e

def split(text):
    text = text.lstrip('\ufeff').replace('\r\n', '\n')
    m = re.match(r'^---\n(.*?)\n---\n?', text, re.S)
    return (yaml.safe_load(m.group(1)), text[m.end():]) if m else (None, text)

def run_fixtures():
    cases = json.load(open(ROOT / 'content-schema' / 'fixtures' / 'cases.json', encoding='utf-8'))['cases']; bad = 0
    for c in cases:
        errs = validate_frontmatter(c['frontmatter']); ok = not errs
        want = c['expect'] == 'ok'; pathok = want or any(p == c.get('path') for p, _ in errs)
        good = (ok == want) and pathok; bad += not good
        print(('  ok  ' if good else '  FAIL'), c['name'], '' if good else f'-> got {errs}')
    print(f'{len(cases) - bad}/{len(cases)} fixtures agree'); return 1 if bad else 0

def run_content(as_json=False):
    issues = []
    def add(f, p, m, level='error'): issues.append(dict(file=str(Path(f).relative_to(ROOT / 'content')), path=p, message=m, level=level))
    pilot = yaml.safe_load(open(H / '_pilot.yaml', encoding='utf-8'))['works']; seen = set()
    for w in pilot:
        s = w['slug']; d = H / s
        if s in seen: add(H / '_pilot.yaml', s, 'duplicate slug'); seen.add(s)
        for need in ('meta.yaml', 'media.yaml'):
            if not (d / need).exists(): add(d / need, '', 'missing')
        if (d / 'meta.yaml').exists():
            m = yaml.safe_load(open(d / 'meta.yaml', encoding='utf-8')) or {}
            if m.get('slug') != s: add(d / 'meta.yaml', 'slug', f'{m.get("slug")} != folder {s}')
            for k, ok in (('name_fa', isinstance(m.get('name_fa'), str)), ('name_en', isinstance(m.get('name_en'), str)), ('category', m.get('category') in CATS), ('status', m.get('status') in STAT), ('verified', isinstance(m.get('verified'), bool)), ('confidence', m.get('confidence') in CONF)):
                if not ok: add(d / 'meta.yaml', k, 'missing or invalid')
        if (d / 'media.yaml').exists():
            md = yaml.safe_load(open(d / 'media.yaml', encoding='utf-8')) or {}
            for im in md.get('images') or []:
                if not (d / 'images' / im.get('file_name', '')).exists(): add(d / 'media.yaml', im.get('file_name', '?'), 'image file missing on disk')
                if im.get('status') not in ('approved', 'needs-review', 'rejected'): add(d / 'media.yaml', im.get('file_name', '?'), 'bad status')
                if not (isint(im.get('width')) and isint(im.get('height'))): add(d / 'media.yaml', im.get('file_name', '?'), 'width/height required')
            for vd in md.get('videos') or []:
                vn = vd.get('file_name', '?')
                if not str(vn).lower().endswith(('.mp4', '.webm')): add(d / 'media.yaml', vn, 'video: .mp4 or .webm only')
                if vd.get('status') not in ('approved', 'needs-review', 'rejected'): add(d / 'media.yaml', vn, 'video: bad status')
                if vd.get('status') == 'approved':
                    for f in (vn, vd.get('poster_file', ''), vd.get('captions_fa'), vd.get('captions_en')):
                        if f and not (d / 'videos' / f).exists(): add(d / 'media.yaml', vn, f'video file missing on disk: {f}')
        for loc in ('fa', 'en'):
            f = next((p for p in (d / f'{loc}.mdx', d / f'{loc}.draft.md') if p.exists()), None)
            if not f: continue
            fm, _ = split(f.read_text(encoding='utf-8'))
            for p, msg in validate_frontmatter(fm): add(f, p, msg)
            if isinstance(fm, dict):
                if fm.get('slug') != s: add(f, 'slug', f'{fm.get("slug")} != folder {s}')
                if fm.get('locale') != loc: add(f, 'locale', f'{fm.get("locale")} != file locale {loc}')
    errs = [i for i in issues if i['level'] == 'error']
    if as_json: print(json.dumps(issues, ensure_ascii=False, indent=1))
    else:
        for i in issues: print(f"  ✘ {i['file']} [{i['path']}] {i['message']}")
        print(f'validate-content: {len(pilot)} works, {len(errs)} error(s)')
    return 1 if errs else 0

if __name__ == '__main__':
    a = sys.argv[1:]
    sys.exit(run_fixtures() if '--fixtures' in a else run_content('--json' in a))
