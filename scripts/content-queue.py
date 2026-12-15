#!/usr/bin/env python3
"""Content readiness queue (roadmap 10.6 workflow, phase 5.14).  python3 scripts/content-queue.py [--mvp] [--md]
Reads facts.md / meta.yaml / media.yaml / body files of every pilot work and shows what still blocks each one.
It never changes any file and never marks anything verified: that stays the owner's decision.
  --md    also write docs/phase-5/CONTENT-QUEUE.md
  --mvp   exit 1 unless >= 3 works are READY (the phase-5 exit criterion)
READY = every claim has a real source and a confidence other than 'unverified', fa.mdx exists, meta status=published and
verified=true, and every approved image has a verified licence.
"""
import re, sys
from pathlib import Path
import yaml

ROOT = Path(__file__).resolve().parent.parent
HER = ROOT / 'content' / 'heritage'
ORDER_HINT = ['persepolis', 'persian-garden']  # owner's order (5.14); the third work is a decision, see the suggestion below


def claims(slug):
    f = HER / slug / 'facts.md'
    rows = []
    if f.exists():
        for line in f.read_text(encoding='utf8').splitlines():
            m = re.match(r'^\|\s*(\d+)\s*\|(.+)\|\s*$', line)
            if not m:
                continue
            cells = [c.strip() for c in m.group(2).split('|')]
            if len(cells) >= 4:
                rows.append({'id': int(m.group(1)), 'claim': cells[0], 'source': cells[2], 'conf': cells[3].lower(), 'high': cells[4].startswith('H') if len(cells) > 4 else False})
    return rows


def status(slug):
    meta = yaml.safe_load((HER / slug / 'meta.yaml').read_text(encoding='utf8')) or {}
    media = yaml.safe_load((HER / slug / 'media.yaml').read_text(encoding='utf8')) or {}
    cl = claims(slug)
    unresolved = [c for c in cl if c['source'].upper() in ('TODO', '') or c['conf'] == 'unverified']
    imgs = [i for i in media.get('images', []) if i.get('status') == 'approved']
    unlic = [i for i in imgs if not i.get('license_verified')]
    d = HER / slug
    blockers = []
    if unresolved:
        blockers.append(f'{len(unresolved)}/{len(cl)} claims unresolved ({sum(1 for c in unresolved if c["high"])} high-priority)')
    if not (d / 'fa.mdx').exists():
        blockers.append('no fa.mdx (promote after claims are resolved: scripts/content-promote.py)')
    if meta.get('status') != 'published' or not meta.get('verified'):
        blockers.append(f'meta: status={meta.get("status")}, verified={meta.get("verified")}')
    if unlic:
        blockers.append(f'{len(unlic)}/{len(imgs)} approved images without verified licence')
    en = (d / 'en.mdx').exists() or (d / 'en.draft.md').exists()
    return {'slug': slug, 'order': meta.get('intake_order', 99), 'claims': len(cl), 'unresolved': len(unresolved), 'images': len(imgs), 'unlicensed': len(unlic),
            'fa_mdx': (d / 'fa.mdx').exists(), 'en': en, 'ready': not blockers, 'blockers': blockers}


def main():
    slugs = sorted(p.name for p in HER.iterdir() if p.is_dir() and (p / 'meta.yaml').exists())
    rows = [status(s) for s in slugs]
    rows.sort(key=lambda r: (ORDER_HINT.index(r['slug']) if r['slug'] in ORDER_HINT else 50, r['unresolved'], r['slug']))
    ready = [r for r in rows if r['ready']]
    out = ['# Content queue (generated; do not edit)', '',
           f'READY works: **{len(ready)}** of {len(rows)} (phase-5 exit criterion: >= 3)', '',
           'Per-claim verification order (every unresolved facts.md claim, H-priority first): `docs/phase-5/CLAIMS-QUEUE.md` — regenerate with `npm run content:claims`.', '',
           '| # | Work | Claims open | Images unlicensed | fa.mdx | en | Ready |', '|---|---|---|---|---|---|---|']
    for i, r in enumerate(rows, 1):
        out.append(f"| {i} | {r['slug']} | {r['unresolved']}/{r['claims']} | {r['unlicensed']}/{r['images']} | {'yes' if r['fa_mdx'] else 'no'} | {'yes' if r['en'] else 'no'} | {'YES' if r['ready'] else 'no'} |")
    rest = [r for r in rows if r['slug'] not in ORDER_HINT]
    if rest:
        best = min(rest, key=lambda r: (r['claims'], -r['images']))
        out += ['', f"Suggestion for the **third** work (your decision): `{best['slug']}` has the fewest claims to verify ({best['claims']}) among the rest, with {best['images']} approved images."]
    out += ['', '## Blockers per work', '']
    for r in rows:
        out.append(f"### {r['slug']}")
        out += [f'- {b}' for b in r['blockers']] or ['- none']
        out.append('')
    text = '\n'.join(out)
    print(text)
    if '--md' in sys.argv:
        (ROOT / 'docs' / 'phase-5' / 'CONTENT-QUEUE.md').write_text(text + '\n', encoding='utf8')
    if '--mvp' in sys.argv and len(ready) < 3:
        print(f'\nMVP gate: {len(ready)} of 3 required works are ready', file=sys.stderr)
        sys.exit(1)


if __name__ == '__main__':
    main()
