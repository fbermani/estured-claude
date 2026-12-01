"""Cuadros del storyboard: (plano, frame local, nombre). Única lista que usan los stills y la hoja."""
import json

DUR = {"1.1": 124, "2.1": 110, "2.2": 200, "3.1": 120, "3.2": 120, "4.0": 156, "4.1": 110, "4.2": 96}  # igual que planosP6() en video/src/reel/P6.tsx
CUADROS = [
    ("1.1", 40, "1.1a"), ("1.1", 115, "1.1b"),
    ("2.1", 30, "2.1a"), ("2.1", 100, "2.1b"),
    ("2.2", 44, "2.2a"), ("2.2", 80, "2.2b"), ("2.2", 190, "2.2c"),
    ("3.1", 20, "3.1a"), ("3.1", 100, "3.1b"),
    ("3.2", 40, "3.2a"), ("3.2", 110, "3.2b"),
    ("4.0", 30, "4.0a"), ("4.0", 140, "4.0b"),
    ("4.1", 30, "4.1a"), ("4.1", 96, "4.1b"),
    ("4.2", 70, "4.2"),
]

if __name__ == "__main__":
    ids = list(DUR)
    ini = {k: sum(DUR[i] for i in ids[: ids.index(k)]) for k in ids}
    print(json.dumps([["P6-consultas", ini[p] + f, n] for p, f, n in CUADROS]))
