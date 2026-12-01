"""Cuadros del storyboard: (plano, frame local, nombre). Única lista que usan los stills y la hoja."""
import json

DUR = {"1.1": 80, "1.2": 110, "2.1": 150, "2.2": 120, "3.1": 140, "3.2": 110, "4.1": 110, "4.2": 96}  # igual que planosP10() en video/src/reel/P10.tsx
CUADROS = [
    ("1.1", 24, "1.1a"), ("1.1", 72, "1.1b"),
    ("1.2", 60, "1.2a"), ("1.2", 106, "1.2b"),
    ("2.1", 40, "2.1a"), ("2.1", 120, "2.1b"),
    ("2.2", 14, "2.2a"), ("2.2", 80, "2.2b"), ("2.2", 118, "2.2c"),
    ("3.1", 66, "3.1a"), ("3.1", 120, "3.1b"),
    ("3.2", 30, "3.2a"), ("3.2", 100, "3.2b"),
    ("4.1", 30, "4.1a"), ("4.1", 90, "4.1b"),
    ("4.2", 70, "4.2"),
]

if __name__ == "__main__":
    ids = list(DUR)
    ini = {k: sum(DUR[i] for i in ids[: ids.index(k)]) for k in ids}
    print(json.dumps([["P10-lista-espera", ini[p] + f, n] for p, f, n in CUADROS]))
