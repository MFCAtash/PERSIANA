"""Persian-aware text normalisation. Port of `normalizeFa` in packages/shared-utils/src/persian.ts: both sides must give the same result for the same input
(tests/test_textfa.py holds the vectors of packages/shared-utils/tests/persian.test.ts)."""
import re
import unicodedata

_FA = "\u06f0\u06f1\u06f2\u06f3\u06f4\u06f5\u06f6\u06f7\u06f8\u06f9"
_AR = "\u0660\u0661\u0662\u0663\u0664\u0665\u0666\u0667\u0668\u0669"
_DIGITS = {ord(c): str(i) for i, c in enumerate(_FA)} | {ord(c): str(i) for i, c in enumerate(_AR)}
_LETTERS = {ord("\u064a"): "\u06cc", ord("\u0649"): "\u06cc", ord("\u0643"): "\u06a9", ord("\u06c0"): "\u0647", ord("\u06d5"): "\u0647", ord("\u0629"): "\u0647"}
_ALEF = {ord(c): "\u0627" for c in "\u0622\u0623\u0625\u0671"}
_MARKS = re.compile("[\u064b-\u065f\u0670\u0640]")  # harakat, dagger alef, tatweel
_JOINERS = re.compile("[\u200c\u200d]")
_BIDI = re.compile("[\u200e\u200f\u202a-\u202e]")
_SPACES = re.compile(r"\s+")


def to_en_digits(s: str) -> str:
    return s.translate(_DIGITS)


def normalize_fa(text: str, *, fold_alef: bool = True, strip_joiners: bool = True, lower_latin: bool = True) -> str:
    # NUL is stripped: PostgreSQL text parameters reject 0x00 (psycopg DataError). Client and server normalisers must agree.
    s = unicodedata.normalize("NFC", text).replace("\x00", "").translate(_LETTERS)
    s = _MARKS.sub("", s)
    if fold_alef:
        s = s.translate(_ALEF)
    s = to_en_digits(s)
    s = _JOINERS.sub("" if strip_joiners else " ", s)
    s = _BIDI.sub("", s)
    if lower_latin:
        s = s.lower()
    return _SPACES.sub(" ", s).strip()
