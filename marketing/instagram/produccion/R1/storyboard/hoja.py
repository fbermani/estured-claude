"""Hoja de contactos del storyboard R1 v2 «Ruleta de roomies» (10 cuadros clave, 5 columnas).
Cuadros: correr desde video/ → node ../marketing/instagram/produccion/R1/storyboard/stills-r1.cjs <f/> '[["R1-pausa",frame,"01"],...]'
"""
from PIL import Image, ImageDraw, ImageFont
import os
HERE = os.path.dirname(os.path.abspath(__file__))
F = lambda s, b=False: ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", s, index=1 if b else 0)
C = [
    ("01", "1 · 2,0 s", "Ruleta: las cuatro camas frenan"),
    ("02", "2 · 3,7 s", "Cada cama cambia sola"),
    ("03", "3 · 5,1 s", "Freno en seco + golpe"),
    ("04", "3 · 6,3 s", "Apagón: ¿Te mudás a ciegas?"),
    ("05", "4 · 7,1 s", "Giro 3D del cuarto"),
    ("06", "4 · 8,5 s", "El dorso: cuatro camas con «?»"),
    ("07", "4 · 10,0 s", "Cada «?» se revela: perfil real"),
    ("08", "4 · 13,1 s", "Cuarto completo (2,5 s)"),
    ("09", "5 · 16,8 s", "Cierre + logo; vuelve al inicio"),
]
COLS, TW, TH, M = 5, 324, 576, 18
ROWS = (len(C) + COLS - 1) // COLS
W, H = COLS * (TW + M) + M, ROWS * (TH + 80 + M) + M + 60
s = Image.new("RGB", (W, H), (22, 30, 26)); d = ImageDraw.Draw(s)
d.text((M, 16), "storyboard", font=F(28, True), fill=(250, 246, 236))
for i, (n, t, v) in enumerate(C):
    r, c = divmod(i, COLS); x = M + c * (TW + M); y = 60 + M + r * (TH + 80 + M)
    s.paste(Image.open(os.path.join(HERE, "f", n + ".jpg")).convert("RGB").resize((TW, TH)), (x, y))
    d.text((x, y + TH + 8), t, font=F(22, True), fill=(233, 184, 75))
    d.text((x, y + TH + 40), v, font=F(17), fill=(215, 225, 218))
s.save(os.path.join(HERE, "storyboard.png")); print(s.size)
