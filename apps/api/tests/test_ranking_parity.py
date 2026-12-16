"""The API's heritage ranking must match @persiana/search exactly (same fixture as the TS test)."""
from __future__ import annotations

import json
import unittest
from typing import Any

from persiana_api.ranking import build_docs, dice, field_score, search
from tests.support import ROOT

FIXTURE = json.loads((ROOT / "packages" / "search" / "fixtures" / "ranking-parity.json").read_text(encoding="utf-8"))


def _run(case: dict[str, Any]) -> list[dict[str, Any]]:
    opts = case.get("options", {})
    hits = search(
        build_docs(FIXTURE["docs"]),
        case["query"],
        limit=opts.get("limit", 10),
        category=opts.get("category"),
        fuzzy=opts.get("fuzzy", True),
        min_fuzzy=opts.get("minFuzzy", 0.45),
    )
    return [{"slug": h["slug"], "score": h["score"]} for h in hits]


class RankingParity(unittest.TestCase):
    def test_shared_fixture(self):
        for case in FIXTURE["cases"]:
            with self.subTest(case["name"]):
                self.assertEqual(_run(case), case["expected"])

    def test_tie_break_is_slug_not_title(self):
        hits = search(build_docs(FIXTURE["docs"]), "فارس هخامنشی")
        self.assertEqual([h["slug"] for h in hits], ["pasargadae", "persepolis"])

    def test_dice_and_field_score_edges(self):
        self.assertEqual(dice("abc", "abc"), 1)
        self.assertEqual(dice("", "abc"), 0)
        self.assertEqual(field_score("", "x"), 0)
        self.assertEqual(field_score("abc", "abc"), 5)
        self.assertEqual(field_score("abcdef", "abc"), 4)
        self.assertEqual(field_score("x abc", "abc"), 3)
        self.assertEqual(field_score("xabc", "abc"), 2)
        self.assertEqual(field_score("xabc", "ab"), 0)
        self.assertEqual(field_score("abc", "z"), 0)

    def test_blank_query_returns_nothing(self):
        self.assertEqual(search(build_docs(FIXTURE["docs"]), "   "), [])
        self.assertEqual(search(build_docs(FIXTURE["docs"]), "\x00"), [])


if __name__ == "__main__":
    unittest.main()
