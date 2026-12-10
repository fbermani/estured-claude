"""Tiempos por palabra de la voz de P5 (Santo, ElevenLabs v4): Whisper medium a ciegas y alineación al guion.
CLI: ~/video-tools/venv/bin/python marketing/instagram/produccion/P5/storyboard/p5-timings.py
Escribe video/src/reel/voz-p5.json (clips por línea) e imprime lo que oyó Whisper."""
import difflib, json, re, subprocess, unicodedata
from pathlib import Path
from faster_whisper import WhisperModel

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
OUT = ROOT / "src/reel/voz-p5.json"
GUION = {
    "p5-1.1": "¿Y si la residencia no es como en las fotos?",
    "p5-2.1": "Por eso, cada residencia se visita en persona antes de publicarse.",
    "p5-3.1": "Controlamos la identidad de quien responde por ella,",
    "p5-3.2": "comprobamos que funcione en esa dirección",
    "p5-3.3": "y comparamos las fotos con el lugar.",
    "p5-4.1": "Esas tres cosas son las que revisa la visita.",
    "p5-4.2": "Precios y disponibilidad los informa cada residencia, y los ves en la ficha.",
    "p5-4.3": "Ahí también leés las reglas y las preguntas frecuentes.",
    "p5-5.1": "Así reservás con más confianza: sabés qué se revisó y qué informa cada residencia.",
    "p5-5.2": "Y si algo no coincide, se abre un caso de Soporte desde la reserva.",
    "p5-6.1": "Creá tu cuenta y sumate ya.",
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
