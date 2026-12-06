"""Recortes propios del anuncio A (desde la raíz del repo): python3 marketing/instagram/produccion/ADS/storyboard/prep-ads.py
aparte.png: bloque «Se paga aparte» de HL Costos, cortado antes de «A EstuRed» (el video no muestra el fee)."""
from PIL import Image
import os
os.makedirs("video/public/hl/ads", exist_ok=True)
Image.open("video/public/hl/costos/e-aparte.png").crop((0, 0, 1035, 1150)).save("video/public/hl/ads/aparte.png")
print("video/public/hl/ads/aparte.png")
# comprobante.png: cabecera del Comprobante de Reserva Confirmada (K10, Residencia Norte demo) con las tres primeras filas; sin las filas del fee.
# comprobante-qr.png: bloque del QR de verificación, sin el botón «Descargar PDF».
_k10 = Image.open("marketing/instagram/produccion/CAP/export/K10-comprobante-escritorio-completa.png")
_k10.crop((1030, 90, 2370, 640)).save("video/public/hl/ads/comprobante.png")
_k10.crop((1080, 1795, 1990, 2075)).save("video/public/hl/ads/comprobante-qr.png")
print("video/public/hl/ads/comprobante.png")
