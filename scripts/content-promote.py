#!/usr/bin/env python3
"""Promote a received draft to the written body:  python3 scripts/content-promote.py <slug> [--dry-run] [--force]
Gate: every claim in facts.md has a real source (not TODO) and a confidence other than 'unverified'.
Effect: copies fa.draft.md -> fa.mdx (the loader prefers fa.mdx). It does NOT set status/verified: after you have read the text
yourself, set `status: published` and `verified: true` in meta.yaml and in the frontmatter by hand. Nothing here verifies content.
"""
import shutil, sys
from pathlib import Path

# Refusal messages quote Persian claim text; a legacy Windows console codepage
# (cp1256) would crash the print instead of refusing cleanly (same fix as
# pilot-status.py / phase0-check.py).
try:
    sys.stdout.reconfigure(encoding='utf-8')
except Exception:
    pass
sys.path.insert(0, str(Path(__file__).resolve().parent))
import importlib.util
spec = importlib.util.spec_from_file_location('cq', Path(__file__).resolve().parent / 'content-queue.py')
cq = importlib.util.module_from_spec(spec); spec.loader.exec_module(cq)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    if len(args) != 1:
        sys.exit(__doc__)
    slug = args[0]
    d = cq.HER / slug
    if not d.is_dir():
        sys.exit(f'unknown work: {slug}')
    open_claims = [c for c in cq.claims(slug) if c['source'].upper() in ('TODO', '') or c['conf'] == 'unverified']
    if open_claims and '--force' not in sys.argv:
        print(f'REFUSED: {len(open_claims)} claim(s) still unresolved in {slug}/facts.md:')
        for c in open_claims[:15]:
            print(f"  #{c['id']}{' [H]' if c['high'] else ''} {c['claim'][:80]}")
        sys.exit(1)
    src, dst = d / 'fa.draft.md', d / 'fa.mdx'
    if not src.exists():
        sys.exit(f'{src} not found')
    if dst.exists() and '--force' not in sys.argv:
        sys.exit(f'{dst.name} already exists (use --force to overwrite)')
    if '--dry-run' in sys.argv:
        print(f'would copy {src.name} -> {dst.name}')
        return
    shutil.copyfile(src, dst)
    print(f'created {dst.relative_to(cq.ROOT)}. Next: read it, then set status/verified by hand (meta.yaml + frontmatter).')


if __name__ == '__main__':
    main()
