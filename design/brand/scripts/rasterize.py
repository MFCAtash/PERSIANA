"""Rasterize favicon / app-icon PNGs and favicon.ico from favicon/_src/*.svg (Playwright + Pillow).
Run from design/brand:  python3 scripts/rasterize.py
Deterministic: no fonts involved (glyph is pure geometry)."""
import io, pathlib
from playwright.sync_api import sync_playwright
from PIL import Image

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / "favicon" / "_src"
OUT = ROOT / "favicon"
JOBS = [  # (source svg, output name, size)
    ("tile-rounded.svg", "favicon-16.png", 16), ("tile-rounded.svg", "favicon-32.png", 32), ("tile-rounded.svg", "favicon-48.png", 48),
    ("tile-full.svg", "apple-touch-icon.png", 180),
    ("tile-full.svg", "icon-192.png", 192), ("tile-full.svg", "icon-512.png", 512),
    ("tile-maskable.svg", "icon-maskable-512.png", 512),
]
with sync_playwright() as p:
    b = p.chromium.launch()
    for src, name, size in JOBS:
        svg = (SRC / src).read_text()
        pg = b.new_page(viewport={"width": size, "height": size}, device_scale_factor=1)
        pg.set_content(f'<body style="margin:0;background:transparent"><img src="data:image/svg+xml;utf8,{__import__("urllib.parse").parse.quote(svg)}" width="{size}" height="{size}" style="display:block"></body>')
        pg.wait_for_timeout(150)
        png = pg.screenshot(omit_background=True, clip={"x": 0, "y": 0, "width": size, "height": size})
        (OUT / name).write_bytes(png)
        pg.close()
    b.close()
imgs = [Image.open(OUT / n).convert("RGBA") for n in ("favicon-16.png", "favicon-32.png", "favicon-48.png")]
imgs[2].save(OUT / "favicon.ico", format="ICO", sizes=[(16, 16), (32, 32), (48, 48)], append_images=imgs[:2])
print("rasterized", [j[1] for j in JOBS], "+ favicon.ico")
