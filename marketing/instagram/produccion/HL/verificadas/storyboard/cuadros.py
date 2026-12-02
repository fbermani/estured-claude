"""Cuadros del storyboard de «Verificadas»: (historia, plano, frame local, nombre). Duraciones iguales a HISTORIAS en video/src/hl/Verificadas.tsx."""
import json

DUR = {"1.1": 190, "2.1": 160, "3.1": 110, "3.2": 90, "3.3": 90, "4.1": 200, "5.1": 170}
HIST = {"1": ["1.1"], "2": ["2.1"], "3": ["3.1", "3.2", "3.3"], "4": ["4.1"], "5": ["5.1"]}
CUADROS = [
    ("1", "1.1", 60, "1.1a"), ("1", "1.1", 165, "1.1b"),
    ("2", "2.1", 120, "2.1"),
    ("3", "3.1", 70, "3.1"), ("3", "3.2", 66, "3.2"), ("3", "3.3", 70, "3.3"),
    ("4", "4.1", 90, "4.1"),
    ("5", "5.1", 100, "5.1"),
]

if __name__ == "__main__":
    print(json.dumps([[f"HL-verificadas-{h}", f, n] for h, p, f, n in [(h, p, f + sum(DUR[i] for i in HIST[h][: HIST[h].index(p)]), n) for h, p, f, n in CUADROS]]))
