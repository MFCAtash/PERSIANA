"""Builds the database rows from the content files (the 'derived index', ADR-0001) and syncs them into PostgreSQL.

  python -m persiana_api.seed --dry-run                      # build rows, run the parity check, print counts (no database needed)
  python -m persiana_api.seed --database-url postgresql://...  # upsert + delete rows that are no longer in the files

`build_rows` and `parity` are pure and unit-tested. `sync` needs psycopg and a real server (verified by
`tests/test_db_integration.py` against PostgreSQL + PostGIS; skipped when PERSIANA_TEST_DATABASE_URL is unset)."""
from __future__ import annotations

import argparse
import sys
import uuid
from pathlib import Path
from typing import Any

from .content import Site, Taxon, load_all
from .settings import Settings
from .textfa import normalize_fa

NS = uuid.UUID("6f1b6b9e-6a0e-5d0e-9b0a-5e6d2f0c8a11")  # fixed namespace: ids are the same on every machine and every run
# parents first: used for upsert order; deletes run in reverse
TABLE_ORDER = ["provinces", "historical_periods", "architecture_styles", "heritage_criteria", "sources", "heritage_sites",
               "site_criteria", "site_sources", "heritage_components", "media"]
JSONB = {"name", "other_names", "summary", "body", "text", "alt", "short_text"}


def uid(kind: str, *parts: object) -> str:
    return str(uuid.uuid5(NS, ":".join([kind, *map(str, parts)])))


def _taxon_row(t: Taxon, kind: str) -> dict[str, Any]:
    return {"id": uid(kind, t.slug), "slug": t.slug, "name": {"fa": t.fa, "en": t.en}}


def build_rows(sites: list[Site]) -> dict[str, list[dict[str, Any]]]:
    rows: dict[str, list[dict[str, Any]]] = {t: [] for t in TABLE_ORDER}
    seen: dict[str, set[str]] = {t: set() for t in TABLE_ORDER}

    def add(table: str, row: dict[str, Any]) -> None:
        if row["id"] not in seen[table]:
            seen[table].add(row["id"])
            rows[table].append(row)

    for s in sites:
        site_id = uid("site", s.slug)
        for t, table, kind in ((s.province, "provinces", "province"), (s.period, "historical_periods", "period"), (s.style, "architecture_styles", "style")):
            if t is not None:
                add(table, _taxon_row(t, kind))
        taxa = [t.fa for t in (s.province, s.period) if t is not None] + [t.en for t in (s.province, s.period) if t is not None]
        search_text = normalize_fa(" ".join([s.name["fa"], s.name["en"], *s.other_names, *taxa, *s.summary.values(), *s.body.values()]))
        add("heritage_sites", {
            "id": site_id, "slug": s.slug, "unesco_id": s.unesco_id, "name": dict(s.name), "other_names": list(s.other_names),
            "category": s.category, "unesco_year": s.unesco_year, "serial": s.serial, "criteria": list(s.criteria),
            "summary": dict(s.summary), "body": dict(s.body), "status": "published",
            "lng": s.point[0] if s.point else None, "lat": s.point[1] if s.point else None,
            "area_ha": s.area_ha, "buffer_ha": s.buffer_ha,
            "province_id": uid("province", s.province.slug) if s.province else None,
            "period_id": uid("period", s.period.slug) if s.period else None,
            "style_id": uid("style", s.style.slug) if s.style else None,
            "verified": s.verified, "confidence": s.confidence, "verified_at": s.verified_at,
            "search_text": search_text, "name_norm": normalize_fa(f"{s.name['fa']} {s.name['en']}"),
        })
        for code in s.criteria:  # criterion texts are not in the content yet: left NULL, never invented
            add("heritage_criteria", {"id": uid("criterion", code), "code": code, "text": None})
            add("site_criteria", {"id": f"{site_id}|{uid('criterion', code)}", "site_id": site_id, "criterion_id": uid("criterion", code)})
        for i, src in enumerate(s.sources):
            sid = uid("source", src.get("title"), src.get("author"), src.get("year"), src.get("url"))
            add("sources", {"id": sid, "title": src["title"], "author": src.get("author"), "year": src.get("year"), "url": src.get("url"), "tier": src["tier"]})
            add("site_sources", {"id": f"{site_id}|{sid}", "site_id": site_id, "source_id": sid, "accessed_at": src.get("accessed_at"), "ord": i})
        if s.serial:
            for i, c in enumerate(s.components, start=1):
                add("heritage_components", {"id": uid("component", s.slug, i), "site_id": site_id, "slug": f"{s.slug}-{i}", "name": {"fa": c, "en": c},
                                            "ord": i, "verified": s.verified, "confidence": s.confidence})
        for i, m in enumerate(s.media):
            add("media", {"id": uid("media", s.slug, m["path"]), "type": m["type"], "path": m["path"], "alt": m["alt"], "author": m["author"], "license": m["license"],
                          "source_url": m.get("source_url"), "attribution": m.get("attribution"), "width": m.get("width"), "height": m.get("height"),
                          "role": m.get("_role"), "ord": i, "site_id": site_id})
    return rows


def parity(sites: list[Site], rows: dict[str, list[dict[str, Any]]]) -> list[str]:
    """docs/data-model.md seed rule: counts, slugs, unesco_id and verified/confidence of the rows must equal the files. Returns problems."""
    problems: list[str] = []
    db = {r["slug"]: r for r in rows["heritage_sites"]}
    if len(db) != len(sites):
        problems.append(f"site count: files {len(sites)} vs rows {len(db)}")
    if len({s.unesco_id for s in sites}) != len(sites):
        problems.append("duplicate unesco_id in the files")
    for s in sites:
        r = db.get(s.slug)
        if r is None:
            problems.append(f"{s.slug}: missing row")
            continue
        for key, want in (("unesco_id", s.unesco_id), ("verified", s.verified), ("confidence", s.confidence), ("category", s.category)):
            if r[key] != want:
                problems.append(f"{s.slug}: {key} is {r[key]!r}, files say {want!r}")
        if r["status"] == "published" and not r["verified"]:
            problems.append(f"{s.slug}: published but not verified")
    ids = [r["id"] for t in TABLE_ORDER for r in rows[t] if t not in ("site_criteria", "site_sources")]
    if len(ids) != len(set(ids)):
        problems.append("duplicate ids across tables")
    return problems


# ---- PostgreSQL sync (needs psycopg) ------------------------------------------------------------
_PK = {"site_criteria": ("site_id", "criterion_id"), "site_sources": ("site_id", "source_id")}  # link tables: composite key, no id column


def statement(table: str, sample: dict[str, Any]) -> str:
    """INSERT ... ON CONFLICT upsert for one table. `lng`/`lat` become the PostGIS `point` column. Pure, so the SQL text is unit-tested."""
    names: list[str] = []
    values: list[str] = []
    for c in sample:
        if c == "lat" or (table in _PK and c == "id"):
            continue
        if c == "lng":
            names.append("point")
            values.append("ST_SetSRID(ST_MakePoint(%(lng)s::float8, %(lat)s::float8), 4326)::geography")  # NULL in, NULL out
        else:
            names.append(c)
            values.append(f"%({c})s")
    pk = list(_PK.get(table, ("id",)))
    sets = ", ".join(f"{n} = EXCLUDED.{n}" for n in names if n not in pk)
    tail = f"DO UPDATE SET {sets}" if sets else "DO NOTHING"
    return f"INSERT INTO {table} ({', '.join(names)}) VALUES ({', '.join(values)}) ON CONFLICT ({', '.join(pk)}) {tail}"


def sync(conn: Any, rows: dict[str, list[dict[str, Any]]]) -> dict[str, int]:
    """Upsert every row (parents first), then delete rows that are no longer in the files (children first), in ONE transaction: all or nothing."""
    from psycopg.types.json import Jsonb  # imported here so the pure functions work without psycopg

    done: dict[str, int] = {}
    with conn.transaction():
        cur = conn.cursor()
        for table in TABLE_ORDER:
            data = rows[table]
            if not data:
                continue
            sql = statement(table, data[0])
            for r in data:
                params = {k: (Jsonb(v) if k in JSONB and v is not None else v) for k, v in r.items()}
                cur.execute(sql, params)
            done[table] = len(data)
        for table in reversed(TABLE_ORDER):
            data = rows[table]
            if table in _PK:
                a, b = _PK[table]
                cur.execute(f"DELETE FROM {table} WHERE ({a}, {b}) NOT IN (SELECT * FROM unnest(%s::uuid[], %s::uuid[]))",
                            ([r[a] for r in data], [r[b] for r in data]))
            else:
                cur.execute(f"DELETE FROM {table} WHERE id <> ALL(%s::uuid[])", ([r["id"] for r in data],))
    return done


def main(argv: list[str] | None = None) -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--content-dir", type=Path, default=Settings().content_dir)
    ap.add_argument("--database-url")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args(argv)
    sites, skipped = load_all(a.content_dir)
    rows = build_rows(sites)
    problems = parity(sites, rows)
    print(f"{len(sites)} published work(s), {len(skipped)} skipped; rows: " + ", ".join(f"{t}={len(rows[t])}" for t in TABLE_ORDER))
    for sk in skipped:
        print(f"  skipped {sk.slug}: {sk.reason}")
    if problems:
        print("PARITY FAILED:\n  " + "\n  ".join(problems), file=sys.stderr)
        return 1
    if a.dry_run or not a.database_url:
        print("dry run: nothing written" if a.dry_run else "no --database-url: nothing written")
        return 0
    import psycopg

    with psycopg.connect(a.database_url) as conn:
        print("synced:", sync(conn, rows))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
