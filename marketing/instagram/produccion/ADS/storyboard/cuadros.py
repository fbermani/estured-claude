"""Cuadros del storyboard del anuncio A: (composición, frame global, nombre). Inicios de planosA(): 0, 180, 285, 400, 495, 610, 730 (total 845 = 28,2 s)."""
import json
INI = {"1": 0, "2": 180, "3": 285, "4": 400, "5": 495, "6": 610, "7": 730}
CUADROS = [
    ("ADS-A-guia-porvos", 0, "G1-f0"), ("ADS-A-guia-pagar", 0, "G2-f0"), ("ADS-A-guia-viajar", 0, "G3-f0"),
    ("ADS-A-guia-porvos", 110, "1"),
    ("ADS-A-guia-porvos", INI["2"] + 80, "2"),
    ("ADS-A-guia-porvos", INI["3"] + 90, "3"),
    ("ADS-A-guia-porvos", INI["4"] + 80, "4"),
    ("ADS-A-guia-porvos", INI["5"] + 85, "5"),
    ("ADS-A-guia-porvos", INI["6"] + 100, "6"),
    ("ADS-A-guia-porvos", INI["7"] + 80, "7"),
]
if __name__ == "__main__":
    print(json.dumps([list(c) for c in CUADROS]))
