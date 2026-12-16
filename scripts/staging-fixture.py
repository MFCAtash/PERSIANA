"""Create a SYNTHETIC, clearly-labelled published work for a local staging verification.

The real content has 0 of 10 works published and verified, so the API legitimately returns empty
lists. To exercise the `NEXT_PUBLIC_USE_API=true` path (search, live map, work facts) against a real
slug, this writes ONE fake work — marked "(staging fixture)" in its name and summary, never a real
heritage claim — into a temporary content directory. `PERSIANA_CONTENT_DIR` then points the API at it.

    python scripts/staging-fixture.py                 # prints the temp directory to use
    python scripts/staging-fixture.py --out .staging  # write somewhere explicit (do not commit)

It deliberately writes OUTSIDE `content/`; it must never be part of the repository content or a
deployment. docs/phase-8/STAGING.fa.md walks through the full round-trip.
"""
from __future__ import annotations

import argparse
import tempfile
from pathlib import Path

import yaml

SLUG = "persepolis"  # matches the static page apps/web/out/fa/works/persepolis/


def _front(matter: dict, body: str) -> str:
    return "---\n" + yaml.safe_dump(matter, allow_unicode=True, sort_keys=False) + "---\n" + body + "\n"


def write(out: Path, slug: str = SLUG) -> Path:
    d = out / "heritage" / slug
    d.mkdir(parents=True, exist_ok=True)
    matter = {
        "slug": slug,
        "locale": "fa",
        "name_fa": "تخت جمشید (نمونهٔ staging)",
        "name_en": "Persepolis (staging fixture)",
        "category": "cultural",
        "status": "published",
        "verified": True,
        "confidence": "confirmed",
        "province": "استان آزمایشی",
        "province_en": "Staging Province",
        "period": "دورهٔ آزمایشی",
        "period_en": "Staging Period",
        "serial": False,
        "unesco_id": 9999,
        "unesco_year": 1979,
        "criteria": ["i", "iii"],
        "coordinates": [52.89, 29.93],
        "sources": [{"title": "Synthetic staging fixture (not real content)", "tier": 1}],
    }
    body = "STAGING FIXTURE BODY — synthetic, for the local API round-trip only; not a heritage claim."
    (d / "fa.mdx").write_text(_front(matter, body), encoding="utf-8")
    (d / "meta.yaml").write_text(yaml.safe_dump({"slug": slug, "card_summary_fa": "نمونهٔ موقت staging"}, allow_unicode=True), encoding="utf-8")
    (d / "media.yaml").write_text(yaml.safe_dump({"images": []}), encoding="utf-8")
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, help="target content directory (default: a fresh temp directory)")
    ap.add_argument("--slug", default=SLUG, help=f"work slug (default: {SLUG})")
    a = ap.parse_args()
    out = a.out or Path(tempfile.mkdtemp(prefix="persiana-staging-content-"))
    write(out, a.slug)
    print(out)


if __name__ == "__main__":
    main()