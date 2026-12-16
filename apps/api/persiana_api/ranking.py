"""Heritage ranking shared with the static site (port of `packages/search/src/index.ts`).

The browser falls back to a pre-built index on the static site; the API must rank the same query the
same way, or a typo that works offline would fail online. One algorithm, two runtimes:

  * every term must match somewhere (AND);
  * per term, the best match across five weighted fields wins (title 10, aliases 8, province 3,
    period 3, summary 1) with exact > prefix > word-prefix > mid-word (mid-word only from 3 chars);
  * typo tolerance (Dice coefficient of character trigrams, threshold 0.45) is used only when the
    exact pass found nothing;
  * ties break on slug, so the order is stable across SQLite/Postgres/JS.

`packages/search/tests/parity.test.ts` and `apps/api/tests/test_ranking_parity.py` both assert the
same fixture (`packages/search/fixtures/ranking-parity.json`); changing one side alone fails tests.
"""
from __future__ import annotations

import math
import re
from collections.abc import Iterable, Mapping
from typing import Any

from .textfa import normalize_fa

FIELDS = ("title", "aliases", "province", "period", "summary")
WEIGHT = {"title": 10, "aliases": 8, "province": 3, "period": 3, "summary": 1}
_WORDS = re.compile(r"[\s|]+")


def trigrams(s: str) -> set[str]:
    padded = f"  {s} "
    return {padded[i : i + 3] for i in range(len(padded) - 2)}


def dice(a: str, b: str) -> float:
    """Sørensen–Dice coefficient over character trigrams (0 for empty input)."""
    if not a or not b:
        return 0.0
    ta, tb = trigrams(a), trigrams(b)
    return (2 * len(ta & tb)) / (len(ta) + len(tb))


def field_score(field: str, term: str) -> int:
    if not field:
        return 0
    if field == term:
        return 5
    if field.startswith(term):
        return 4
    if any(word.startswith(term) for word in _WORDS.split(field)):
        return 3
    # Mid-word matches help real words but are noise for one/two-letter queries ("ا" must not match everything).
    if len(term) >= 3 and term in field:
        return 2
    return 0


def build_docs(raw_docs: Iterable[Mapping[str, Any]]) -> list[dict[str, Any]]:
    """Normalise the searchable fields once per document (build time on the web, index time here)."""
    docs: list[dict[str, Any]] = []
    for raw in raw_docs:
        aliases = raw.get("aliases") or []
        if isinstance(aliases, str):
            aliases = [aliases]
        docs.append(
            {
                "slug": str(raw["slug"]),
                "kind": raw.get("kind"),
                "title": str(raw.get("title") or ""),
                "category": raw.get("category"),
                "snippet": raw.get("snippet"),
                "n": {
                    "title": normalize_fa(str(raw.get("title") or "")),
                    "aliases": normalize_fa(" | ".join(str(a) for a in aliases)),
                    "province": normalize_fa(str(raw.get("province") or "")),
                    "period": normalize_fa(str(raw.get("period") or "")),
                    "summary": normalize_fa(str(raw.get("summary") or "")),
                },
            }
        )
    return docs


def _round_score(scaled: float) -> float:
    """Match JS `Math.round(x * 10 * 100) / 100` (round half up), not Python's banker's rounding.

    `scaled` is the fuzzy coefficient already multiplied by 1000; the result keeps two decimals.
    """
    return math.floor(scaled + 0.5) / 100


def search(
    docs: list[dict[str, Any]],
    query: str,
    *,
    limit: int = 10,
    category: str | None = None,
    fuzzy: bool = True,
    min_fuzzy: float = 0.45,
) -> list[dict[str, Any]]:
    """Rank prepared docs; returns hits with `slug` and numeric `score` (same shape as the TS Hit)."""
    q = normalize_fa(query)
    if not q:
        return []
    terms = [t for t in q.split(" ") if t]
    pool = [d for d in docs if category is None or d.get("category") == category]
    hits: list[dict[str, Any]] = []
    for doc in pool:
        total = 0
        matched_all = True
        for term in terms:
            best = max(field_score(doc["n"][field], term) * WEIGHT[field] for field in FIELDS)
            if best == 0:
                matched_all = False
                break
            total += best
        if matched_all:
            hits.append({**{k: doc[k] for k in ("slug", "kind", "title", "snippet", "category")}, "score": float(total)})
    if not hits and fuzzy and len(q) >= 3:
        for doc in pool:
            # Best individual alias, not the joined field: a long alias list must not lower the
            # typo score of the alias that actually matches (mirrors packages/search).
            aliases = doc["n"]["aliases"].split(" | ") if doc["n"]["aliases"] else []
            score = max([dice(q, doc["n"]["title"]), *(dice(q, alias) for alias in aliases)])
            if score >= min_fuzzy:
                hits.append({**{k: doc[k] for k in ("slug", "kind", "title", "snippet", "category")}, "score": _round_score(score * 1000)})
    hits.sort(key=lambda h: (-h["score"], h["slug"]))
    return hits[:limit]
