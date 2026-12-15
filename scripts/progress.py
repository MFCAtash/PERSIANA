#!/usr/bin/env python3
"""Reproducible project progress (written vs verified).  python3 scripts/progress.py [--md] [--json] [--selftest]
Phases come from docs/progress-model.json (explicit judgement, edit it when reality changes).
The content line is computed from the repo: facts.md, media.yaml, the licence register, fa.mdx / en files, meta.yaml.
  --md   write docs/PROGRESS.md
Never changes content files; never marks anything verified.
"""
import csv, json, re, sys
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
HER = ROOT / 'content' / 'heritage'
MODEL = ROOT / 'docs' / 'progress-model.json'
REG = ROOT / 'docs' / 'phase-0' / 'image-license-register.csv'
MIN_IMAGES = 5

# content stages: (key, weight, kind) kind: w = counts as written, v = counts as verified
STAGES = [('C0 raw text received', 5), ('C1 facts skeleton', 5), ('C2 UNESCO identity matched', 5),
          ('C3 claims sourced', 35), ('C4a images collected', 8), ('C4b image licences verified', 12),
          ('C5 fa.mdx body', 15), ('C6 English text', 15)]


def claim_rows(slug):
    f = HER / slug / 'facts.md'
    out = []
    if f.exists():
        for line in f.read_text(encoding='utf8').splitlines():
            m = re.match(r'^\|\s*(\d+)\s*\|(.+)\|\s*$', line)
            if m:
                c = [x.strip() for x in m.group(2).split('|')]
                if len(c) >= 4:
                    out.append((c[2], c[3].lower()))
    return out


def licence_counts():
    per = {}
    if REG.exists():
        with REG.open(encoding='utf-8-sig', newline='') as fh:
            for r in csv.DictReader(fh):
                d = per.setdefault(r['work_slug'], [0, 0, 0])
                if r.get('status') == 'approved':
                    d[0] += 1
                d[2] += 1
                if (r.get('license_verified') or '').strip().lower() in ('yes', 'true', '1', 'بله'):
                    d[1] += 1
    return per


def slugs():
    p = HER / '_pilot.yaml'
    data = yaml.safe_load(p.read_text(encoding='utf8')) if p.exists() else {}
    works = data.get('works') or data.get('pilot') or []
    got = [w['slug'] if isinstance(w, dict) else w for w in works]
    return got or sorted(d.name for d in HER.iterdir() if d.is_dir() and not d.name.startswith('_'))


def unesco_verified():
    """slug -> True when the pilot file records the identity checked against the official UNESCO page."""
    p = HER / '_pilot.yaml'
    data = yaml.safe_load(p.read_text(encoding='utf8')) if p.exists() else {}
    works = data.get('works') or data.get('pilot') or []
    return {w['slug']: bool(w.get('unesco_id_verified')) for w in works if isinstance(w, dict) and 'slug' in w}


def content_line():
    per_work, lic, unesco = [], licence_counts(), unesco_verified()
    for s in slugs():
        d = HER / s
        rows = claim_rows(s)
        sourced = sum(1 for src, conf in rows if src and src.upper() != 'TODO' and conf != 'unverified')
        meta = yaml.safe_load((d / 'meta.yaml').read_text(encoding='utf8')) if (d / 'meta.yaml').exists() else {}
        appr, ver, _ = lic.get(s, [0, 0, 0])
        st = {
            STAGES[0][0]: 1.0 if (d / 'fa.draft.md').exists() or (d / 'fa.mdx').exists() else 0.0,
            STAGES[1][0]: 1.0 if rows else 0.0,
            STAGES[2][0]: 1.0 if unesco.get(s) else 0.0,  # _pilot.yaml unesco_id_verified: checked against whc.unesco.org/en/list/<id>
            STAGES[3][0]: (sourced / len(rows)) if rows else 0.0,
            STAGES[4][0]: min(1.0, appr / MIN_IMAGES),
            STAGES[5][0]: min(1.0, ver / max(appr, MIN_IMAGES)),
            STAGES[6][0]: 1.0 if (d / 'fa.mdx').exists() else 0.0,
            STAGES[7][0]: 1.0 if (d / 'en.mdx').exists() or (d / 'en.draft.md').exists() else 0.0,
        }
        published = bool(meta.get('verified')) and meta.get('status') == 'published'
        per_work.append((s, st, published))
    n = max(1, len(per_work))
    avg = {k: sum(w[1][k] for w in per_work) / n for k, _ in STAGES}
    written_keys = {STAGES[0][0], STAGES[1][0], STAGES[4][0], STAGES[6][0], STAGES[7][0]}
    verified_keys = {STAGES[2][0], STAGES[3][0], STAGES[5][0]}
    pub = sum(1 for w in per_work if w[2]) / n
    written = sum(wt * avg[k] for k, wt in STAGES if k in written_keys)
    verified = sum(wt * avg[k] for k, wt in STAGES if k in verified_keys) + sum(wt * avg[k] * pub for k, wt in STAGES if k in {STAGES[6][0], STAGES[7][0]})
    # claim sourcing counts as written too (text exists with a source) but only verified when confidence is set: same measure here
    return {'written': round(written, 1), 'verified': round(verified, 1), 'stages': avg, 'works': len(per_work)}


def compute():
    m = json.loads(MODEL.read_text(encoding='utf8'))
    c = content_line()
    rows = [dict(p, w=p['weight']) for p in m['phases']]
    rows.append({'id': 'C', 'name': 'Content line (10 works), computed', 'track': 'content', 'weight': m['content_weight'], 'w': m['content_weight'],
                 'written': c['written'], 'verified': c['verified'], 'basis': 'computed from facts.md, media.yaml, licence register, body files'})
    total = sum(r['weight'] for r in rows)
    if total != 100:
        raise SystemExit(f'weights must sum to 100, got {total}')
    agg = lambda key, sel: sum(r['weight'] * r[key] for r in rows if sel(r)) / max(1, sum(r['weight'] for r in rows if sel(r)))
    tracks = {t: {'written': round(agg('written', lambda r, t=t: r['track'] == t)), 'verified': round(agg('verified', lambda r, t=t: r['track'] == t))} for t in ('frontend', 'backend', 'devops', 'content')}
    overall = {'written': round(agg('written', lambda r: True)), 'verified': round(agg('verified', lambda r: True))}
    return rows, tracks, overall, c


def render(rows, tracks, overall, c):
    L = ['# Project progress (generated by `python3 scripts/progress.py --md`; do not edit)', '',
         'written = the deliverable exists in the repo. verified = it was run, measured or approved by the owner. Weights and phase estimates: `docs/progress-model.json`.', '',
         f"Overall: **{overall['written']}% written**, **{overall['verified']}% verified**.", '',
         '| Track | Written | Verified |', '|---|---|---|']
    L += [f"| {t} | {v['written']}% | {v['verified']}% |" for t, v in tracks.items()]
    L += ['', '| Phase | Weight | Written | Verified | Basis |', '|---|---|---|---|---|']
    L += [f"| {r['id']} {r['name']} | {r['weight']} | {round(r['written'])}% | {round(r['verified'])}% | {r['basis']} |" for r in rows]
    L += ['', f"## Content stages (average over {c['works']} works)", '', '| Stage | Done |', '|---|---|']
    L += [f"| {k} | {round(v * 100)}% |" for k, v in c['stages'].items()]
    L += ['', 'C2 counts works whose `unesco_id_verified` is true in `content/heritage/_pilot.yaml` (identity checked against the official UNESCO page); C3 counts claims with a real source and confidence other than `unverified`; nothing here marks a fact verified.']
    return '\n'.join(L) + '\n'


def selftest():
    rows, tracks, overall, _ = compute()
    assert sum(r['weight'] for r in rows) == 100
    assert 0 <= overall['verified'] <= overall['written'] <= 100, overall
    for r in rows:
        assert 0 <= r['verified'] <= r['written'] <= 100.0001, r['id']
    print('progress selftest ok', overall)


if __name__ == '__main__':
    if '--selftest' in sys.argv:
        selftest(); sys.exit(0)
    rows, tracks, overall, c = compute()
    if '--json' in sys.argv:
        print(json.dumps({'overall': overall, 'tracks': tracks}, indent=1))
    text = render(rows, tracks, overall, c)
    if '--md' in sys.argv:
        (ROOT / 'docs' / 'PROGRESS.md').write_text(text, encoding='utf8')
        print('written docs/PROGRESS.md')
    print(text)
