#!/usr/bin/env python3
"""Build web fonts for PERSIANA (Amiri + Lateef).  Run: python3 packages/fonts/scripts/build-fonts.py

Inputs : src/Amiri/*.ttf, src/Lateef/*.ttf   (unmodified upstream files, SIL OFL 1.1)
Outputs: web/*.woff2 (only when the `brotli` module is installed), web/*.woff, fonts.css, font-manifest.json

Licence handling (see LICENSES.md):
  * Amiri declares no Reserved Font Name  -> subset to the codepoints the site
    actually uses (collect_inventory below; blocks fallback), keep the name.
    Gulzar is subset the same way.
  * Lateef declares Reserved Font Names "Lateef" and "SIL" -> NOT subset (glyph data untouched);
    only the container is converted (TTF -> WOFF/WOFF2). The original TTFs stay in src/ and are also
    referenced as the last @font-face source.
"""
import hashlib, json, sys
from pathlib import Path
from fontTools import subset
from fontTools.ttLib import TTFont

ROOT = Path(__file__).resolve().parent.parent
SRC, WEB = ROOT / 'src', ROOT / 'web'
WEB.mkdir(exist_ok=True)
try:
    import brotli  # noqa: F401
    HAVE_WOFF2 = True
except ImportError:
    HAVE_WOFF2 = False

# Arabic-script blocks covered by the unicode-range declared on Amiri/Lateef in
# fonts.css. Amiri is subset to the intersection of the site inventory with these
# ranges: Latin/punctuation never reaches Amiri (unicode-range sends it to the
# fallback stack), and dropping those unused glyphs keeps the preloaded Regular
# face small enough to fit alongside Gulzar in the font-preload budget.
ARABIC_RANGES = (
    (0x0600, 0x06FF),
    (0x0750, 0x077F),
    (0x08A0, 0x08FF),
    (0xFB50, 0xFDFF),
    (0xFE70, 0xFEFF),
    (0x200C, 0x200D),
)


def in_arabic_range(cp: int) -> bool:
    return any(lo <= cp <= hi for lo, hi in ARABIC_RANGES)


# Persian + Arabic + Latin + punctuation needed by the site (fa and en pages).
UNICODES = (
    list(range(0x0020, 0x007F)) + list(range(0x00A0, 0x0100)) +      # Latin basic + Latin-1 (« » · × etc.)
    list(range(0x0600, 0x0700)) + list(range(0x0750, 0x0780)) +      # Arabic + Arabic Supplement (Persian letters, digits)
    [0x200B, 0x200C, 0x200D, 0x200E, 0x200F, 0x202A, 0x202B, 0x202C, 0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015,
     0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E, 0x2022, 0x2026, 0x2030, 0x2039, 0x203A, 0x20AC, 0x2212, 0x25CC,
     0x00D7, 0x2190, 0x2191, 0x2192, 0x2193] +
    []                                                                 # presentation forms (FB50-FDFF, FE70-FEFF) are NOT kept as
)                                                                      # code points: shaping goes through GSUB, glyphs stay via closure

# Latin set for the English book faces (EB Garamond body, Cormorant Garamond display):
# Latin basic + Latin-1 + Latin Extended-A coverage used by English copy + typographic punctuation.
LATIN_UNICODES = (
    list(range(0x0020, 0x007F)) + list(range(0x00A0, 0x0180)) +
    [0x0192, 0x02C6, 0x02C7, 0x02D8, 0x02D9, 0x02DC,
     0x2010, 0x2011, 0x2012, 0x2013, 0x2014, 0x2015, 0x2018, 0x2019, 0x201A, 0x201C, 0x201D, 0x201E,
     0x2020, 0x2021, 0x2022, 0x2026, 0x2030, 0x2039, 0x203A, 0x2044, 0x20AC, 0x2122, 0x2126, 0x2212,
     0x2190, 0x2191, 0x2192, 0x2193, 0x25CC]
)

def collect_inventory():
    """Codepoints actually used by the built site + its sources (deep subset).

    Amiri and Gulzar are subset to this inventory instead of the wide UNICODES
    blocks above: every glyph the current site renders stays, everything else
    goes. Amiri is additionally limited to the Arabic-script blocks in its
    declared unicode-range (Latin/punctuation falls through the stack and is
    never fetched from Amiri); the Persian description pages preload
    Amiri-Regular alongside Gulzar, so its subset must stay compact. Gulzar
    keeps the full inventory. Sources include content/heritage, so unpublished
    drafts already count; re-run fonts:build after promoting new content
    (fa.mdx), adding pages, or changing messages. Falls back to the UNICODES
    blocks when the export/sources are unavailable (<50 codepoints).
    """
    repo = ROOT.parent.parent
    chars = set()

    def feed(p):
        try:
            chars.update(ord(c) for c in p.read_text(encoding='utf-8', errors='ignore'))
        except Exception:
            pass

    out = repo / 'apps' / 'web' / 'out'
    if out.exists():
        for p in out.rglob('*.html'):
            feed(p)
    for p in (repo / 'apps' / 'web' / 'messages').glob('*.json'):
        feed(p)
    heritage = repo / 'content' / 'heritage'
    if heritage.exists():
        for p in heritage.rglob('*'):
            if p.suffix in ('.md', '.mdx', '.yaml'):
                feed(p)
    src = repo / 'apps' / 'web' / 'src'
    if src.exists():
        for p in src.rglob('*'):
            if p.suffix in ('.ts', '.tsx'):
                feed(p)
    return sorted(chars)


INVENTORY = collect_inventory()
USE_INVENTORY = len(INVENTORY) >= 50
SUBSET_UNICODES = INVENTORY if USE_INVENTORY else UNICODES
AMIRI_SUBSET = [cp for cp in SUBSET_UNICODES if in_arabic_range(cp)]
AMIRI_SUBSET_BY = 'inventory-arabic' if USE_INVENTORY else 'blocks-arabic'

def sha(p: Path) -> str:
    return hashlib.sha256(p.read_bytes()).hexdigest()

def save(font: TTFont, dest: Path, flavor: str):
    font.flavor = flavor
    font.save(dest)

def make_subset(src: Path, unicodes=UNICODES):
    opts = subset.Options()
    # keep all shaping/positioning features needed for Persian + Latin; drop stylistic sets (ss01-ss08), numr/dnom (unused)
    opts.layout_features = ['ccmp', 'locl', 'isol', 'init', 'medi', 'fina', 'rlig', 'rclt', 'calt', 'liga', 'clig', 'rtlm',
                            'mark', 'mkmk', 'curs', 'kern', 'dist', 'pnum', 'tnum', 'lnum', 'onum']
    opts.name_IDs = ['*']
    opts.notdef_outline = True
    opts.glyph_names = False
    opts.hinting = False
    opts.legacy_kern = True
    opts.drop_tables += ['DSIG']
    f = TTFont(src)
    s = subset.Subsetter(opts)
    s.populate(unicodes=unicodes)
    s.subset(f)
    return f

manifest = {'generator': 'build-fonts.py', 'woff2': HAVE_WOFF2, 'families': {}}

def emit(family: str, files, subset_it: bool, unicodes=None, subset_by: str | None = None):
    entries = []
    subset_unicodes = SUBSET_UNICODES if unicodes is None else unicodes
    source_label = subset_by or ('inventory' if USE_INVENTORY else 'blocks')
    for ttf in files:
        stem = ttf.stem
        font = make_subset(ttf, subset_unicodes) if subset_it else TTFont(ttf)
        row = {'file': stem, 'source_sha256': sha(ttf), 'ttf_bytes': ttf.stat().st_size,
               'weight': TTFont(ttf)['OS/2'].usWeightClass, 'italic': 'Italic' in stem,
               'version': TTFont(ttf)['name'].getDebugName(5), 'subset': subset_it,
               'subset_by': source_label if subset_it else 'none'}
        if HAVE_WOFF2:
            d = WEB / f'{stem}.woff2'; save(font, d, 'woff2'); row['woff2_bytes'] = d.stat().st_size
        font = make_subset(ttf, subset_unicodes) if subset_it else TTFont(ttf)
        d = WEB / f'{stem}.woff'; save(font, d, 'woff'); row['woff_bytes'] = d.stat().st_size
        entries.append(row)
    manifest['families'][family] = entries

def emit_variable(family: str, files):
    """Variable-weight Latin faces (wght axis kept). Subset to LATIN_UNICODES; name kept (no Reserved Font Name)."""
    entries = []
    for ttf in files:
        stem = ttf.stem
        row = {'file': stem, 'source_sha256': sha(ttf), 'ttf_bytes': ttf.stat().st_size,
               'weight': 'variable', 'italic': 'Italic' in stem, 'axes': ['wght'],
               'version': TTFont(ttf)['name'].getDebugName(5), 'subset': True}
        if HAVE_WOFF2:
            f = make_subset(ttf, LATIN_UNICODES); d = WEB / f'{stem}.woff2'; save(f, d, 'woff2'); row['woff2_bytes'] = d.stat().st_size
        f = make_subset(ttf, LATIN_UNICODES); d = WEB / f'{stem}.woff'; save(f, d, 'woff'); row['woff_bytes'] = d.stat().st_size
        entries.append(row)
    manifest['families'][family] = entries

amiri = sorted((SRC / 'Amiri').glob('*.ttf'))
lateef_all = sorted((SRC / 'Lateef').glob('*.ttf'))
lateef_used = [p for p in lateef_all if any(w in p.stem for w in ('Regular', 'Medium', 'SemiBold', 'Bold')) and 'ExtraBold' not in p.stem]
gulzar = sorted((SRC / 'Gulzar').glob('*.ttf'))
ebg = sorted((SRC / 'EBGaramond').glob('*.ttf'))
corm = sorted((SRC / 'CormorantGaramond').glob('*.ttf'))
emit('Amiri', amiri, True, AMIRI_SUBSET, AMIRI_SUBSET_BY)
emit('Lateef', lateef_used, False)
emit('Gulzar', gulzar, True)
emit_variable('EB Garamond', ebg)
emit_variable('Cormorant Garamond', corm)

# ---------- fonts.css ----------
W = {'Regular': 400, 'Medium': 500, 'SemiBold': 600, 'Bold': 700}
def srcs(stem: str, folder: str) -> str:
    parts = []
    if HAVE_WOFF2:
        parts.append(f"url('./web/{stem}.woff2') format('woff2')")
    else:
        parts.append(f"url('./web/{stem}.woff') format('woff')")
        parts.append(f"url('./src/{folder}/{stem}.ttf') format('truetype')")
    return ',\n       '.join(parts)

# Claim only the Arabic-script blocks on the fallback faces. Without this the
# browser treats Amiri/Lateef as covering every character, so arrows (← →),
# dingbats (✦) and other punctuation missing from Gulzar trigger ~100 KB of
# useless Amiri downloads on Persian pages before falling through to Tahoma.
ARABIC_RANGE = 'U+0600-06FF, U+0750-077F, U+08A0-08FF, U+FB50-FDFF, U+FE70-FEFF, U+200C-200D'

css = ['/* PERSIANA fonts — GENERATED by packages/fonts/scripts/build-fonts.py. Do not edit.',
       '   Persian: Amiri (naskh reading) + Lateef (UI) + Gulzar (nastaliq display) — SIL OFL 1.1.',
       '   English: EB Garamond (reading text) + Cormorant Garamond (display), both variable (wght).',
       '   Paths are relative to this file; when copied to apps/web/public/fonts use the same folder layout. */', '']
for p in amiri:
    style = 'italic' if 'Italic' in p.stem else 'normal'
    wt = 700 if 'Bold' in p.stem else 400
    css += ['@font-face {', "  font-family: 'Amiri';", f'  font-style: {style};', f'  font-weight: {wt};',
            '  font-display: optional;', f'  unicode-range: {ARABIC_RANGE};', f'  src: {srcs(p.stem, "Amiri")};', '}', '']
css += ['/* Amiri Text = regular-weight-only alias for the scoped Persian description',
        '   typography. The works/kings/empires pages preload Amiri-Regular only; with a',
        '   single 400 face, bold inline labels synthesise weight from that preloaded file',
        '   instead of requesting the separate, non-preloaded Amiri-Bold. */',
        '@font-face {', "  font-family: 'Amiri Text';", '  font-style: normal;', '  font-weight: 400;',
        '  font-display: optional;', f'  unicode-range: {ARABIC_RANGE};',
        f'  src: {srcs("Amiri-Regular", "Amiri")};', '}', '']
css += ['/* Lateef is drawn smaller than Amiri at the same font-size (alef/lam height ratio ≈ 1.3).',
        "   'Lateef Persiana' is the same file with size-adjust so the two faces sit at one visual size.",
        '   Always reference the alias (--font-fa-ui), never plain Lateef beside Amiri. */']
for p in lateef_used:
    wt = next(v for k, v in W.items() if p.stem.endswith(k))
    css += ['@font-face {', "  font-family: 'Lateef Persiana';", '  font-style: normal;', f'  font-weight: {wt};',
            '  font-display: optional;', '  size-adjust: 130%;', f'  unicode-range: {ARABIC_RANGE};',
            f'  src: {srcs(p.stem, "Lateef")};', '}', '']
css += ['/* Gulzar = the nastaliq display face (Persian poetry / hero titles / body, --font-nastaliq).',
        '   Subset to the Persian + Latin set; kept in fonts.css so a single link starts its fetch.',
        '   font-display: optional: Gulzar is preloaded, so it still applies on first paint when it',
        '   arrives inside the ~100 ms block window; on very slow cold connections the metric-compatible',
        '   fallback stays for that visit instead of swapping late and reflowing the whole page (the',
        '   swap was causing 0.25+ CLS on Persian mobile /gallery/ and /explore/). */']
gulzar_css = []
for p in gulzar:
    gulzar_css += ['@font-face {', "  font-family: 'Gulzar';", '  font-style: normal;', '  font-weight: 400;',
                   '  font-display: optional;', f'  src: {srcs(p.stem, "Gulzar")};', '}', '']
css += gulzar_css
css += ['/* Latin book faces for the English locale: EB Garamond (body) + Cormorant Garamond (display).',
        '   Both variable wght; subset to the Latin set; swap so the intended faces always appear. */']
LATIN_RANGE = {'EB Garamond': '400 800', 'Cormorant Garamond': '300 700'}
LATIN_FOLDER = {'EB Garamond': 'EBGaramond', 'Cormorant Garamond': 'CormorantGaramond'}
for family, files in (('EB Garamond', ebg), ('Cormorant Garamond', corm)):
    for p in files:
        style = 'italic' if 'Italic' in p.stem else 'normal'
        css += ['@font-face {', f"  font-family: '{family}';", f'  font-style: {style};',
                f'  font-weight: {LATIN_RANGE[family]};', '  font-display: swap;',
                f'  src: {srcs(p.stem, LATIN_FOLDER[family])};', '}', '']
(ROOT / 'fonts.css').write_text('\n'.join(css), encoding='utf-8')

# The standalone nastaliq layer mirrors the same Gulzar face (same descriptors
# and URL, so it is a cache hit after fonts.css) and keeps docs/design gates that
# expect a self-hosted Nastaliq stylesheet working.
nastaliq = ['/* PERSIANA · Nastaliq layer (self-hosted, SIL OFL 1.1). GENERATED by build-fonts.py.',
            '   Gulzar is the project\'s Persian face (--font-fa-* stacks prefer it; Amiri/Lateef are',
            '   fallbacks). Mirrors the Gulzar face in fonts.css; safe to load before or after it. */'] + gulzar_css + [
            '/* --font-nastaliq prefers Gulzar → Noto Nastaliq Urdu → IranNastaliq → Amiri (maqams.css). */', '']
(ROOT / 'nastaliq.css').write_text('\n'.join(nastaliq), encoding='utf-8')

(ROOT / 'font-manifest.json').write_text(json.dumps(manifest, indent=2, ensure_ascii=False), encoding='utf-8')
tot = sum(r.get('woff2_bytes', r['woff_bytes']) for fam in manifest['families'].values() for r in fam)
print(f"fonts built (woff2={'yes' if HAVE_WOFF2 else 'no: install brotli for smaller files'}); total web bytes (all faces): {tot}")
print(f"subset unicodes: {'site inventory' if USE_INVENTORY else 'blocks'} ({len(SUBSET_UNICODES)} codepoints; Amiri Arabic-range: {len(AMIRI_SUBSET)})")
for fam, rows in manifest['families'].items():
    for r in rows:
        print(f"  {r['file']:<22} ttf {r['ttf_bytes']:>7}  woff {r['woff_bytes']:>7}" + (f"  woff2 {r['woff2_bytes']:>7}" if 'woff2_bytes' in r else ''))
