"""Tiempos por palabra de la voz de P9 (Santo, ElevenLabs v4): transcripción a ciegas con Whisper medium y alineación al guion.
CLI: ~/video-tools/venv/bin/python marketing/instagram/produccion/P9/storyboard/p9-timings.py
Escribe video/src/reel/voz-p9.json (mismo formato que voz-costos.json) e imprime lo que oyó Whisper y las palabras que no coinciden."""
import difflib, json, re, subprocess, unicodedata
from pathlib import Path
from faster_whisper import WhisperModel

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
OUT = ROOT / "src/reel/voz-p9.json"
DIR = "hl/voz-santo"
# Una toma por línea de «Relato» (produccion/P9/guion.md): video/public/hl/voz-santo/p9-<línea>.mp3
GUION = {
    "p9-1.1": [("s11", "¿Te mudás a Buenos Aires sin conocer a nadie?")],
    "p9-1.2": [("s12", "Tu perfil puede llegar antes que tu valija.")],
    "p9-2.1": [("s21", "Contás de dónde sos, qué estudiás y cuándo llegás.")],
    "p9-2.2": [("s22", "Sumás tus hábitos y tus intereses.")],
    "p9-2.3": [("s23", "Y si querés, aparecés en la comunidad.")],
    "p9-3.1": [("s31", "Ahí ves a otros estudiantes que también llegan.")],
    "p9-3.2": [("s32", "Y cuando la residencia activa la comunidad, vas a poder saber quiénes podrían ser tus compañeros.")],
    "p9-4.1": [("s41", "Creá tu cuenta y sumate ya.")],
}
def norm(w):
    w = unicodedata.normalize("NFD", w.lower()); w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)
model = WhisperModel("medium", device="cpu", compute_type="int8")
data = {}
for sid, segs in GUION.items():
    path = ROOT / "public" / DIR / f"{sid}.mp3"
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))
    out, _ = model.transcribe(str(path), language="es", word_timestamps=True, beam_size=5)  # a ciegas: sin initial_prompt
    heard = [(w.word.strip(), w.start, w.end) for s in out for w in s.words]
    tokens = [(seg, tok) for seg, t in segs for tok in t.split()]
    a = [norm(t) for _, t in tokens]; b = [norm(w) for w, _, _ in heard]
    times = [None] * len(tokens)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = heard[blk.b + k][1:]
    miss = [tokens[i][1] for i, t in enumerate(times) if t is None]
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j] for j in range(i - 1, -1, -1) if times[j]), (0.0, 0.0))
            nxt = next((times[j] for j in range(i + 1, len(times)) if times[j]), (dur, dur))
            times[i] = (prev[1], max(prev[1], min(nxt[0], prev[1] + 0.25)))
    res = {}
    for (seg, tok), (s, e) in zip(tokens, times): res.setdefault(seg, []).append({"text": tok, "start": round(s, 3), "end": round(e, 3)})
    data[sid] = {"audio": f"{DIR}/{sid}.mp3", "seconds": round(dur, 3), "aligned": not miss, "segments": res}
    print(json.dumps({"take": sid, "seconds": round(dur, 2), "oyó": " ".join(w for w, _, _ in heard), "sin_pareja": miss, "coinciden": f"{len(tokens)-len(miss)}/{len(tokens)}"}, ensure_ascii=False))
OUT.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")
