"""Prepara las capturas del reel P6: recorta capturas de CAP y P5 y las copia a video/public/hl/p6. Sin montos ni contadores de resultados."""
from PIL import Image
import os, shutil

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
CAP = os.path.join(HERE, "../../CAP/export")
P5 = os.path.join(HERE, "../../P5/capturas")
DST = os.path.abspath(os.path.join(HERE, "../../../../../video/public/hl/p6"))
os.makedirs(DST, exist_ok=True)

def copiar(origen, destino, caja=None):
    im = Image.open(origen)
    if caja:
        im = im.crop(caja)
    if destino.endswith(".jpg"):
        im.convert("RGB").save(os.path.join(DST, destino), quality=92)
    else:
        im.save(os.path.join(DST, destino))
    print(destino, im.size)

# 2.1 «Vivir acá»: galería y servicios, sin la columna de precios
copiar(os.path.join(P5, "ficha-escritorio.png"), "vivir.png", (300, 2360, 1780, 3640))
# 2.2 preguntas: cerradas y con «¿Hay toque de queda?» abierta (mismas que P5)
copiar(os.path.join(P5, "r-preguntas-1.png"), "preguntas-1.png")
copiar(os.path.join(P5, "r-preguntas-2.png"), "preguntas-2.png")
# 3.1 vista previa del link, sin la franja de montos (igual que P3, diapositiva 4)
copiar(os.path.join(CAP, "K18-vista-previa-link.jpg"), "link.jpg", (0, 198, 1200, 600))
# 3.2 solicitudes: tarjeta de Camila y detalle hasta la fecha de ingreso (sin tarifa)
k15 = os.path.join(CAP, "K15-solicitud-positiva-escritorio.png")
copiar(k15, "sol-camila.png", (592, 726, 1264, 946))
copiar(k15, "sol-detalle.png", (1322, 436, 2800, 1108))
# 4.0 panel de la residencia
copiar(os.path.join(CAP, "K14-panel-escritorio.png"), "panel.png")
# 4.1 y 2.2: hero y sello de P5. Al hero se le tapa la fila de precio («desde USD…», «≈ ARS…») y la línea de arriba
shutil.copy(os.path.join(DST, "../p5", "sello.png"), os.path.join(DST, "sello.png"))
hero = Image.open(os.path.join(DST, "../p5", "hero.jpg")).convert("RGB")
# Relleno por fila: degradé entre el color justo a la izquierda (x=192) y a la derecha (x=1310) del parche
x0, x1, y0, y1 = 196, 1306, 1952, 2102
px = hero.load()
for y in range(y0, y1):
    a, b = px[x0 - 4, y], px[x1 + 4, y]
    for x in range(x0, x1):
        t = (x - x0) / (x1 - x0)
        px[x, y] = tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))
hero.save(os.path.join(DST, "hero.jpg"), quality=92)
print("hero.jpg (de p5, sin precio)")
