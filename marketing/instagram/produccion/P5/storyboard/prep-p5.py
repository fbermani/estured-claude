"""Prepara las capturas del reel P5: recorta y copia a video/public/hl/p5. Correr después de cap-p5.mjs (trabajos «r-*» y «bloques»)."""
from PIL import Image
import os

Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "../capturas")
DST = os.path.abspath(os.path.join(HERE, "../../../../../video/public/hl/p5"))
os.makedirs(DST, exist_ok=True)

def copiar(origen, destino, caja=None):
    im = Image.open(os.path.join(SRC, origen))
    if caja:
        im = im.crop(caja)
    if destino.endswith(".jpg"):
        im.convert("RGB").save(os.path.join(DST, destino), quality=92)
    else:
        im.save(os.path.join(DST, destino))
    print(destino, im.size)

copiar("r-hero-sin-sello.png", "hero.jpg", (0, 270, 3600, 2520))  # sin «Elegir habitación»
copiar("r-sello.png", "sello.png")
copiar("r-verificada.png", "verif-sello.png", (0, 8, 330, 375))
copiar("r-verificada.png", "verif-texto.png", (345, 8, 1218, 375))
copiar("r-mapa-tarjeta.png", "mapa.png", (0, 0, 1404, 1305))  # sin la nota de distancias
copiar("r-foto-mesas.png", "foto.jpg")
copiar("r-hab-1.png", "hab-1.png")
copiar("r-hab-2.png", "hab-2.png", (0, 495, 780, 1023))  # sin la foto: no es de stock
copiar("r-hab-3.png", "hab-3.png", (0, 495, 780, 1023))
copiar("reglas.png", "reglas.png", (0, 0, 1344, 1130))  # sin los botones de reglamento
copiar("r-preguntas-1.png", "preguntas-1.png")
copiar("r-preguntas-2.png", "preguntas-2.png")
copiar("r-nosotros-h1.png", "nosotros-h1.png")
copiar("r-renueva.png", "renueva.png")
copiar("r-reserva.png", "reserva.png")  # cierre de la ficha: línea gratis + CTA, sin hacer clic
copiar("r-soporte-boton.png", "soporte-boton.png")
copiar("r-soporte-form.png", "soporte-form.png")  # sin el aviso de alcance ni el selector de archivos
