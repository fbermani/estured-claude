"""Prepara las capturas del reel P10: recorta ../capturas (staging, 2026-12-01) y las copia a video/public/hl/p10. Sin montos, contadores ni cupo."""
from PIL import Image
import os, shutil

HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "../capturas")
DST = os.path.abspath(os.path.join(HERE, "../../../../../video/public/hl/p10"))
os.makedirs(DST, exist_ok=True)

def copiar(origen, destino, caja=None):
    im = Image.open(os.path.join(SRC, origen))
    if caja:
        im = im.crop(caja)
    im.save(os.path.join(DST, destino))
    print(destino, im.size)

# 1.1: «Cuádruples mixtas» de Río de la Plata, sin el precio ni la etiqueta de arriba. «Completa» y «Disponible» (nada se guardó).
DISP = (880, 880, 2515, 1285)
copiar("disp-completa.png", "disp-completa.png", DISP)
copiar("disp-disponible.png", "disp-disponible.png", DISP)
# 2.1: panel «Lista de espera» de la ficha de Núñez Río, sin fotos ni precios. Vacío y con «marzo 2027» (nada se envió).
copiar("panel-vacio.png", "panel-vacio.png")
copiar("panel-mes.png", "panel-mes.png")
# 2.2 y 3.1: pestañas y tabla de la lista (estados positivos). 3.1 con tres casillas y la barra «Avisar a 3».
LISTA = (560, 400, 2840, 2400)
copiar("lista-todos.png", "lista-todos.png", LISTA)
copiar("lista-avisar-3.png", "lista-avisar-3.png", LISTA)
# 3.2: pestaña «Decidieron esperar».
copiar("lista-decidieron.png", "lista-decidieron.png", (560, 400, 2840, 1400))
