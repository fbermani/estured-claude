"""Tiempos por palabra de la voz de P6 (Santo, ElevenLabs v4): transcripción a ciegas con Whisper medium y alineación al guion.
CLI: ~/video-tools/venv/bin/python marketing/instagram/produccion/P6/storyboard/p6-timings.py
Escribe video/src/reel/voz-p6.json (mismo formato que voz-costos.json) e imprime lo que oyó Whisper y las palabras que no coinciden."""
import difflib, json, re, subprocess, unicodedata
from pathlib import Path
from faster_whisper import WhisperModel

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
OUT = ROOT / "src/reel/voz-p6.json"
DIR = "hl/voz-santo"
# Una toma por línea de «Relato» (produccion/P6/guion.md): video/public/hl/voz-santo/p6-<línea>.mp3
GUION = {
    "p6-1.1": [("s11", "¿Cuántas veces contestaste esto hoy?")],
    "p6-2.1": [("s21", "Con EstuRed, tu ficha lo responde por vos.")],
    "p6-2.2": [("s22", "Completás la información una sola vez, y listo. Todo queda a la vista, casi como tener tu propia página web.")],
    "p6-3.1": [("s31", "Cuando te consultan, mandás tu link personalizado.")],
    "p6-3.2": [("s32", "Y las solicitudes llegan ordenadas, con fecha y estado.")],
    "p6-4.0": [("s40", "Ordenamos tu información y tu gestión: dejá de contestar lo mismo todo el día y concentrate en tu residencia.")],
    "p6-4.1": [("s41", "Sumá tu residencia: el Perfil Verificado es gratis.")],
    "p6-4.2": [("s42", "Tocá «Quiero ser fundadora» en el link de la bio.")],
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
