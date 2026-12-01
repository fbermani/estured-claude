"""Cuadros del storyboard: (plano, frame local, nombre). Única lista que usan los stills y la hoja."""
import json

DUR = {"1.1": 110, "2.1": 118, "3.1": 90, "3.2": 84, "3.3": 84, "4.1": 108, "4.2": 138, "4.3": 132, "5.1": 110, "5.2": 150, "6.1": 96}  # igual que planos() en video/src/reel/P5.tsx
CUADROS = [
    ("1.1", 40, "1.1a"), ("1.1", 95, "1.1b"),
    ("2.1", 86, "2.1"), ("3.1", 66, "3.1"), ("3.2", 66, "3.2"), ("3.3", 70, "3.3"),
    ("4.1", 62, "4.1a"), ("4.1", 96, "4.1b"),
    ("4.2", 90, "4.2"),
    ("4.3", 36, "4.3a"), ("4.3", 76, "4.3b"), ("4.3", 118, "4.3c"),
    ("5.1", 70, "5.1"),
    ("5.2", 40, "5.2a"), ("5.2", 130, "5.2b"),
    ("6.1", 70, "6.1"),
]

if __name__ == "__main__":
    ids = list(DUR)
    ini = {k: sum(DUR[i] for i in ids[: ids.index(k)]) for k in ids}
    print(json.dumps([["P5-verificacion", ini[p] + f, n] for p, f, n in CUADROS]))
