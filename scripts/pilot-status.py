#!/usr/bin/env python3
"""PERSIANA pilot status: one table for the 10 works (content, facts, media). Writes docs/phase-0/pilot-status.md"""
import json, re, sys
from pathlib import Path
import yaml

# The report table is Persian; on a Windows console with a legacy codepage
# (e.g. cp1256) print() would raise UnicodeEncodeError after writing the file.
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass

ROOT = Path(__file__).resolve().parents[1]
H = ROOT/'content'/'heritage'
schema = json.load(open(ROOT/'content-schema'/'frontmatter.schema.json', encoding='utf-8'))
REQ = schema['required']
works = yaml.safe_load(open(H/'_pilot.yaml', encoding='utf-8'))['works']

def frontmatter(p):
    t = p.read_text(encoding='utf-8')
    m = re.match(r'^---\n(.*?)\n---\n(.*)$', t, re.S)
    return (yaml.safe_load(m[1]) or {}, m[2]) if m else ({}, t)

rows = []
for w in works:
    s = w['slug']; d = H/s
    fm, body = frontmatter(d/'fa.draft.md')
    # candidate id/pilot fields live in _pilot.yaml; treat unesco_id as missing until verified
    missing = [k for k in REQ if k not in fm or fm.get(k) in (None, '', [])]
    sections = len(re.findall(r'^## ', body, re.M))
    facts = (d/'facts.md').read_text(encoding='utf-8') if (d/'facts.md').exists() else ''
    claims = [l for l in facts.splitlines() if re.match(r'^\| \d+ \|', l)]
    ver = [l for l in claims if '| unverified |' not in l]
    hi = [l for l in claims if l.split('|')[-2].strip().startswith('H')]
    media = yaml.safe_load(open(d/'media.yaml', encoding='utf-8')) or {}
    imgs = media.get('images') or []
    ok = [i for i in imgs if i.get('status') == 'approved']
    comps = len(w['components']) if w.get('components') else 0
    words = len(re.findall(r'\S+', body))
    rows.append((w['order'], w['name_fa'], s, 'سریالی' if w['serial'] else 'تک', words, sections, len(missing),
                 f"{len(ver)}/{len(claims)}", len(hi), f"{len(ok)}/{media.get('required_minimum',5)}",
                 fm.get('status'), fm.get('verified')))

hdr = '| # | اثر | slug | نوع | کلمه | بخش | فیلد الزامی غایب | facts تأییدشده | ادعای H | تصویر approved | status | verified |\n|---|---|---|---|---|---|---|---|---|---|---|---|\n'
out = '# وضعیت ۱۰ اثر پایلوت (تولید خودکار)\n\nاجرا: `python3 scripts/pilot-status.py`\n\nمعیار: ۱۴ بخش؛ همه فیلدهای الزامی اسکیما؛ facts تأییدشده؛ ≥۵ تصویر approved؛ status=published فقط با verified=true.\n\n' + hdr
for r in sorted(rows): out += '| ' + ' | '.join(str(x) for x in r) + ' |\n'
tot_missing = sum(r[6] for r in rows)
out += f"\nمجموع فیلدهای الزامی غایب در ۱۰ اثر: {tot_missing}. فیلدهای الزامی اسکیما: {', '.join(REQ)}\n"
(ROOT/'docs'/'phase-0'/'pilot-status.md').write_text(out, encoding='utf-8')
print(out)
