"""Shared test helpers: a SYNTHETIC content tree (fake sites, clearly labelled, no real heritage claims) and a contract validator for api/openapi.yaml."""
from __future__ import annotations

import json
import re
import tempfile
from pathlib import Path
from typing import Any

import yaml

ROOT = Path(__file__).resolve().parents[3]
SPEC = yaml.safe_load((ROOT / "api" / "openapi.yaml").read_text(encoding="utf-8"))


def _front(fm: dict[str, Any], body: str) -> str:
    return "---\n" + yaml.safe_dump(fm, allow_unicode=True, sort_keys=False) + "---\n" + body + "\n"


def write_site(root: Path, slug: str, *, status: str = "published", verified: bool = True, unesco_id: int | None = 9001, name_fa: str, name_en: str,
               coords: tuple[float, float] | None = (52.0, 30.0), province: str = "\u0627\u0633\u062a\u0627\u0646 \u0622\u0644\u0641\u0627", province_en: str | None = "Alpha Province",
               period: str | None = "\u062f\u0648\u0631\u0647 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc", category: str = "cultural", year: int | None = 1990, serial: bool = False,
               other_names: list[str] | None = None, summary_fa: str = "", body_fa: str = "", images: list[dict[str, Any]] | None = None, components: list[str] | None = None) -> None:
    d = root / "heritage" / slug
    d.mkdir(parents=True)
    fm: dict[str, Any] = {"slug": slug, "locale": "fa", "name_fa": name_fa, "name_en": name_en, "category": category, "status": status, "verified": verified,
                          "confidence": "confirmed" if verified else "unverified", "province": province, "serial": serial, "unesco_year": year, "criteria": ["i", "iv"],
                          "sources": [{"title": "Synthetic test source", "tier": 1}]}
    if unesco_id is not None:
        fm["unesco_id"] = unesco_id
    if province_en:
        fm["province_en"] = province_en
    if period:
        fm["period"] = period
    if coords:
        fm["coordinates"] = list(coords)
    if other_names:
        fm["other_names"] = other_names
    if components:
        fm["components"] = components
    (d / "fa.mdx").write_text(_front(fm, body_fa or "SYNTHETIC TEST BODY " + name_en), encoding="utf-8")
    (d / "meta.yaml").write_text(yaml.safe_dump({"slug": slug, "card_summary_fa": summary_fa}, allow_unicode=True), encoding="utf-8")
    (d / "media.yaml").write_text(yaml.safe_dump({"images": images or []}, allow_unicode=True), encoding="utf-8")


def synthetic_content() -> tempfile.TemporaryDirectory:
    td = tempfile.TemporaryDirectory()
    r = Path(td.name)
    img = lambda f, role, ok=True: {"file_name": f, "role": role, "status": "approved", "author": "Test Author" if ok else "", "license": "CC0" if ok else "", "width": 800, "height": 600, "alt_fa": "\u0645\u062a\u0646 \u062c\u0627\u06cc\u06af\u0632\u06cc\u0646", "alt_en": "alt"}
    # Alpha: Persian name with Arabic letterforms in the query tests, two images (one has no licence -> must not be exposed)
    write_site(r, "test-site-alpha", unesco_id=9001, name_fa="\u0622\u0644\u0641\u0627 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc", name_en="Test Site Alpha", coords=(52.0, 30.0), year=1979,
               other_names=["\u0622\u0644\u0641\u0627\u06cc \u0642\u062f\u06cc\u0645"], summary_fa="\u062e\u0644\u0627\u0635\u0647\u0654 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc \u0627\u0644\u0641\u0627", images=[img("a-hero.jpg", "hero"), img("a-nolicence.jpg", "detail", ok=False)])
    write_site(r, "test-site-beta", unesco_id=9002, name_fa="\u0628\u062a\u0627 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc", name_en="Test Site Beta", coords=(52.5, 30.4), year=2004, serial=True,
               components=["\u0628\u062e\u0634 \u06cc\u06a9", "\u0628\u062e\u0634 \u062f\u0648"], category="natural")
    write_site(r, "test-site-gamma", unesco_id=9003, name_fa="\u06af\u0627\u0645\u0627 \u0622\u0632\u0645\u0627\u06cc\u0634\u06cc", name_en="Test Site Gamma", coords=(48.0, 36.0), year=1995,
               province="\u0627\u0633\u062a\u0627\u0646 \u0628\u062a\u0627", province_en="Beta Province", period=None)
    write_site(r, "test-site-draft", status="draft", verified=False, unesco_id=None, name_fa="\u067e\u06cc\u0634\u200c\u0646\u0648\u06cc\u0633", name_en="Draft Site")
    write_site(r, "test-site-unverified", verified=False, unesco_id=9005, name_fa="\u062a\u0623\u06cc\u06cc\u062f\u0646\u0634\u062f\u0647", name_en="Unverified Site")
    return td


# ---- contract validation (same JSON-Schema subset as scripts/check-api-contract.py) ----
def _resolve(ref: str) -> Any:
    node: Any = SPEC
    for part in ref.lstrip("#/").split("/"):
        node = node[part]
    return node


_TYPES = {"string": str, "integer": int, "number": (int, float), "boolean": bool, "array": list, "object": dict, "null": type(None)}


def _type_ok(v: Any, t: Any) -> bool:
    for x in (t if isinstance(t, list) else [t]):
        if x in ("integer", "number") and isinstance(v, bool):
            continue
        if isinstance(v, _TYPES[x]):
            return True
    return False


def validate(v: Any, s: dict[str, Any], path: str = "$") -> list[str]:
    if "$ref" in s:
        return validate(v, _resolve(s["$ref"]), path)
    e: list[str] = []
    for sub in s.get("allOf", []):
        e += validate(v, sub, path)
    if "type" in s and not _type_ok(v, s["type"]):
        return e + [f"{path}: expected {s['type']}, got {type(v).__name__}"]
    if "enum" in s and v not in s["enum"]:
        e.append(f"{path}: {v!r} not in {s['enum']}")
    if isinstance(v, (int, float)) and not isinstance(v, bool):
        if "minimum" in s and v < s["minimum"]:
            e.append(f"{path}: below minimum")
        if "maximum" in s and v > s["maximum"]:
            e.append(f"{path}: above maximum")
    if isinstance(v, str):
        if "pattern" in s and not re.search(s["pattern"], v):
            e.append(f"{path}: pattern mismatch")
        if "minLength" in s and len(v) < s["minLength"]:
            e.append(f"{path}: too short")
        if "maxLength" in s and len(v) > s["maxLength"]:
            e.append(f"{path}: too long")
    if isinstance(v, list):
        if "minItems" in s and len(v) < s["minItems"]:
            e.append(f"{path}: too few items")
        if "maxItems" in s and len(v) > s["maxItems"]:
            e.append(f"{path}: too many items")
        if "items" in s:
            for i, it in enumerate(v):
                e += validate(it, s["items"], f"{path}[{i}]")
    if isinstance(v, dict):
        for r in s.get("required", []):
            if r not in v:
                e.append(f'{path}: missing required "{r}"')
        for k, sub in s.get("properties", {}).items():
            if k in v:
                e += validate(v[k], sub, f"{path}.{k}")
    return e


def check(v: Any, schema: str) -> list[str]:
    return validate(json.loads(json.dumps(v)), SPEC["components"]["schemas"][schema])
