"""Hoja de contactos del storyboard del anuncio A: cuadro, voz, texto en pantalla y apoyo (leídos de ../guion.md).
Rojo: zonas que Meta tapa en Reels (texto entre y=270 y y=1250). Línea blanca: límite de capturas (y=1420)."""
from PIL import Image, ImageDraw, ImageFont
import os
from cuadros import CUADROS

HERE = os.path.dirname(os.path.abspath(__file__))
F = lambda s, b=False: ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", s, index=1 if b else 0)
g = open(os.path.join(HERE, "../guion.md"), encoding="utf-8").read().split("## Carrusel B")[0]
datos = {}
for fila in g.splitlines():
    c = [x.strip() for x in fila.strip().strip("|").split("|")]
    if len(c) == 5 and c[0] in "1234567" and c[0]:
        datos[c[0]] = c[1:4]
    if len(c) == 3 and c[0].startswith("G"):
        datos[c[0][:2]] = [c[1], c[1], c[2]]
TW, TH, M, COLS, TX = 300, 533, 20, 5, 170
rows = (len(CUADROS) + COLS - 1) // COLS
s = Image.new("RGB", (COLS * (TW + M) + M, rows * (TH + TX + M) + M + 70), (22, 30, 26))
d = ImageDraw.Draw(s)
d.text((M, 20), "Meta Ads · anuncio A · storyboard (sin voz ni música) · 1080×1920 · ~28 s · rojo = 14 % arriba y 35 % abajo que tapa Meta", font=F(26, True), fill=(250, 246, 236))
def wrap(t, f, w):
    out, cur = [], ""
    for p in t.split():
        if d.textlength((cur + " " + p).strip(), font=f) <= w: cur = (cur + " " + p).strip()
        else: out.append(cur); cur = p
    return out + [cur]
for i, (_, _, n) in enumerate(CUADROS):
    r, c = divmod(i, COLS)
    x, y = M + c * (TW + M), 70 + M + r * (TH + TX + M)
    s.paste(Image.open(os.path.join(HERE, "f", n + ".jpg")).convert("RGB").resize((TW, TH)), (x, y))
    k = n[:2] if n.startswith("G") else n
    voz, txt, apoyo = datos[k]
    titulo = {"G1": "G1 · frame 0 · recomendado", "G2": "G2 · frame 0", "G3": "G3 · frame 0"}.get(k, f"Plano {n}")
    d.text((x, y + TH + 8), titulo, font=F(20, True), fill=(233, 184, 75))
    yy = y + TH + 36
    filas = [("Voz: ", voz, F(16), (215, 225, 218))] if k.startswith("G") else [("Voz: ", voz, F(16), (215, 225, 218)), ("Pantalla: ", txt, F(16, True), (250, 246, 236)), ("Apoyo: ", apoyo, F(15), (170, 190, 178))]
    if k.startswith("G"): filas.append(("Se ve: ", apoyo, F(15), (170, 190, 178)))
    for et, val, fu, co in filas:
        for ln in wrap(et + val, fu, TW):
            d.text((x, yy), ln, font=fu, fill=co); yy += 20
    assert yy <= y + TH + TX + M, n
s.save(os.path.join(HERE, "storyboard.png"))
print(s.size)
