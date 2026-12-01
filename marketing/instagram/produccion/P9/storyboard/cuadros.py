"""Cuadros del storyboard: (plano, frame local, nombre). Única lista que usan los stills y la hoja."""
import json

DUR = {"1.1": 90, "1.2": 100, "2.1": 120, "2.2": 110, "2.3": 110, "3.1": 110, "3.2": 170, "4.1": 96}  # igual que planosP9() en video/src/reel/P9.tsx
CUADROS = [
    ("1.1", 60, "1.1"),
    ("1.2", 12, "1.2a"), ("1.2", 80, "1.2b"),
    ("2.1", 24, "2.1a"), ("2.1", 112, "2.1b"),
    ("2.2", 40, "2.2a"), ("2.2", 104, "2.2b"),
    ("2.3", 50, "2.3a"), ("2.3", 104, "2.3b"),
    ("3.1", 30, "3.1a"), ("3.1", 100, "3.1b"),
    ("3.2", 20, "3.2a"), ("3.2", 100, "3.2b"), ("3.2", 166, "3.2c"),
    ("4.1", 30, "4.1a"), ("4.1", 80, "4.1b"),
]

if __name__ == "__main__":
    ids = list(DUR)
    ini = {k: sum(DUR[i] for i in ids[: ids.index(k)]) for k in ids}
    print(json.dumps([["P9-comunidad", ini[p] + f, n] for p, f, n in CUADROS]))
