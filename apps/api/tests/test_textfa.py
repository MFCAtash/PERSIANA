import unittest

from persiana_api.geo import haversine_km
from persiana_api.textfa import normalize_fa, to_en_digits


class NormalizeFa(unittest.TestCase):
    """Vectors copied from packages/shared-utils/tests/persian.test.ts: server and client must agree."""

    def test_arabic_and_persian_letterforms(self):
        self.assertEqual(normalize_fa("\u0643\u062a\u0627\u0628 \u0639\u0644\u064a"), normalize_fa("\u06a9\u062a\u0627\u0628 \u0639\u0644\u06cc"))

    def test_diacritics_tatweel_zwnj(self):
        self.assertEqual(normalize_fa("\u0645\u0650\u06cc\u0631\u0627\u062b"), "\u0645\u06cc\u0631\u0627\u062b")
        self.assertEqual(normalize_fa("\u0645\u06cc\u0640\u0631\u0627\u062b"), "\u0645\u06cc\u0631\u0627\u062b")
        self.assertEqual(normalize_fa("\u0645\u06cc\u200c\u062e\u0648\u0627\u0647\u0645"), normalize_fa("\u0645\u06cc\u062e\u0648\u0627\u0647\u0645"))

    def test_alef_and_latin(self):
        self.assertEqual(normalize_fa("\u0622\u0628\u0627\u062f\u0627\u0646"), "\u0627\u0628\u0627\u062f\u0627\u0646")
        self.assertEqual(normalize_fa("Persepolis "), "persepolis")

    def test_digits_and_spaces(self):
        self.assertEqual(normalize_fa("\u0633\u0627\u0644   \u06f1\u06f9\u06f7\u06f9"), "\u0633\u0627\u0644 1979")
        self.assertEqual(to_en_digits("\u06f1\u06f9\u06f7\u06f9 \u0648 \u0662\u0660\u0662\u0666"), "1979 \u0648 2026")

    def test_options(self):
        self.assertEqual(normalize_fa("\u0622\u0628", fold_alef=False), "\u0622\u0628")
        self.assertEqual(normalize_fa("\u0645\u06cc\u200c\u062e\u0648\u0627\u0647\u0645", strip_joiners=False), "\u0645\u06cc \u062e\u0648\u0627\u0647\u0645")

    def test_idempotent(self):
        once = normalize_fa("\u062a\u064e\u062e\u062a\u200c\u0650 \u062c\u064e\u0645\u0634\u064a\u062f \u06f1\u06f9\u06f7\u06f9")
        self.assertEqual(normalize_fa(once), once)

    def test_strips_nul_bytes(self):
        # PostgreSQL text parameters cannot contain 0x00; an all-NUL query must normalise to empty (HTTP 422), not 500.
        self.assertEqual(normalize_fa("a\x00b"), "ab")
        self.assertEqual(normalize_fa("\x00"), "")


class Geo(unittest.TestCase):
    def test_zero_and_known_distance(self):
        self.assertAlmostEqual(haversine_km(52, 30, 52, 30), 0.0, places=6)
        # one degree of latitude is about 111.2 km
        self.assertAlmostEqual(haversine_km(52, 30, 52, 31), 111.2, delta=0.3)

    def test_symmetric(self):
        self.assertAlmostEqual(haversine_km(48, 36, 52, 30), haversine_km(52, 30, 48, 36), places=9)


if __name__ == "__main__":
    unittest.main()
