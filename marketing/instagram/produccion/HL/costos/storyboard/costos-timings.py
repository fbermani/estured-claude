"""Tiempos por palabra de una voz ya grabada (ElevenLabs u otra) para las destacadas (HL).

CLI: ~/video-tools/venv/bin/python scripts/hl-voice-timings.py [destacada]   (por defecto: como). Imprime JSON.
Transcribe cada public/hl/voz-santo/<id>.mp3 con faster-whisper (modelo small, palabras con tiempo),
alinea la transcripción con el guion (difflib) y escribe src/hl/voz.json con el mismo formato que generate-hl-voice.py.
El guion va como se dice (números en letras); `pantalla` no cambia los tiempos.
"""
import difflib
import json
import re
import subprocess
import sys
import unicodedata
from pathlib import Path

from faster_whisper import WhisperModel

ROOT = Path("/Users/fabriciobermani/Desktop/EstuRed Claude/video")
DATA = ROOT / "src/hl/voz-costos.json"
DIR = "hl/voz-santo"

GUION = {
    "costos": {
        "costos-1": [("s11", "¿Buscar y enviar tu solicitud de reserva tiene costo?"), ("s12", "No. ¡Sumarte y enviar tu solicitud es gratis!")],
        "costos-2": [("s21", "Una vez que la residencia acepta tu solicitud, hacés el pago inicial para reservar."), ("s22", "Puede ser el primer mes, la matrícula o el depósito: lo define cada residencia."), ("s23", "Le pagás por los medios que indica la residencia, e informás el pago.")],
        "costos-3": [("s31", "A EstuRed le pagás solo si tu reserva se confirma."), ("s32", "Es solo el cinco por ciento de tu estadía inicial, para elegir desde lejos con seguridad y confianza."), ("s33", "Lo podés pagar vos o tu familiar vinculado.")],
        "costos-4": [("s41", "Los precios están en dólares, y los ves también en pesos.")],
        "costos-5": [("s51", "Antes de enviar tu solicitud, ya sabés qué pagás, a quién, cuándo y cómo."), ("s52", "Todo claro.")],
        "costos-6": [("s61", "Sumate antes de la apertura y enterate primero.")],
    }
}


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w).replace("fi", "fee") if w.strip(" .,") == "fi" else re.sub(r"[^a-z0-9]", "", w)


def main():
    key = sys.argv[1] if len(sys.argv) > 1 else "costos"
    model = WhisperModel("small", device="cpu", compute_type="int8")
    data = json.loads(DATA.read_text()) if DATA.exists() else {}
    for sid, segs in GUION[key].items():
        path = ROOT / "public" / DIR / f"{sid}.mp3"
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]))
        prompt = " ".join(t for _, t in segs)
        out, _ = model.transcribe(str(path), language="es", word_timestamps=True, initial_prompt=prompt, beam_size=5)
        heard = [(w.word.strip(), w.start, w.end) for s in out for w in s.words]
        tokens = [(seg, tok) for seg, t in segs for tok in t.split()]
        a = [norm(t) for _, t in tokens]
        b = [norm(w) for w, _, _ in heard]
        times = [None] * len(tokens)
        for blk in difflib.SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
            for k in range(blk.size):
                times[blk.a + k] = heard[blk.b + k][1:]
        matched = sum(t is not None for t in times)
        # Palabras sin pareja: interpolar entre vecinas.
        for i, t in enumerate(times):
            if t is None:
                prev = next((times[j] for j in range(i - 1, -1, -1) if times[j]), (0.0, 0.0))
                nxt = next((times[j] for j in range(i + 1, len(times)) if times[j]), (dur, dur))
                times[i] = (prev[1], max(prev[1], min(nxt[0], prev[1] + 0.25)))
        res = {}
        for (seg, tok), (s, e) in zip(tokens, times):
            res.setdefault(seg, []).append({"text": tok, "start": round(s, 3), "end": round(e, 3)})
        data[sid] = {"audio": f"{DIR}/{sid}.mp3", "seconds": round(dur, 3), "aligned": matched == len(tokens), "segments": res}
        print(json.dumps({"story": sid, "seconds": round(dur, 2), "matched": f"{matched}/{len(tokens)}", "heard": " ".join(w for w, _, _ in heard)}, ensure_ascii=False), flush=True)
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


main()
