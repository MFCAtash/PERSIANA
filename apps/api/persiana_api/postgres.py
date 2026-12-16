"""PostgreSQL + PostGIS implementation of the `Repository` interface (ADR-0001).

The database is a **derived index** of `content/` (`seed.py`). This repository reads the published
rows back and answers the same shapes as `queries.Index`:

  * the *shaping and Persian ranking* are the shared pure code in `queries` — the repository
    materialises the rows into the same `Site` objects and delegates, so there is exactly one
    definition of a response (no second, drifting copy of the rules). `tests/test_postgres_map.py`
    proves the round-trip row -> `Site` is identical to the files, without a database;
  * the *work the database is good at* is real SQL: `map/nearby` use PostGIS `ST_DWithin` (GiST) and
    `ST_Distance` on `geography(Point,4326)`; search narrows candidates with the `search_vector` GIN
    index, `pg_trgm` `similarity()` and the per-token LIKE test. The candidate net is deliberately
    **permissive (a superset)**: the canonical ranking still runs in `queries.Index`, so narrowing
    can only make the database return fewer rows to Python — never change the answer.

The materialised index is cached in-process for `ttl_seconds` (default 60 s, matching the HTTP
`Cache-Control`) so a re-seed is picked up without a restart. Nothing here is exercised without a
database: `python -m persiana_api.seed --database-url ...` seeds it and
`tests/test_db_integration.py` runs the reads against a real server.
"""
from __future__ import annotations

import logging
import threading
import time
from datetime import date
from typing import Any

from .content import Site, Taxon
from .queries import Index, QueryError
from .textfa import normalize_fa

log = logging.getLogger("persiana.repository.postgres")

_SITE_COLUMNS = """
    s.id, s.slug, s.unesco_id, s.name, s.other_names, s.category, s.unesco_year, s.serial,
    s.criteria, s.summary, s.body, s.area_ha, s.buffer_ha, s.verified, s.confidence, s.verified_at,
    ST_X(s.point::geometry) AS lng, ST_Y(s.point::geometry) AS lat,
    p.slug AS province_slug, p.name AS province_name,
    pe.slug AS period_slug, pe.name AS period_name,
    st.slug AS style_slug, st.name AS style_name
"""
_SITES_SQL = f"""
    SELECT {_SITE_COLUMNS}
    FROM heritage_sites s
    LEFT JOIN provinces           p  ON p.id  = s.province_id
    LEFT JOIN historical_periods  pe ON pe.id = s.period_id
    LEFT JOIN architecture_styles st ON st.id = s.style_id
    WHERE s.status = 'published' AND s.verified
    ORDER BY s.slug
"""
_MEDIA_SQL = "SELECT site_id, type, path, alt, author, license, source_url, attribution, width, height, role FROM media WHERE site_id = ANY(%s::uuid[]) ORDER BY site_id, ord, id"
_SOURCES_SQL = "SELECT ss.site_id, ss.accessed_at, src.title, src.author, src.year, src.url, src.tier FROM site_sources ss JOIN sources src ON src.id = ss.source_id WHERE ss.site_id = ANY(%s::uuid[]) ORDER BY ss.site_id, ss.ord, src.id"
_COMPONENTS_SQL = "SELECT site_id, name FROM heritage_components WHERE site_id = ANY(%s::uuid[]) ORDER BY site_id, ord, slug"
_MAP_SQL = """
    SELECT slug, name, category, ST_X(point::geometry) AS lng, ST_Y(point::geometry) AS lat
    FROM heritage_sites WHERE status = 'published' AND verified AND point IS NOT NULL ORDER BY slug
"""
_NEARBY_SQL = """
    SELECT s.slug, ST_Distance(s.point, ST_SetSRID(ST_MakePoint(%(lng)s, %(lat)s), 4326)::geography) AS meters
    FROM heritage_sites s
    WHERE s.status = 'published' AND s.verified AND s.point IS NOT NULL
      AND ST_DWithin(s.point, ST_SetSRID(ST_MakePoint(%(lng)s, %(lat)s), 4326)::geography, %(radius_m)s)
    ORDER BY meters ASC, s.slug ASC
    LIMIT %(limit)s
"""
# Deliberately permissive superset of every exact hit `ranking.search` can return (see the module docstring):
#   * `search_text LIKE %q%`    -> q is a substring of names/other names/province/period/summary/body
#   * token LIKE %tok%          -> each term appears somewhere, i.e. per-term AND can succeed
#   * `similarity(name_norm, q)` and a trigram probe over each other-name -> the typo rule
# Fuzzy hits are only evaluated when the exact pass is empty, so `_query_index` falls back to the
# full in-memory index in that case (the candidate net is an exact-hit superset, not a fuzzy one).
_CANDIDATE_SQL = """
    SELECT slug FROM heritage_sites
    WHERE status = 'published' AND verified AND (
        search_text LIKE %(like)s
        OR name_norm LIKE %(like)s
        OR similarity(name_norm, %(q)s) >= 0.1
        OR EXISTS (SELECT 1 FROM jsonb_array_elements_text(other_names) o WHERE similarity(o, %(q)s) >= 0.2)
        {tokens}
    )
"""


def _taxon(slug: str | None, name: dict[str, str] | None) -> Taxon | None:
    if slug is None or not name:
        return None
    return Taxon(slug, name.get("fa", ""), name.get("en") or name.get("fa", ""))


def _media_item(row: dict[str, Any]) -> dict[str, Any]:
    """Rebuild exactly what `content._media` produces (so `Index` shapes it identically)."""
    item: dict[str, Any] = {"type": row["type"], "path": row["path"], "alt": dict(row["alt"]), "author": row["author"], "license": row["license"]}
    if row["source_url"]:
        item["source_url"] = row["source_url"]
    if row["attribution"]:
        item["attribution"] = row["attribution"]
    for key in ("width", "height"):
        if isinstance(row[key], int):
            item[key] = row[key]
    item["_role"] = row["role"]
    return item


def _source_item(row: dict[str, Any]) -> dict[str, Any]:
    """The frontmatter source object, minus the keys that were absent (matches `dict(x)` in `Index.detail`)."""
    item: dict[str, Any] = {"title": row["title"], "tier": row["tier"]}
    for key in ("author", "year", "url", "accessed_at"):
        if row[key] is not None:
            item[key] = row[key]
    return item


class PostgresRepository:
    kind = "postgres"

    def __init__(self, dsn: str, *, pool_size: int = 4, ttl_seconds: float = 60.0) -> None:
        self._dsn = dsn
        self._pool_size = max(1, pool_size)
        self._ttl = max(0.0, ttl_seconds)
        self._pool: Any = None
        self._lock = threading.Lock()
        self._sites: list[Site] | None = None
        self._index: Index | None = None
        self._loaded_at = 0.0

    # ---- connection pool ----------------------------------------------------------
    def _get_pool(self) -> Any:
        if self._pool is None:
            from psycopg.rows import dict_row
            from psycopg_pool import ConnectionPool

            pool = ConnectionPool(self._dsn, min_size=0, max_size=self._pool_size, open=False, timeout=10, kwargs={"row_factory": dict_row})
            pool.open(wait=True, timeout=10)
            self._pool = pool
        return self._pool

    def probe(self) -> None:
        """Open the pool and prove the server answers. Raises on any failure (build_repository then falls back to files)."""
        with self._get_pool().connection() as conn:
            conn.execute("SELECT 1")

    def close(self) -> None:
        if self._pool is not None:
            self._pool.close()
            self._pool = None

    @property
    def ready(self) -> bool:
        try:
            with self._get_pool().connection() as conn:
                conn.execute("SELECT 1")
            return True
        except Exception:  # noqa: BLE001 - readiness is a yes/no
            return False

    # ---- the derived index, cached -------------------------------------------------
    def _indexed(self) -> Index:
        now = time.monotonic()
        with self._lock:
            if self._index is None or now - self._loaded_at > self._ttl:
                self._sites = self._load_sites()
                self._index = Index(self._sites)
                self._loaded_at = now
                log.info("loaded %d published site(s) from postgres", len(self._sites))
            return self._index

    def _load_sites(self) -> list[Site]:
        with self._get_pool().connection() as conn:
            rows = conn.execute(_SITES_SQL).fetchall()
            if not rows:
                return []
            ids = [r["id"] for r in rows]
            media: dict[Any, list[dict[str, Any]]] = {}
            for m in conn.execute(_MEDIA_SQL, (ids,)).fetchall():
                media.setdefault(m["site_id"], []).append(_media_item(m))
            sources: dict[Any, list[dict[str, Any]]] = {}
            for s in conn.execute(_SOURCES_SQL, (ids,)).fetchall():
                sources.setdefault(s["site_id"], []).append(_source_item(s))
            components: dict[Any, list[str]] = {}
            for c in conn.execute(_COMPONENTS_SQL, (ids,)).fetchall():
                components.setdefault(c["site_id"], []).append(c["name"].get("fa", c["name"].get("en", "")))
        return [self._site_from_row(r, media.get(r["id"], []), sources.get(r["id"], []), components.get(r["id"], [])) for r in rows]

    @staticmethod
    def _site_from_row(row: dict[str, Any], media: list[dict[str, Any]], sources: list[dict[str, Any]], components: list[str]) -> Site:
        verified_at = row["verified_at"]
        return Site(
            slug=row["slug"],
            unesco_id=row["unesco_id"],
            name=dict(row["name"]),
            summary=dict(row["summary"]) if row["summary"] else {},
            category=row["category"],
            unesco_year=row["unesco_year"],
            serial=row["serial"],
            province=_taxon(row["province_slug"], row["province_name"]),
            period=_taxon(row["period_slug"], row["period_name"]),
            style=_taxon(row["style_slug"], row["style_name"]),
            point=(float(row["lng"]), float(row["lat"])) if row["lng"] is not None and row["lat"] is not None else None,
            verified=row["verified"],
            confidence=row["confidence"],
            criteria=[str(c) for c in row["criteria"]],
            area_ha=float(row["area_ha"]) if row["area_ha"] is not None else None,
            buffer_ha=float(row["buffer_ha"]) if row["buffer_ha"] is not None else None,
            body=dict(row["body"]) if row["body"] else {},
            media=media,
            sources=sources,
            other_names=[str(x) for x in row["other_names"]],
            components=components,
            verified_at=verified_at.isoformat() if isinstance(verified_at, date) else (str(verified_at) if verified_at else None),
        )

    def _candidate_slugs(self, nq: str) -> set[str]:
        params: dict[str, Any] = {"like": f"%{nq}%", "q": nq}
        tokens = [t for t in nq.split(" ") if t]
        token_sql = "".join(f" OR search_text LIKE %(t{i})s" for i in range(len(tokens)))
        for i, t in enumerate(tokens):
            params[f"t{i}"] = f"%{t}%"
        with self._get_pool().connection() as conn:
            rows = conn.execute(_CANDIDATE_SQL.format(tokens=token_sql), params).fetchall()
        return {r["slug"] for r in rows}

    def _filtered_by_query(self, q: str, locale: str = "fa") -> Index:
        """The full index when q is blank; otherwise a sub-index over the SQL candidate superset.

        The SQL net covers every exact hit. When it yields no exact hit at all the ranking would move
        to the fuzzy pass, whose trigram comparison is not a subset of the SQL probes, so the full
        index is returned instead: narrowing may cost time, never correctness.
        """
        nq = normalize_fa(q)
        index = self._indexed()
        if not nq:
            return index
        slugs = self._candidate_slugs(nq)
        sub = Index([s for s in index.sites if s.slug in slugs])
        if len(nq) >= 3 and not sub.has_exact(nq, locale):  # type: ignore[arg-type]
            return index
        return sub

    # ---- the API surface ----------------------------------------------------------
    def health(self) -> dict[str, str]:
        return self._indexed().health()

    def search(self, q: str, locale: str = "fa", limit: int = 10) -> list[dict[str, Any]]:
        if not 1 <= len(q) <= 100 or not 1 <= limit <= 50:
            raise QueryError("q length 1..100 and limit 1..50")
        return self._filtered_by_query(q, locale).search(q, locale, limit)  # type: ignore[arg-type]

    def list_heritage(self, *, q: str | None = None, **kw: Any) -> dict[str, Any]:
        if q and len(q) > 100:
            raise QueryError("q too long")
        index = self._filtered_by_query(q or "", kw.get("locale", "fa"))
        return index.list_heritage(q=q, **kw)

    def get_heritage(self, slug: str) -> dict[str, Any]:
        return self._indexed().get_heritage(slug)

    def components(self, slug: str) -> list[dict[str, Any]]:
        return self._indexed().components(slug)

    def provinces(self) -> list[dict[str, Any]]:
        return self._indexed().provinces()

    def periods(self) -> list[dict[str, Any]]:
        return self._indexed().periods()

    def styles(self) -> list[dict[str, Any]]:
        return self._indexed().styles()

    def elements(self) -> list[dict[str, Any]]:
        return self._indexed().elements()

    def map_sites(self, locale: str = "fa") -> dict[str, Any]:
        with self._get_pool().connection() as conn:
            rows = conn.execute(_MAP_SQL).fetchall()
        feats = [{"type": "Feature", "geometry": {"type": "Point", "coordinates": [float(r["lng"]), float(r["lat"])]},
                  "properties": {"slug": r["slug"], "name": r["name"].get(locale) or r["name"].get("fa", ""), "category": r["category"]}} for r in rows]
        return {"type": "FeatureCollection", "features": feats}

    def nearby(self, lng: float, lat: float, radius_km: float = 100, limit: int = 5, locale: str = "fa") -> list[dict[str, Any]]:
        if not (-180 <= lng <= 180 and -90 <= lat <= 90 and 1 <= radius_km <= 1000 and 1 <= limit <= 20):
            raise QueryError("lng/lat/radius_km/limit out of range")
        with self._get_pool().connection() as conn:
            rows = conn.execute(_NEARBY_SQL, {"lng": lng, "lat": lat, "radius_m": radius_km * 1000.0, "limit": limit}).fetchall()
        index = self._indexed()
        by_slug = {s.slug: s for s in index.sites}
        out: list[dict[str, Any]] = []
        for r in rows:
            s = by_slug.get(r["slug"])
            if s is not None:
                out.append({**index.summary(s), "distance_km": round(float(r["meters"]) / 1000.0, 1)})
        return out
