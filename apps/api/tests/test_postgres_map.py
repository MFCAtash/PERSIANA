"""Pure tests for `PostgresRepository`'s row -> `Site` reconstruction — no database needed.

`_load_sites` reads psycopg `dict_row`s and passes them through `_media_item`/`_source_item` into
`_site_from_row`, which must rebuild exactly the same `Site` objects the file loader produces: then
the database-backed API answers identically to the file-backed one. The SQL that produces those rows
(`_SITES_SQL`, `_MAP_SQL`, `_NEARBY_SQL`, search candidates) is exercised against a real server in
tests/test_db_integration.py.
"""
import unittest
from collections import defaultdict
from pathlib import Path

from persiana_api.content import load_all
from persiana_api.postgres import PostgresRepository, _media_item, _source_item
from persiana_api.seed import build_rows
from tests.support import synthetic_content

Repo = PostgresRepository


def _db_rows(sites):
    """Turn the pure seed rows into what psycopg's `dict_row` hands back: jsonb -> Python, `point` -> lng/lat, FKs -> joined columns."""
    rows = build_rows(sites)
    taxa = {t: {r["id"]: r for r in rows[t]} for t in ("provinces", "historical_periods", "architecture_styles")}
    by_source = {x["id"]: x for x in rows["sources"]}
    grouped = {"media": defaultdict(list), "sources": defaultdict(list), "components": defaultdict(list)}
    for m in sorted(rows["media"], key=lambda m: (m["site_id"], m["ord"], m["id"])):
        grouped["media"][m["site_id"]].append({"type": m["type"], "path": m["path"], "alt": m["alt"], "author": m["author"], "license": m["license"],
                                               "source_url": m.get("source_url"), "attribution": m.get("attribution"),
                                               "width": m.get("width"), "height": m.get("height"), "role": m.get("role")})
    for link in sorted(rows["site_sources"], key=lambda s: (s["site_id"], s["ord"], s["source_id"])):
        src = by_source[link["source_id"]]
        grouped["sources"][link["site_id"]].append({"title": src["title"], "author": src["author"], "year": src["year"], "url": src["url"],
                                                    "tier": src["tier"], "accessed_at": link["accessed_at"]})
    for c in sorted(rows["heritage_components"], key=lambda c: (c["site_id"], c["ord"], c["slug"])):
        grouped["components"][c["site_id"]].append({"name": c["name"]})
    out = []
    for r in rows["heritage_sites"]:
        prov = taxa["provinces"].get(r["province_id"]) if r["province_id"] else None
        per = taxa["historical_periods"].get(r["period_id"]) if r["period_id"] else None
        sty = taxa["architecture_styles"].get(r["style_id"]) if r["style_id"] else None
        out.append({
            "id": r["id"], "slug": r["slug"], "unesco_id": r["unesco_id"], "name": r["name"], "other_names": r["other_names"],
            "category": r["category"], "unesco_year": r["unesco_year"], "serial": r["serial"], "criteria": r["criteria"],
            "summary": r["summary"], "body": r["body"], "area_ha": r["area_ha"], "buffer_ha": r["buffer_ha"],
            "verified": r["verified"], "confidence": r["confidence"], "verified_at": r["verified_at"],
            "lng": r["lng"], "lat": r["lat"],
            "province_slug": prov["slug"] if prov else None, "province_name": prov["name"] if prov else None,
            "period_slug": per["slug"] if per else None, "period_name": per["name"] if per else None,
            "style_slug": sty["slug"] if sty else None, "style_name": sty["name"] if sty else None,
        })
    return out, grouped


def _reconstruct(row, grouped):
    """Exactly the mapping `_load_sites` performs, so the round-trip is tested end to end."""
    media = [_media_item(m) for m in grouped["media"].get(row["id"], [])]
    sources = [_source_item(s) for s in grouped["sources"].get(row["id"], [])]
    components = [c["name"].get("fa", c["name"].get("en", "")) for c in grouped["components"].get(row["id"], [])]
    return Repo._site_from_row(row, media, sources, components)


class RowToSite(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.td = synthetic_content()
        cls.sites, _ = load_all(Path(cls.td.name))
        cls.rows, cls.grouped = _db_rows(cls.sites)

    @classmethod
    def tearDownClass(cls):
        cls.td.cleanup()

    def test_rebuilt_sites_are_identical_to_the_files(self):
        by_slug = {s.slug: s for s in self.sites}
        self.assertEqual(len(self.rows), len(self.sites))
        for row in self.rows:
            self.assertEqual(_reconstruct(row, self.grouped), by_slug[row["slug"]], row["slug"])

    def test_absent_point_stays_none(self):
        row = dict(self.rows[0], lng=None, lat=None)
        self.assertIsNone(_reconstruct(row, self.grouped).point)


class Fallback(unittest.TestCase):
    """`build_repository` must never make the site unservable: a missing/unreachable database falls back to the files."""

    def setUp(self):
        self.td = synthetic_content()

    def tearDown(self):
        self.td.cleanup()

    def test_default_is_the_files(self):
        from persiana_api.repository import build_repository
        from persiana_api.settings import Settings

        repo = build_repository(Settings(content_dir=Path(self.td.name)))
        self.assertEqual(repo.kind, "file")
        self.assertEqual(repo.health()["status"], "ok")
        self.assertTrue(repo.ready)

    def test_postgres_repository_without_a_url_uses_the_files(self):
        from persiana_api.repository import build_repository
        from persiana_api.settings import Settings

        with self.assertLogs("persiana.repository", level="WARNING"):
            repo = build_repository(Settings(content_dir=Path(self.td.name), repository="postgres", database_url=None))
        self.assertEqual(repo.kind, "file")


if __name__ == "__main__":
    unittest.main()
