"""P4 v2: corta las tomas de Santo en las pausas naturales (una por línea), transcribe a ciegas la toma nueva (2.3) con Whisper medium
y escribe los clips con sus tiempos en video/src/reel/voz-p4.json (clave `clips`). No genera voz.
CLI: ~/video-tools/venv/bin/python marketing/instagram/produccion/P4/storyboard/p4-clips.py"""
import difflib, json, re, subprocess, unicodedata
from pathlib import Path
from faster_whisper import WhisperModel

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
J = ROOT / "src/reel/voz-p4.json"
DIR = ROOT / "public/hl/voz-santo"
data = json.loads(J.read_text())
# (clip, toma, desde, hasta, segmento)
CORTES = [("p4-1", "p4-1", 0, None, "s11"), ("p4-2a", "p4-2", 0, 1.15, "s12"), ("p4-2b", "p4-2", 1.30, 3.15, "s13"), ("p4-2c", "p4-2", 3.28, None, "s14"),
          ("p4-3a", "p4-3", 0, 1.85, "s21"), ("p4-3b", "p4-3", 2.15, None, "s22"), ("p4-4", "p4-4", 0, None, "s31")]
def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]))
def norm(w):
    w = unicodedata.normalize("NFD", w.lower()); w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)
clips = {}
for clip, toma, a, b, seg in CORTES:
    src = DIR / f"{toma}.mp3"; out = DIR / f"{clip}.mp3"; d = dur(src); b = b or d
    if clip != toma:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(a), "-t", str(b - a), "-i", str(src), "-af", f"afade=t=in:d=0.01,afade=t=out:st={max(0, b - a - 0.012):.3f}:d=0.012", str(out)], check=True)
    ws = [{"text": w["text"], "start": round(max(0, w["start"] - a), 3), "end": round(w["end"] - a, 3)} for w in data[toma]["segments"][seg]]
    clips[clip] = {"audio": f"hl/voz-santo/{clip}.mp3", "seconds": round(dur(out), 3), "words": ws}
# Toma nueva 2.3: transcripción a ciegas y alineación (si ya está en el JSON se conserva)
prev = data.get("clips", {}).get("p4-5")
if prev:
    clips['p4-5'] = prev
    heard = []; miss = []; d = prev['seconds']
else:
    GUION = [("s23", "Elegís, reservás y listo.")]
    model = WhisperModel("medium", device="cpu", compute_type="int8")
    src = DIR / "p4-5.mp3"; d = dur(src)
    o, _ = model.transcribe(str(src), language="es", word_timestamps=True, beam_size=5)
    heard = [(w.word.strip(), w.start, w.end) for s in o for w in s.words]
    tokens = GUION[0][1].split(); A = [norm(t) for t in tokens]; B = [norm(w) for w, _, _ in heard]
    times = [None] * len(tokens)
    for blk in difflib.SequenceMatcher(None, A, B, autojunk=False).get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = heard[blk.b + k][1:]
    miss = [tokens[i] for i, t in enumerate(times) if t is None]
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j] for j in range(i - 1, -1, -1) if times[j]), (0.0, 0.0)); nxt = next((times[j] for j in range(i + 1, len(times)) if times[j]), (d, d))
            times[i] = (prev[1], max(prev[1], min(nxt[0], prev[1] + 0.25)))
    clips["p4-5"] = {"audio": "hl/voz-santo/p4-5.mp3", "seconds": round(d, 3), "words": [{"text": t, "start": round(s, 3), "end": round(e, 3)} for t, (s, e) in zip(tokens, times)]}
data["clips"] = clips
J.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
print(json.dumps({"toma": "p4-5", "seconds": round(d, 2), "oyó": " ".join(w for w, _, _ in heard), "sin_pareja": miss}, ensure_ascii=False))
for k, v in clips.items(): print(k, v["seconds"], [(w["text"], w["start"], w["end"]) for w in v["words"]])
