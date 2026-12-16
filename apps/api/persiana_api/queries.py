"""All read queries of the API, framework-free, returning exactly the shapes of api/openapi.yaml (checked by tests/test_contract.py).
`Index` is the in-memory, file-derived index. The same functions are what the database-backed repository must reproduce (ADR-0001, docs/data-model.md)."""
from __future__ import annotations

import math
from typing import Any, Literal

from . import __version__
from .content import Site, Taxon
from .geo import haversine_km
from .pagination import CursorError, paginate
from .ranking import build_docs
from .ranking import search as rank_search
from .textfa import normalize_fa

Locale = Literal["fa", "en"]
CATEGORIES = ("cultural", "natural", "intangible", "tentative")


class QueryError(ValueError):
    """Invalid parameters (HTTP 422)."""


class NotFound(LookupError):
    """Unknown slug (HTTP 404)."""


def _clean(d: dict[str, Any]) -> dict[str, Any]:
    return {k: v for k, v in d.items() if v is not None}


def _trigrams(s: str) -> set[str]:
    s = f"  {s} "
    return {s[i : i + 3] for i in range(len(s) - 2)}


def similarity(a: str, b: str) -> float:
    """Jaccard similarity of character trigrams (what pg_trgm's % operator approximates)."""
    ta, tb = _trigrams(a), _trigrams(b)
    return len(ta & tb) / len(ta | tb) if ta and tb else 0.0


def _page(items: list[Any], page: int, page_size: int, cursor: str | None = None) -> tuple[list[Any], dict[str, Any]]:
    try:
        return paginate(items, page=page, page_size=page_size, cursor=cursor)
    except CursorError:
        raise QueryError("invalid cursor") from None
    except ValueError as exc:
        raise QueryError(str(exc)) from None


class Index:
    def __init__(self, sites: list[Site]):
        self.sites = sorted(sites, key=lambda s: s.slug)
        self._by_slug = {s.slug: s for s in self.sites}
        # one prepared search document per locale; the ranking itself lives in ranking.py, shared with
        # the static site's @persiana/search (same fields, weights, fuzzy rule and tie-break).
        self._search_docs = {locale: build_docs(self._raw_docs(locale)) for locale in ("fa", "en")}

    # ---- shapes -----------------------------------------------------------------
    @staticmethod
    def _cover(site: Site) -> dict[str, Any] | None:
        pick = next((m for m in site.media if m.get("_role") == "hero"), site.media[0] if site.media else None)
        return {k: v for k, v in pick.items() if not k.startswith("_")} if pick else None

    def summary(self, s: Site) -> dict[str, Any]:
        return _clean({
            "slug": s.slug, "unesco_id": s.unesco_id, "name": dict(s.name),
            "summary": dict(s.summary) if any(s.summary.values()) else None,
            "category": s.category, "unesco_year": s.unesco_year, "serial": s.serial,
            "province": s.province.as_dict() if s.province else None,
            "period": s.period.as_dict() if s.period else None,
            "style": s.style.as_dict() if s.style else None,
            "cover": self._cover(s),
            "point": {"lng": s.point[0], "lat": s.point[1]} if s.point else None,
            "verified": s.verified, "confidence": s.confidence,
        })

    def detail(self, s: Site) -> dict[str, Any]:
        rel = [x for x in self.sites if x.slug != s.slug and (x.province == s.province and s.province or x.category == s.category)]
        rel.sort(key=lambda x: (x.province != s.province, x.slug))
        d = self.summary(s)
        d.update({
            "criteria": list(s.criteria), "area_ha": s.area_ha, "buffer_ha": s.buffer_ha,
            "body": dict(s.body),
            "media": [{k: v for k, v in m.items() if not k.startswith("_")} for m in s.media],
            "sources": [dict(x) for x in s.sources],
            "fact_notes": [],  # facts.md is not structured yet (data-model: fact_notes); never invented here
            "related": [self.summary(x) for x in rel[:3]],
            "verified_at": s.verified_at,
        })
        return d

    # ---- search ------------------------------------------------------------------
    def _raw_docs(self, locale: Locale) -> list[dict[str, Any]]:
        """The five ranked fields, exactly as the static build feeds @persiana/search."""
        docs = []
        for s in self.sites:
            province = getattr(s.province, locale) if s.province else ""
            period = getattr(s.period, locale) if s.period else ""
            docs.append({
                "slug": s.slug,
                "kind": "heritage",
                "title": s.name.get(locale) or s.name["fa"],
                # the other locale's name is searchable too, so a Latin query works on /fa and vice versa
                "aliases": [s.name["en"] if locale == "fa" else s.name["fa"], *s.other_names],
                "province": province,
                "period": period,
                "summary": s.summary.get(locale) or s.summary.get("fa") or "",
                "category": s.category,
            })
        return docs

    def has_exact(self, q: str, locale: Locale = "fa") -> bool:
        """True when the exact (non-fuzzy) pass finds at least one document."""
        return bool(rank_search(self._search_docs[locale], q, limit=1, fuzzy=False))

    def _ranked(self, q: str, locale: Locale = "fa") -> list[tuple[float, Site]]:
        if not normalize_fa(q):
            raise QueryError("q must not be empty")
        hits = rank_search(self._search_docs[locale], q, limit=max(1, len(self.sites)))
        return [(h["score"], self._by_slug[h["slug"]]) for h in hits]

    def search(self, q: str, locale: Locale = "fa", limit: int = 10) -> list[dict[str, Any]]:
        if not 1 <= len(q) <= 100 or not 1 <= limit <= 50:
            raise QueryError("q length 1..100 and limit 1..50")
        out = []
        for score, s in self._ranked(q, locale)[:limit]:
            snippet = (s.summary.get(locale) or s.summary.get("fa") or "")[:160]
            out.append(_clean({"slug": s.slug, "kind": "heritage", "title": s.name[locale] or s.name["fa"], "snippet": snippet or None, "score": score}))
        return out

    # ---- lists -------------------------------------------------------------------
    def list_heritage(self, *, locale: Locale = "fa", category: str | None = None, province: str | None = None, period: str | None = None,
                      style: str | None = None, q: str | None = None, sort: str = "name", page: int = 1, page_size: int = 12,
                      cursor: str | None = None) -> dict[str, Any]:
        if category is not None and category not in CATEGORIES:
            raise QueryError(f"category must be one of {', '.join(CATEGORIES)}")
        if sort not in ("name", "year", "relevance"):
            raise QueryError("sort must be name, year or relevance")
        if q is not None and len(q) > 100:
            raise QueryError("q too long")
        items = self.sites
        for key, val in (("province", province), ("period", period), ("style", style)):
            if val:
                items = [s for s in items if (t := getattr(s, key)) is not None and t.slug == val]
        if category:
            items = [s for s in items if s.category == category]
        scores: dict[str, float] = {}
        if q and normalize_fa(q):  # empty/whitespace/NUL-only is "no query", not an error in the list filter
            ranked = self._ranked(q, locale)
            scores = {s.slug: sc for sc, s in ranked}
            items = [s for s in items if s.slug in scores]
        if sort == "relevance" and scores:
            items = sorted(items, key=lambda s: (-scores[s.slug], s.slug))
        elif sort == "year":
            items = sorted(items, key=lambda s: (s.unesco_year is None, s.unesco_year or 0, s.slug))
        else:
            items = sorted(items, key=lambda s: (normalize_fa(s.name[locale] or s.name["fa"]), s.slug))
        chunk, pagination = _page(items, page, page_size, cursor)
        return {"items": [self.summary(s) for s in chunk], "pagination": pagination}

    def get_heritage(self, slug: str) -> dict[str, Any]:
        s = self._by_slug.get(slug)
        if s is None:
            raise NotFound(slug)
        return self.detail(s)

    def components(self, slug: str) -> list[dict[str, Any]]:
        s = self._by_slug.get(slug)
        if s is None:
            raise NotFound(slug)
        if not s.serial:
            return []
        # components are plain names in frontmatter for now: slug/order are derived, English falls back to the Persian text
        return [{"slug": f"{s.slug}-{i}", "name": {"fa": c, "en": c}, "order": i, "verified": s.verified, "confidence": s.confidence}
                for i, c in enumerate(s.components, start=1)]

    def _taxa(self, key: str) -> list[dict[str, Any]]:
        seen: dict[str, Taxon] = {}
        for s in self.sites:
            t = getattr(s, key)
            if t is not None:
                seen.setdefault(t.slug, t)
        return [t.as_dict() for t in sorted(seen.values(), key=lambda t: (normalize_fa(t.fa), t.slug))]

    def provinces(self) -> list[dict[str, Any]]:
        return self._taxa("province")

    def periods(self) -> list[dict[str, Any]]:
        return self._taxa("period")

    def styles(self) -> list[dict[str, Any]]:
        return self._taxa("style")

    def elements(self) -> list[dict[str, Any]]:
        return []  # architectural elements have no content yet (content/architecture holds only the template)

    # ---- map ---------------------------------------------------------------------
    def map_sites(self, locale: Locale = "fa") -> dict[str, Any]:
        feats = [{"type": "Feature", "geometry": {"type": "Point", "coordinates": [s.point[0], s.point[1]]},
                  "properties": {"slug": s.slug, "name": s.name[locale] or s.name["fa"], "category": s.category}}
                 for s in self.sites if s.point]
        return {"type": "FeatureCollection", "features": feats}

    def nearby(self, lng: float, lat: float, radius_km: float = 100, limit: int = 5, locale: Locale = "fa") -> list[dict[str, Any]]:
        if not (-180 <= lng <= 180 and -90 <= lat <= 90 and 1 <= radius_km <= 1000 and 1 <= limit <= 20):
            raise QueryError("lng/lat/radius_km/limit out of range")
        found = sorted(((haversine_km(lng, lat, s.point[0], s.point[1]), s) for s in self.sites if s.point), key=lambda t: (t[0], t[1].slug))
        return [{**self.summary(s), "distance_km": round(d, 1)} for d, s in found if d <= radius_km][:limit]

    def health(self) -> dict[str, str]:
        return {"status": "ok", "version": __version__}


# ---- monitoring reports (POST /api/v1/vitals) ---------------------------------------------------
# The browser sends one JSON report per page view (Web Vitals) or per client error. This base
# only validates and logs them (see docs/MONITORING.fa.md); persistence is a later phase. The
# caps mirror apps/web/src/lib/monitoring/vitals.ts — keep the two sides in step.

VITAL_METRICS = ("ttfb", "fcp", "lcp", "cls", "inp")
_METRIC_LIMITS = {"ttfb": 60_000, "fcp": 60_000, "lcp": 60_000, "cls": 10, "inp": 60_000}
_RATING_VALUES = ("good", "needs-improvement", "poor")
REPORT_MAX_BODY_BYTES = 16_384


def validate_report(payload: object) -> dict[str, Any]:
    """Returns the normalized report, or raises QueryError (HTTP 422). Unknown fields are rejected."""
    if not isinstance(payload, dict):
        raise QueryError("report must be a JSON object")
    kind = payload.get("type")
    if kind not in ("vitals", "error"):
        raise QueryError("type must be 'vitals' or 'error'")
    path = payload.get("path")
    if not isinstance(path, str) or not path.startswith("/") or len(path) > 200 or "?" in path or "#" in path:
        raise QueryError("path must be a query-free path of at most 200 characters")
    if kind == "vitals":
        if set(payload) - {"type", "path", "metrics", "ratings"}:
            raise QueryError("unknown field in vitals report")
        metrics = payload.get("metrics")
        if not isinstance(metrics, dict) or not metrics:
            raise QueryError("metrics must be a non-empty object")
        clean: dict[str, Any] = {}
        for name, value in metrics.items():
            if name not in VITAL_METRICS:
                raise QueryError(f"unknown metric: {name}")
            if isinstance(value, bool) or not isinstance(value, (int, float)) or not math.isfinite(value):
                raise QueryError(f"metric {name} must be a finite number")
            if value < 0 or value > _METRIC_LIMITS[name]:
                raise QueryError(f"metric {name} out of range")
            clean[name] = value
        if "ratings" in payload:  # optional; the spec types it, so validate it (it is not stored)
            ratings = payload.get("ratings")
            if not isinstance(ratings, dict) or any(v not in _RATING_VALUES for v in ratings.values()):
                raise QueryError("ratings must map metric names to good, needs-improvement or poor")
        return {"type": "vitals", "path": path, "metrics": clean}
    if set(payload) - {"type", "path", "message", "stack", "digest"}:
        raise QueryError("unknown field in error report")
    message = payload.get("message")
    if not isinstance(message, str) or not message.strip() or len(message) > 1000:
        raise QueryError("message must be a non-empty string of at most 1000 characters")
    report: dict[str, Any] = {"type": "error", "path": path, "message": message.strip()}
    for field, cap in (("stack", 4000), ("digest", 64)):
        value = payload.get(field)
        if value is None:
            continue
        if not isinstance(value, str) or len(value) > cap:
            raise QueryError(f"{field} must be a string of at most {cap} characters")
        report[field] = value
    return report
