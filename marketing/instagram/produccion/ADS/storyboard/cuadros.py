"""Cuadros del storyboard del anuncio A: (composición, frame global, nombre). Inicios de planosA(): 0, 84, 210, 342, 477, 582, 687."""
import json
INI = {"1": 0, "2": 84, "3": 210, "4": 342, "5": 477, "6": 582, "7": 687}
CUADROS = [
    ("ADS-A-guia-estudiantes", 0, "G1-f0"), ("ADS-A-guia-fotos", 0, "G2-f0"), ("ADS-A-guia-viajar", 0, "G3-f0"),
    ("ADS-A-guia-estudiantes", 60, "1"),
    ("ADS-A-guia-estudiantes", INI["2"] + 96, "2"),
    ("ADS-A-guia-estudiantes", INI["3"] + 100, "3"),
    ("ADS-A-guia-estudiantes", INI["4"] + 110, "4"),
    ("ADS-A-guia-estudiantes", INI["5"] + 80, "5"),
    ("ADS-A-guia-estudiantes", INI["6"] + 90, "6"),
    ("ADS-A-guia-estudiantes", INI["7"] + 80, "7"),
]
if __name__ == "__main__":
    print(json.dumps([list(c) for c in CUADROS]))
