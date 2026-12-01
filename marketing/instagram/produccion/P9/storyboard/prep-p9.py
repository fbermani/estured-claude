"""Prepara las capturas del reel P9: recorta ../capturas (staging, 2026-12-01) y K01 de CAP, y las copia a video/public/hl/p9. Sin contadores ni cupo."""
from PIL import Image
import os

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "../capturas")
CAP = os.path.join(HERE, "../../CAP/export")
DST = os.path.abspath(os.path.join(HERE, "../../../../../video/public/hl/p9"))
os.makedirs(DST, exist_ok=True)

def copiar(origen, destino, caja):
    im = Image.open(origen).crop(caja)
    im.save(os.path.join(DST, destino))
    print(destino, im.size)

# K12: el popup «Completá tu perfil» entero (formulario + tarjetas en vivo), en cuatro estados. Nada se guardó.
MODAL = (255, 340, 2625, 1660)
for n in ["k12-medio", "k12-lleno", "k12-sin-habitos", "k12-comunidad-off"]:
    copiar(os.path.join(SRC, n + ".png"), n + ".png", MODAL)
# 1.2: tarjeta «Así te van a ver» de Joaquín, sola
copiar(os.path.join(SRC, "k12-lleno.png"), "tarjeta-joaquin.png", (2075, 440, 2585, 818))
# 3.1: carrusel «Así vas a ver a tus posibles compañeros» del popup (K01, 2026-11-27)
copiar(os.path.join(CAP, "K01-popup-escritorio.png"), "carrusel.png", (480, 1172, 1678, 1547))
# 3.2: habitaciones individuales de Residencia Norte con residentes (sin el panel de cifras)
copiar(os.path.join(SRC, "k07-comunidad.png"), "comunidad.png", (336, 1780, 2544, 2560))
