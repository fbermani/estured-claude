"""Tiempos por palabra de la voz de P5 (Santo, ElevenLabs v4): Whisper medium a ciegas y alineación al guion.
CLI: ~/video-tools/venv/bin/python marketing/instagram/produccion/P5/storyboard/p5-timings.py
Escribe video/src/hl/voz-verificadas.json (clips por línea) e imprime lo que oyó Whisper."""
import difflib, json, re, subprocess, unicodedata
from pathlib import Path
from faster_whisper import WhisperModel

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
OUT = ROOT / "src/hl/voz-verificadas.json"
GUION = {
    "hl-verificadas-1.1": "¿Qué significa que una residencia sea Verificada? Te lo mostramos.",
    "hl-verificadas-2.1": "Cada residencia se visita en persona antes de publicarse.",
    "p5-3.1": "Controlamos la identidad de quien responde por ella,",
    "p5-3.2": "comprobamos que funcione en esa dirección",
    "p5-3.3": "y comparamos las fotos con el lugar.",
    "hl-verificadas-4.1": "Entonces, ¿qué significa Verificada? Que con EstuRed podés reservar con seguridad y confianza.",
    "hl-verificadas-5.1": "Sumate antes de la apertura y enterate primero.",
}
def norm(w):
    w = unicodedata.normalize("NFD", w.lower()); w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w)
model = WhisperModel("medium", device="cpu", compute_type="int8")
clips = {}
for cid, text in GUION.items():
    path = ROOT / "public/hl/voz-santo" / f"{cid}.mp3"
    dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))
    out, _ = model.transcribe(str(path), language="es", word_timestamps=True, beam_size=5)
    heard = [(w.word.strip(), w.start, w.end) for s in out for w in s.words]
    tokens = text.split()
    a = [norm(t) for t in tokens]; b = [norm(w) for w, _, _ in heard]
    times = [None] * len(tokens)
    for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size): times[blk.a + k] = heard[blk.b + k][1:]
    miss = [tokens[i] for i, t in enumerate(times) if t is None]
    for i, t in enumerate(times):
        if t is None:
            prev = next((times[j] for j in range(i - 1, -1, -1) if times[j]), (0.0, 0.0))
            nxt = next((times[j] for j in range(i + 1, len(times)) if times[j]), (dur, dur))
            times[i] = (prev[1], max(prev[1], min(nxt[0], prev[1] + 0.25)))
    clips[cid] = {"audio": f"hl/voz-santo/{cid}.mp3", "seconds": round(dur, 3),
                  "words": [{"text": t, "start": round(s, 3), "end": round(e, 3)} for t, (s, e) in zip(tokens, times)]}
    print(cid, round(dur, 2), "| oyó:", " ".join(w for w, _, _ in heard), "| sin pareja:", miss)
OUT.write_text(json.dumps({"clips": clips}, ensure_ascii=False, indent=2) + "\n")
