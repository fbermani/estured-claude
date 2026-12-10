"""Hoja de storyboard R2 v2 «¿Cómo sabés que existe?» (9 cuadros, 3x3). Capturas: ficha demo video/public/hl/c14-ficha.png."""
from PIL import Image, ImageDraw, ImageFont
import os
HERE = os.path.dirname(os.path.abspath(__file__))
ficha = Image.open(os.path.join(HERE, "../../../../../video/public/hl/c14-ficha.png")).convert("RGB")
F = lambda s, b=False: ImageFont.truetype("/System/Library/Fonts/HelveticaNeue.ttc", s, index=1 if b else 0)
TW, TH, M = 360, 640, 20
NAVY, GREEN, CREAM, ORANGE, GOLD, INK = (24,30,38), (30,72,58), (250,246,236), (214,92,40), (233,184,75), (30,40,34)
def wrap(d, t, f, w):
    out, cur = [], ""
    for p in t.split():
        if d.textlength(cur + " " + p, font=f) > w and cur: out.append(cur); cur = p
        else: cur = (cur + " " + p).strip()
    return out + [cur]
def crop(y0, y1):
    c = ficha.crop((330, y0, 1760, y1)); w = TW - 30
    return c.resize((w, int(c.height * w / c.width)))
P = [
 ("1 · 0–2,5 s", "Gancho", "Reservás un lugar que nunca viste.", NAVY, "phone", "23:12, celular con anuncio genérico y botón «Reservar»"),
 ("2 · 2,5–5 s", "Duda", "¿Cómo sabés que existe?", NAVY, "phone?", "La foto se pixela, aparecen «?», corte seco"),
 ("3 · 5–9,5 s", "Verificación", "Verificada en persona", GREEN, "sello", "Sello grande; la voz dice tres cosas y aparece un sellito chico con cada una"),
 ("4a · 9,5–11 s", "Ficha: vivir acá", "Cómo es y fotos", CREAM, (2500, 3350), "Recorrido rápido, corte seco"),
 ("4b · 11–12,5 s", "Ficha: qué incluye", "Qué incluye y qué se paga aparte", CREAM, (6500, 7500), "Tapar los montos (sin precios)"),
 ("4c · 12,5–14 s", "Ficha: reglas", "Reglas de la casa", CREAM, (12600, 13400), "Recorrido rápido"),
 ("4d · 14–15 s", "Ficha: dónde está", "Dónde está", CREAM, (13500, 14500), "Recorrido rápido; mapa de la demo"),
 ("5 · 15–18 s", "Seguimiento", "Cada paso de tu solicitud, a la vista", CREAM, "timeline", "Captura del seguimiento de la solicitud en staging (pendiente de capturar)"),
 ("6 · 18–21 s", "Cierre", "Elegí sabiendo. Creá tu cuenta y sumate ya.", ORANGE, None, "Logo; vuelve a la noche del cuadro 1"),
]
W, H = 3*(TW+M)+M, 3*(TH+110+M)+M+60
s = Image.new("RGB", (W, H), (22,30,26)); d = ImageDraw.Draw(s)
d.text((M,16), "storyboard R2 v2 · gancho A", font=F(28,True), fill=CREAM)
def phone(x, y, q):
    d.rounded_rectangle((x+70,y+250,x+TW-70,y+TH-40), 28, outline=(120,130,140), width=4, fill=(40,48,58))
    d.rectangle((x+90,y+290,x+TW-90,y+420), fill=(60,66,74) if q else (90,100,110))
    d.text((x+95,y+430), "Habitación luminosa", font=F(20,True), fill=(230,235,240))
    d.text((x+95,y+458), "Cerca de todo", font=F(16), fill=(170,180,190))
    d.rounded_rectangle((x+95,y+500,x+TW-95,y+545), 22, fill=ORANGE); d.text((x+TW//2-40,y+510), "Reservar", font=F(22,True), fill=(255,255,255))
    d.text((x+TW//2-30,y+262), "23:12", font=F(16), fill=(170,180,190))
    if q: d.text((x+TW//2-18,y+330), "?", font=F(90,True), fill=GOLD)
for i,(t,k,txt,bg,v,note) in enumerate(P):
    r,c = divmod(i,3); x = M+c*(TW+M); y = 60+M+r*(TH+110+M)
    d.rectangle((x,y,x+TW,y+TH), fill=bg); dark = sum(bg) < 450
    ty = y+50
    for ln in wrap(d, txt, F(32,True), TW-50):
        d.text((x+25,ty), ln, font=F(32,True), fill=CREAM if dark else INK); ty += 42
    if v == "phone": phone(x,y,False)
    elif v == "phone?": phone(x,y,True)
    elif v == "sello":
        d.ellipse((x+TW//2-55,y+240,x+TW//2+55,y+350), outline=GOLD, width=6)
        d.line((x+TW//2-28,y+296,x+TW//2-6,y+320,x+TW//2+30,y+272), fill=GOLD, width=9)
        for j,l in enumerate(["Identidad del responsable","Dirección","Las fotos coinciden"]):
            yy = y+390+j*60
            d.ellipse((x+30,yy,x+64,yy+34), outline=GOLD, width=4); d.line((x+38,yy+18,x+45,yy+26,x+57,yy+9), fill=GOLD, width=4)
            d.text((x+78,yy+4), l, font=F(22,True), fill=CREAM)
    elif v == "timeline":
        for j,l in enumerate(["Solicitud enviada","La residencia la revisa","Confirmación","Pago y reserva"]):
            yy = y+260+j*70; d.ellipse((x+40,yy,x+68,yy+28), fill=(30,72,58))
            if j<3: d.line((x+54,yy+28,x+54,yy+70), fill=(150,170,160), width=3)
            d.text((x+86,yy+2), l, font=F(20,True), fill=INK)
    elif isinstance(v,tuple):
        im = crop(*v); s.paste(im,(x+15,y+190))
    d.text((x,y+TH+8), t+" · "+k, font=F(21,True), fill=GOLD)
    for j,ln in enumerate(wrap(d, note, F(16), TW)[:3]): d.text((x,y+TH+38+j*21), ln, font=F(16), fill=(215,225,218))
s.save(os.path.join(HERE,"storyboard.png")); print(s.size)
