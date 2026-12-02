#!/usr/bin/env python3
"""Creates a tiny Amiri Bold subset containing only the glyphs of the Persian lockup text
('میراث پارسی'), WOFF, base64 → design/brand/scripts/fa-lockup-font.woff.b64.
build-brand.mjs embeds it in persiana-lockup-fa-*.svg so the lockup renders identically everywhere
(also inside <img>, where external fonts are not loaded).  Amiri is SIL OFL 1.1 without a Reserved Font Name,
so subsetting/embedding is allowed (licence: packages/fonts/LICENSES.md).
Run: python3 design/brand/scripts/make-lockup-font.py"""
import base64, io
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont
ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / 'packages/fonts/src/Amiri/Amiri-Bold.ttf'
TEXT = 'میراث پارسی'
o = subset.Options(); o.layout_features = ['ccmp', 'locl', 'isol', 'init', 'medi', 'fina', 'rlig', 'liga', 'calt', 'rtlm', 'mark', 'mkmk', 'kern', 'curs']
o.name_IDs = ['*']; o.hinting = False; o.glyph_names = False; o.notdef_outline = True
f = TTFont(SRC); s = subset.Subsetter(o); s.populate(text=TEXT + ' \u200c'); s.subset(f)
f.flavor = 'woff'; buf = io.BytesIO(); f.save(buf)
out = ROOT / 'design/brand/scripts/fa-lockup-font.woff.b64'
out.write_text(base64.b64encode(buf.getvalue()).decode('ascii'))
print('lockup font subset:', len(buf.getvalue()), 'bytes (woff) ->', out.relative_to(ROOT))
