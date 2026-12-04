"""Genera las piezas ligeras de la intro a partir de assets/img/casita.jpg (la foto original, no se toca):
   casita-marco.webp  la fachada con un hueco transparente donde están las puertas de vidrio
   puerta-izq.jpg / puerta-der.jpg  las dos hojas de vidrio, recortadas de la misma foto
Uso:  python3 tools/make-casita.py      (necesita Pillow)
Las cotas (en píxeles de la foto de 1177 x 825) deben coincidir con css/scene.css y js/intro.js."""
from PIL import Image, ImageDraw, ImageEnhance
L, M, R, T, B = 437, 629, 819, 310, 700
im = Image.open("assets/img/casita.jpg").convert("RGB")
# Pequeño ajuste de color para que la casita se vea más cálida y con más cuerpo (misma foto, sin añadir nada)
im = ImageEnhance.Contrast(im).enhance(1.07)
im = ImageEnhance.Color(im).enhance(1.10)
r, g, b = im.split()
im = Image.merge("RGB", (r.point(lambda v: min(255, int(v * 1.025))), g, b.point(lambda v: int(v * 0.975))))
im.crop((L, T, M, B)).save("assets/img/puerta-izq.jpg", quality=88, optimize=True)
im.crop((M, T, R, B)).save("assets/img/puerta-der.jpg", quality=88, optimize=True)
marco = im.convert("RGBA")
hole = Image.new("L", im.size, 255)
ImageDraw.Draw(hole).rectangle((L + 1, T + 1, R - 2, B - 2), fill=0)   # 1 px menos: las hojas lo solapan
marco.putalpha(hole)
marco.save("assets/img/casita-marco.webp", quality=86, method=6)
