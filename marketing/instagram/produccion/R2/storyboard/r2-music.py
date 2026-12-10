"""Música y sello sonoro originales de R2. CLI: python r2-music.py <frames>. Salida: video/public/hl/musica/r2-existe.wav y video/public/hl/sfx/r2-sello.wav (grave y cálido, sin timbre de campana)."""
import json, math, sys, wave
from pathlib import Path
import numpy as np

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
FPS, SR = 30, 44100
FRAMES = int(sys.argv[1]) if len(sys.argv) > 1 else 725  # = R2_DURACION en video/src/reel/R2.tsx
DUR = FRAMES / FPS
N = round(DUR * SR)
mix = np.zeros((N, 2))
rng = np.random.default_rng(5)
beat = 60 / 96

def lp(x, k):  # media móvil: suaviza el timbre
    return np.convolve(x, np.ones(k) / k, mode="same")

def add(sig, start, pan=0.0, level=1.0):
    o = round(start * SR)
    if o >= N: return
    sig = sig[: N - o] * level
    mix[o:o + len(sig), 0] += sig * math.sqrt((1 - pan) / 2)
    mix[o:o + len(sig), 1] += sig * math.sqrt((1 + pan) / 2)

def tone(f, d, kind):
    t = np.arange(round(d * SR)) / SR
    if kind == "bass":
        return (np.sin(2 * np.pi * f * t) + 0.15 * np.sin(4 * np.pi * f * t)) * np.minimum(1, t / 0.02) * np.exp(-t * 3.2)
    if kind == "pad":
        s = np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 1.004 * t) + 0.1 * np.sin(4 * np.pi * f * t)
        return s * np.minimum(1, t / 0.6) * np.minimum(1, np.maximum(0, d - t) / 0.7)
    s = np.sin(2 * np.pi * f * t) + 0.12 * np.sin(4 * np.pi * f * t)  # pluck suave y grave
    return lp(s, 6) * np.minimum(1, t / 0.012) * np.exp(-t * 5)

Am, F, C, G = (220.0, 261.63, 329.63), (174.61, 220.0, 261.63), (261.63, 329.63, 392.0), (196.0, 246.94, 293.66)
chords = [Am, F, C, G]
for b in range(int(DUR / beat) + 1):
    s = b * beat
    ch = chords[(b // 4) % 4]
    if b % 2 == 0:
        t = np.arange(round(0.25 * SR)) / SR
        add(np.sin(2 * np.pi * (44 * t + 1.4 * (1 - np.exp(-t * 36)))) * np.exp(-t * 17), s, level=0.28)
    else:
        t = np.arange(round(0.12 * SR)) / SR
        add(lp(rng.normal(0, 1, len(t)), 5) * np.exp(-t * 40), s, pan=0.1, level=0.05)
    add(tone(ch[0] / 2, beat * 0.95, "bass"), s, level=0.2)
    if b % 4 == 0:
        for k, f in enumerate(ch):
            add(tone(f, beat * 4.3, "pad"), s, pan=(k - 1) * 0.5, level=0.04)
    if b >= 4 and b % 2 == 1:
        f = ch[(b // 2) % 3]
        add(tone(f, 0.6, "pluck"), s + beat * 0.5, pan=math.sin(b) * 0.4, level=0.05)

mix = np.tanh(mix * 1.3)
mix = mix / max(np.max(np.abs(mix)), 0.01) * 0.8
seg = mix.copy()
fi, fo = round(0.1 * SR), round(0.7 * SR)
seg[:fi] *= np.linspace(0, 1, fi)[:, None]
seg[-fo:] *= np.linspace(1, 0, fo)[:, None]

def save(path, arr):
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(arr.shape[1]); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((arr * 32767).astype("<i2").tobytes())

save(ROOT / "public/hl/musica/r2-existe.wav", seg)

# Sello: golpe sordo de madera (grave, ataque corto, sin armónicos agudos).
t = np.arange(round(0.32 * SR)) / SR
s = (np.sin(2 * np.pi * (150 * np.exp(-t * 9) + 96) * t) * np.exp(-t * 13)) + 0.35 * lp(rng.normal(0, 1, len(t)), 40) * np.exp(-t * 60)
s = lp(s, 4) * np.minimum(1, t / 0.002)
s = s / np.max(np.abs(s)) * 0.7
save(ROOT / "public/hl/sfx/r2-sello.wav", np.stack([s, s], 1))
print(json.dumps({"bpm": 96, "seconds": DUR, "original": True}))
