"""Reads content/heritage/<slug>/ into plain records. Same rules as apps/web/src/lib/content: bodies are `<locale>.mdx` then `<locale>.draft.md`,
frontmatter is YAML between `---` lines. Only PUBLISHED, VERIFIED works with a UNESCO id are exposed (data-model.md: published => verified);
everything else is listed in `Repository.skipped` with a reason, never silently dropped."""
from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import yaml

from .textfa import normalize_fa

LOCALES = ("fa", "en")
_FRONT = re.compile(r"\A---[ \t]*\r?\n(.*?)\r?\n---[ \t]*(?:\r?\n|\Z)(.*)\Z", re.DOTALL)


def split_frontmatter(text: str) -> tuple[dict[str, Any], str]:
    m = _FRONT.match(text)
    if not m:
        return {}, text
    data = yaml.safe_load(m.group(1)) or {}
    return (data if isinstance(data, dict) else {}), m.group(2)


def taxon_slug(name_fa: str, name_en: str | None) -> str:
    """ASCII slug for provinces/periods/styles: the English name when present, else a stable hash of the normalised Persian name."""
    if name_en:
        s = re.sub(r"[^a-z0-9]+", "-", name_en.lower()).strip("-")
        if s:
            return s
    return "p-" + hashlib.sha1(normalize_fa(name_fa).encode("utf-8")).hexdigest()[:8]


@dataclass(frozen=True)
class Taxon:
    slug: str
    fa: str
    en: str

    def as_dict(self) -> dict[str, Any]:
        return {"slug": self.slug, "name": {"fa": self.fa, "en": self.en}}


@dataclass(frozen=True)
class Site:
    slug: str
    unesco_id: int
    name: dict[str, str]
    summary: dict[str, str]
    category: str
    unesco_year: int | None
    serial: bool | None
    province: Taxon | None
    period: Taxon | None
    style: Taxon | None
    point: tuple[float, float] | None  # (lng, lat)
    verified: bool
    confidence: str
    criteria: list[str]
    area_ha: float | None
    buffer_ha: float | None
    body: dict[str, str]
    media: list[dict[str, Any]]
    sources: list[dict[str, Any]]
    other_names: list[str] = field(default_factory=list)
    components: list[str] = field(default_factory=list)
    verified_at: str | None = None


@dataclass(frozen=True)
class Skipped:
    slug: str
    reason: str


def _read_yaml(p: Path) -> dict[str, Any]:
    if not p.is_file():
        return {}
    d = yaml.safe_load(p.read_text(encoding="utf-8")) or {}
    return d if isinstance(d, dict) else {}


def _body(d: Path, locale: str) -> tuple[dict[str, Any], str] | None:
    for name in (f"{locale}.mdx", f"{locale}.draft.md"):
        p = d / name
        if p.is_file():
            return split_frontmatter(p.read_text(encoding="utf-8"))
    return None


def _taxon(fm: dict[str, Any], key: str) -> Taxon | None:
    fa = fm.get(key)
    if not isinstance(fa, str) or not fa.strip():
        return None
    en = fm.get(f"{key}_en") if isinstance(fm.get(f"{key}_en"), str) else None
    return Taxon(taxon_slug(fa, en), fa.strip(), (en or fa).strip())  # no English name yet -> the Persian text, never an invented translation


def _media(slug: str, doc: dict[str, Any]) -> list[dict[str, Any]]:
    """Only images the owner approved AND that carry an author and a licence (the contract requires both)."""
    out: list[dict[str, Any]] = []
    for im in doc.get("images") or []:
        if not isinstance(im, dict) or im.get("status") != "approved":
            continue
        author, lic = str(im.get("author") or "").strip(), str(im.get("license") or "").strip()
        if not author or not lic:
            continue
        m: dict[str, Any] = {
            "type": "image",
            "path": f"/images/{slug}/{im['file_name']}",
            "alt": {"fa": str(im.get("alt_fa") or ""), "en": str(im.get("alt_en") or "")},
            "author": author,
            "license": lic,
        }
        for src, dst in (("source_url", "source_url"), ("attribution_text", "attribution")):
            if im.get(src):
                m[dst] = str(im[src])
        for k in ("width", "height"):
            if isinstance(im.get(k), int):
                m[k] = im[k]
        m["_role"] = im.get("role")
        out.append(m)
    return out


def load_site(d: Path) -> Site | str:
    """A Site, or the reason the directory is not exposed."""
    slug = d.name
    meta, fa, en = _read_yaml(d / "meta.yaml"), _body(d, "fa"), _body(d, "en")
    if fa is None:
        return "no Persian body"
    fm = fa[0]
    if fm.get("status") != "published":
        return f"status is {fm.get('status')!r}, not published"
    if fm.get("verified") is not True:
        return "published but verified is not true"
    if not isinstance(fm.get("unesco_id"), int) or isinstance(fm.get("unesco_id"), bool):
        return "no unesco_id"
    coords = fm.get("coordinates")
    point = (float(coords[0]), float(coords[1])) if isinstance(coords, list) and len(coords) == 2 else None
    en_fm = en[0] if en else {}
    summary_fa = str(meta.get("card_summary_fa") or "")
    summary_en = str(meta.get("card_summary_en") or "")
    return Site(
        slug=slug,
        unesco_id=fm["unesco_id"],
        name={"fa": str(fm.get("name_fa") or meta.get("name_fa") or ""), "en": str(fm.get("name_en") or meta.get("name_en") or "")},
        summary={"fa": summary_fa, "en": summary_en},
        category=str(fm.get("category")),
        unesco_year=fm.get("unesco_year") if isinstance(fm.get("unesco_year"), int) else None,
        serial=fm.get("serial") if isinstance(fm.get("serial"), bool) else None,
        province=_taxon({**en_fm, **fm}, "province"),
        period=_taxon({**en_fm, **fm}, "period"),
        style=_taxon({**en_fm, **fm}, "style"),
        point=point,
        verified=True,
        confidence=str(fm.get("confidence") or "unverified"),
        criteria=[str(c) for c in fm.get("criteria") or []],
        area_ha=fm.get("area_ha") if isinstance(fm.get("area_ha"), (int, float)) else None,
        buffer_ha=fm.get("buffer_ha") if isinstance(fm.get("buffer_ha"), (int, float)) else None,
        body={"fa": fa[1].strip(), "en": en[1].strip() if en else ""},
        media=_media(slug, _read_yaml(d / "media.yaml")),
        sources=[s for s in fm.get("sources") or [] if isinstance(s, dict)],
        other_names=[str(x) for x in fm.get("other_names") or []],
        components=[str(x) for x in fm.get("components") or []],
        verified_at=str(fm["verified_at"]) if fm.get("verified_at") else None,
    )


def load_all(content_dir: Path) -> tuple[list[Site], list[Skipped]]:
    root = content_dir / "heritage"
    sites: list[Site] = []
    skipped: list[Skipped] = []
    if not root.is_dir():
        return sites, skipped
    for d in sorted(p for p in root.iterdir() if p.is_dir() and not p.name.startswith("_")):
        r = load_site(d)
        if isinstance(r, str):
            skipped.append(Skipped(d.name, r))
        else:
            sites.append(r)
    return sites, skipped
