"""Recortes propios del anuncio A (desde la raíz del repo): python3 marketing/instagram/produccion/ADS/storyboard/prep-ads.py
aparte.png: bloque «Se paga aparte» de HL Costos, cortado antes de «A EstuRed» (el video no muestra el fee)."""
from PIL import Image
import os
os.makedirs("video/public/hl/ads", exist_ok=True)
Image.open("video/public/hl/costos/e-aparte.png").crop((0, 0, 1035, 1150)).save("video/public/hl/ads/aparte.png")
print("video/public/hl/ads/aparte.png")
