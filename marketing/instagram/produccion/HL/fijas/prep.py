"""Prepara capturas para las historias fijas HL: tapa los «N guías» de K13 y arma la tarjeta familiar sin chips de contador."""
from PIL import Image
E = "../../CAP/export/"
# K13: tapar «2 guías» / «1 guía» con el color de la tarjeta
k = Image.open(E + "K13-guias-celular.png").convert("RGB")
for (x0, y0, x1, y1, sx) in [(95, 1620, 240, 1690, 540), (650, 1675, 800, 1745, 1090), (95, 2130, 220, 2200, 540), (650, 2080, 780, 2150, 1090)]:
    c = k.getpixel((sx, y0 + 30))
    k.paste(c, (x0, y0, x1, y1))
k.save("cap/k13-limpia.png")
# K11 panel: tarjeta «Tu espacio de familiar» sin los chips de conteo (se quitan filas 825–1060)
p = Image.open(E + "K11-panel-familiar-celular.png").convert("RGB")
top = p.crop((40, 310, 1130, 825)); bot = p.crop((40, 1060, 1130, 1400))
out = Image.new("RGB", (1090, top.height + bot.height)); out.paste(top, (0, 0)); out.paste(bot, (0, top.height)); out.save("cap/k11-tarjeta.png")
print(out.size, "K11 solicitudes bg", p.getpixel((300, 1900)), p.getpixel((140, 1950)))
