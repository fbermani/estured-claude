"""Hoja de contactos del storyboard P4: cada cuadro con su número, la voz y el texto en pantalla."""
from PIL import Image, ImageDraw, ImageFont
import os
HERE = os.path.dirname(os.path.abspath(__file__))
F = lambda s, b=False: ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", s, index=1 if b else 0)
L = {
 "1": ("1.1", "¿Buscás residencia cerca de tu facultad?", "¿Cerca de tu facu?"),
 "2": ("1.2", "Elegís tu universidad,", "Universidad cercana"),
 "3": ("1.3", "sumás barrio y presupuesto mensual,", "Barrio y presupuesto"),
 "4": ("1.4", "y el tipo de habitación y los servicios que querés.", "Habitación y servicios"),
 "5": ("2.1", "En el mapa ves cuáles te quedan cerca.", "En el mapa"),
 "6": ("2.2", "Y en cada ficha, fotos, habitaciones y reglas, antes de viajar.", "antes de viajar"),
 "7": ("2.3", "Elegís, reservás y listo.", "Elegís · Reservás · Listo"),
 "8": ("3.1", "Creá tu cuenta y sumate ya.", "Creá tu cuenta y sumate ya"),
}
frames = [('1.1','1.1'),('1.2','1.2'),('1.3','1.3'),('1.4','1.4'),('2.1','2.1'),('2.2','2.2'),('2.3a','2.3'),('2.3b','2.3'),('2.3c','2.3'),('3.1','3.1')]
datos = {v[0]: v for v in L.values()}
TW, TH, M, COLS = 324, 576, 18, 5
tx = 118
rows = (len(frames) + COLS - 1) // COLS
W = COLS * (TW + M) + M; H = rows * (TH + tx + M) + M + 70
s = Image.new("RGB", (W, H), (22, 30, 26)); d = ImageDraw.Draw(s)
d.text((M, 18), "P4 · Reel «Filtros» · storyboard (sin voz ni música) · 1080×1920 · 26,7 s", font=F(30, True), fill=(250, 246, 236))
def wrap(t, f, w):
    out, cur = [], ""
    for p in t.split():
        if d.textlength((cur + " " + p).strip(), font=f) <= w: cur = (cur + " " + p).strip()
        else: out.append(cur); cur = p
    return out + [cur]
for i, (n, k) in enumerate(frames):
    r, c = divmod(i, COLS)
    x = M + c * (TW + M); y = 70 + M + r * (TH + tx + M)
    im = Image.open(os.path.join(HERE, "f", n + ".jpg")).convert("RGB").resize((TW, TH))
    s.paste(im, (x, y))
    base = k.split()[0]; _, voz, txt = datos[base]
    d.text((x, y + TH + 6), k, font=F(24, True), fill=(233, 184, 75))
    yy = y + TH + 36
    for ln in wrap("Voz: " + voz, F(16), TW)[:3]: d.text((x, yy), ln, font=F(16), fill=(215, 225, 218)); yy += 20
    for ln in wrap("Pantalla: " + txt, F(16, True), TW)[:2]: d.text((x, yy), ln, font=F(16, True), fill=(250, 246, 236)); yy += 20
s.save(os.path.join(HERE, "storyboard.png")); print(s.size)
