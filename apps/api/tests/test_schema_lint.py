"""Static checks of db/schema.sql (PostgreSQL is not available where this is written): the schema must match docs/data-model.md,
the OpenAPI enums and every column the seed writes. It does NOT prove the SQL runs; only a real server can."""
import re
import unittest
from pathlib import Path

from persiana_api.seed import TABLE_ORDER, build_rows, load_all
from tests.support import ROOT, SPEC, synthetic_content

SQL = (Path(__file__).resolve().parents[1] / "db" / "schema.sql").read_text(encoding="utf-8")
MODEL = (ROOT / "docs" / "data-model.md").read_text(encoding="utf-8")


def tables() -> dict[str, list[str]]:
    out: dict[str, list[str]] = {}
    for m in re.finditer(r"CREATE TABLE (\w+) \((.*?)\n\);", SQL, re.DOTALL):
        cols = []
        for line in m.group(2).splitlines():
            line = line.strip()
            if line and not line.startswith(("--", "PRIMARY", "UNIQUE", "CHECK", "CONSTRAINT")):
                cols.append(line.split()[0])
        out[m.group(1)] = cols
    return out


def enum(name: str) -> list[str]:
    return re.findall(r"'([^']+)'", re.search(rf"CREATE TYPE {name}\s+AS ENUM \((.*?)\);", SQL, re.DOTALL).group(1))


class Schema(unittest.TestCase):
    def test_every_table_of_the_data_model_exists_and_nothing_else(self):
        wanted = {"heritage_sites", "heritage_components", "heritage_criteria", "site_criteria", "provinces", "historical_periods", "architecture_styles",
                  "architectural_elements", "element_sites", "articles", "media", "sources", "site_sources", "fact_notes"}
        for t in wanted:
            self.assertIn(t, MODEL, f"{t} must be named in docs/data-model.md")
        self.assertEqual(set(tables()), wanted)

    def test_key_columns_listed_in_the_data_model(self):
        cols = tables()["heritage_sites"]
        for c in ("slug_fa", "slug_en", "unesco_id", "name", "other_names", "order_in_atlas", "chapter", "category", "unesco_year", "serial", "criteria", "title",
                  "summary", "body", "voice", "status", "point", "area_ha", "buffer_ha", "province_id", "period_id", "style_id", "verified", "confidence", "verified_at", "verified_by"):
            self.assertIn(c, cols)
        self.assertEqual(tables()["heritage_components"][:3], ["id", "site_id", "slug"])
        self.assertIn("ord", tables()["heritage_components"])
        self.assertIn("ord", tables()["media"])
        self.assertIn("ord", tables()["site_sources"])

    def test_enums_equal_the_data_model_and_the_contract(self):
        s = SPEC["components"]["schemas"]
        self.assertEqual(enum("category_t"), s["Category"]["enum"])
        self.assertEqual(enum("confidence_t"), s["Confidence"]["enum"])
        self.assertEqual(enum("fact_kind_t"), s["FactNote"]["properties"]["kind"]["enum"])
        self.assertEqual(enum("media_type_t"), s["Media"]["properties"]["type"]["enum"])
        self.assertEqual(enum("status_t"), ["draft", "reviewed", "published"])

    def test_published_implies_verified_and_indexes_exist(self):
        self.assertIn("CHECK (status <> 'published' OR verified)", SQL)
        for ix in ("USING gin (search_vector)", "gin_trgm_ops", "USING gist (point)"):
            self.assertIn(ix, SQL)
        for col in ("category", "province_id", "period_id", "style_id", "status"):
            self.assertRegex(SQL, rf"ON heritage_sites \({col}\)")

    def test_extensions_and_balanced_sql(self):
        self.assertIn("CREATE EXTENSION IF NOT EXISTS postgis", SQL)
        self.assertIn("CREATE EXTENSION IF NOT EXISTS pg_trgm", SQL)
        self.assertEqual(SQL.count("("), SQL.count(")"))

    def test_every_column_the_seed_writes_exists_in_the_schema(self):
        with synthetic_content() as d:
            rows = build_rows(load_all(Path(d))[0])
        schema = tables()
        for table in TABLE_ORDER:
            self.assertIn(table, schema)
            for key in rows[table][0] if rows[table] else []:
                if key == "id" and table in ("site_criteria", "site_sources"):
                    continue
                col = "point" if key == "lng" else key
                if key == "lat":
                    continue
                self.assertIn(col, schema[table], f"{table}.{col} is written by the seed but not in schema.sql")


if __name__ == "__main__":
    unittest.main()
