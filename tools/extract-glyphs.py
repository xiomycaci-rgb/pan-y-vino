#!/usr/bin/env python3
"""
Una sola vez: convierte las letras del logotipo en contornos vectoriales (tools/lockup.json).
Fuente: Big Shoulders Display Bold (SIL Open Font License) — @fontsource/big-shoulders-display.
Cada letra se normaliza: ancho de tinta = 1, alto de mayúscula = 48 (baseline en y = 48).
Uso:  python3 tools/extract-glyphs.py ruta/a/big-shoulders-display-latin-700-normal.woff
"""
import json, sys
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

CAP = 48.0
src = sys.argv[1]
font = TTFont(src)
gs = font.getGlyphSet()
cmap = font.getBestCmap()

def bounds(name):
    bp = BoundsPen(gs); gs[name].draw(bp); return bp.bounds

cap_h = bounds(cmap[ord("H")])[3]
s = CAP / cap_h
fmt = lambda v: ("%.4f" % v).rstrip("0").rstrip(".")

out = {"cap": CAP, "glyphs": {}}
for ch in "PERUVIANTML":
    name = cmap[ord(ch)]
    x0, y0, x1, y1 = bounds(name)
    bw = x1 - x0
    pen = SVGPathPen(gs, ntos=fmt)
    tp = TransformPen(pen, (1 / bw, 0, 0, -s, -x0 / bw, CAP))
    gs[name].draw(tp)
    out["glyphs"][ch] = {"w": round(bw * s, 3), "d": pen.getCommands()}
    print(ch, "ancho natural", round(bw * s, 2))

json.dump(out, open("tools/lockup.json", "w"), separators=(",", ":"))
print("ok -> tools/lockup.json")
