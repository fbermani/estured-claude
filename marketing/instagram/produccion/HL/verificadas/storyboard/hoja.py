"""Hoja de contactos del storyboard «Verificadas»: cada cuadro con su número, la voz, el texto en pantalla y el apoyo (leídos de ../GUION_v1.md §3)."""
from PIL import Image, ImageDraw, ImageFont
import os
from cuadros import CUADROS as _C, DUR
CUADROS = [(p, f, n) for h, p, f, n in _C]

HERE = os.path.dirname(os.path.abspath(__file__))
F = lambda s, b=False: ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", s, index=1 if b else 0)

datos = {}
guion = open(os.path.join(HERE, "../GUION_v1.md"), encoding="utf-8").read().split("## Relato")[1].split("## Voces")[0]
for fila in guion.splitlines():
    c = [x.strip() for x in fila.strip().strip("|").split("|")]
    if len(c) == 5 and c[0] in DUR:
        datos[c[0]] = c[1:4]
assert set(datos) == set(DUR), "Faltan líneas del guion"

TW, TH, M, COLS, TX = 360, 640, 22, 4, 200
rows = (len(CUADROS) + COLS - 1) // COLS
W = COLS * (TW + M) + M
H = rows * (TH + TX + M) + M + 70
s = Image.new("RGB", (W, H), (22, 30, 26))
d = ImageDraw.Draw(s)
seg = f"{sum(DUR.values()) / 30:.1f}".replace(".", ",")
d.text((M, 20), f"HL · «Verificadas» · storyboard (sin voz ni música) · 1080×1920 · ~{seg} s", font=F(30, True), fill=(250, 246, 236))

def wrap(t, f, w):
    out, cur = [], ""
    for p in t.split():
        if d.textlength((cur + " " + p).strip(), font=f) <= w:
            cur = (cur + " " + p).strip()
        else:
            out.append(cur)
            cur = p
    return out + [cur]

for i, (k, _, n) in enumerate(CUADROS):
    r, c = divmod(i, COLS)
    x = M + c * (TW + M)
    y = 70 + M + r * (TH + TX + M)
    s.paste(Image.open(os.path.join(HERE, "f", n + ".jpg")).convert("RGB").resize((TW, TH)), (x, y))
    voz, txt, apoyo = datos[k]
    d.text((x, y + TH + 8), n, font=F(24, True), fill=(233, 184, 75))
    yy = y + TH + 40
    for etiqueta, valor, fuente, color in [("Voz: ", voz, F(17), (215, 225, 218)), ("Pantalla: ", txt, F(17, True), (250, 246, 236)), ("Apoyo: ", apoyo, F(16), (170, 190, 178))]:
        for ln in wrap(etiqueta + valor, fuente, TW):
            d.text((x, yy), ln, font=fuente, fill=color)
            yy += 21
    assert yy <= y + TH + TX + M, f"Texto desbordado en {n}"
s.save(os.path.join(HERE, "storyboard.png"))
print(s.size)
