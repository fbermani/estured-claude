"""Sintetiza la música original del reel P10 (pista continua, misma que P4).

CLI: ~/video-tools/venv/bin/python marketing/instagram/produccion/P10/storyboard/p10-music.py <frames>
<frames> = P10_DURACION de video/src/reel/P10.tsx después de ajustar a la voz (idealmente múltiplo de un pulso: 16,36 frames).
Requiere numpy. Imprime JSON. Para que entre en 2.1, P10.tsx la monta desde el inicio de 2.1 o le baja el volumen en 1.1 y 1.2.
Tonalidad mayor (Do / Sol / La menor / Fa), 110 BPM, sin muestras de terceros.
La pista es continua: vistas seguidas, las historias suenan como una sola pieza.
Salida: public/hl/musica/<id>.wav (estéreo 44,1 kHz).
"""
import json
import math
import sys
import wave
from pathlib import Path

import numpy as np

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
FPS = 30
FRAMES = int(sys.argv[1]) if len(sys.argv) > 1 else 916  # = P10_DURACION en video/src/reel/P10.tsx
SR = 44100
DUR = FRAMES / FPS
N = round(DUR * SR)
mix = np.zeros((N, 2))
rng = np.random.default_rng(11)
beat = 60 / 110


def add(sig, start, pan=0.0, level=1.0):
    o = round(start * SR)
    if o >= N:
        return
    sig = sig[: N - o] * level
    mix[o : o + len(sig), 0] += sig * math.sqrt((1 - pan) / 2)
    mix[o : o + len(sig), 1] += sig * math.sqrt((1 + pan) / 2)


def synth(f, d, kind="pluck"):
    t = np.arange(round(d * SR)) / SR
    if kind == "bass":
        return (np.sin(2 * np.pi * f * t) + 0.18 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.01) * np.exp(-t * 4)
    if kind == "pad":
        s = np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 1.003 * t) + 0.12 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.4) * np.minimum(1, np.maximum(0, d - t) / 0.5)
    s = np.sin(2 * np.pi * f * t) + 0.14 * np.sin(4 * np.pi * f * t) + 0.05 * np.sin(6 * np.pi * f * t)
    return s * np.minimum(1, t / 0.006) * np.exp(-t * 6)


C, G, Am, F = (261.63, 329.63, 392.0), (196.0, 246.94, 293.66), (220.0, 261.63, 329.63), (174.61, 220.0, 261.63)
chords = [C, G, Am, F]
for b in range(int(DUR / beat) + 1):
    s = b * beat
    ch = chords[(b // 4) % 4]
    # Bombo suave en 1 y 3, palma leve en 2 y 4, shaker en corcheas.
    if b % 2 == 0:
        t = np.arange(round(0.22 * SR)) / SR
        add(np.sin(2 * np.pi * (46 * t + 1.5 * (1 - np.exp(-t * 40)))) * np.exp(-t * 20), s, level=0.34)
    else:
        t = np.arange(round(0.14 * SR)) / SR
        add(rng.normal(0, 1, len(t)) * np.exp(-t * 38) * 0.6, s, pan=0.08, level=0.06)
    for e in (0, 0.5):
        t = np.arange(round(0.05 * SR)) / SR
        n = np.diff(rng.normal(0, 1, len(t) + 1))
        add(n * np.exp(-t * 95), s + e * beat, pan=(0.35 if e else -0.35), level=0.016)
    add(synth(ch[0] / 2, beat * 0.9, "bass"), s, level=0.2)
    if b % 4 == 0:
        for k, f in enumerate(ch):
            add(synth(f, beat * 4.2, "pad"), s, pan=(k - 1) * 0.5, level=0.035)
    # Arpegio brillante: sube la energía después de los primeros 4 compases.
    if b >= 2:
        for step in (0, 0.5):
            f = ch[(b * 2 + int(step * 2)) % 3] * 2
            add(synth(f, 0.5), s + step * beat, pan=math.sin(b * 0.7) * 0.5, level=0.05)
            add(synth(f, 0.5), s + step * beat + beat * 0.75, pan=-math.sin(b * 0.7) * 0.5, level=0.018)

mix = np.tanh(mix * 1.4)
mix = mix / max(np.max(np.abs(mix)), 0.01) * 0.8
OUT = ROOT / "public/hl/musica"
OUT.mkdir(parents=True, exist_ok=True)
seg = mix[: round(DUR * SR)].copy()
fi, fo = round(0.08 * SR), round(0.5 * SR)
seg[:fi] *= np.linspace(0, 1, fi)[:, None]
seg[-fo:] *= np.linspace(1, 0, fo)[:, None]
with wave.open(str(OUT / "p10-lista-espera.wav"), "wb") as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((seg * 32767).astype("<i2").tobytes())
print(json.dumps({"bpm": 110, "seconds": DUR, "original": True}))
