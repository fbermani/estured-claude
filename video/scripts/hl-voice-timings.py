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

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "src/hl/voz.json"
DIR = "hl/voz-santo"

GUION = {
    "como": {
        "como-1": [
            ("s11", "Elegir dónde vivir desde lejos no es fácil."),
            ("s12", "Y visitar muchas residencias en pocos días para elegir una, tampoco."),
            ("s13", "Por eso, nosotros ya visitamos cada una, para que vos no tengas que hacerlo."),
            ("s14", "Buscá por barrio, universidad y presupuesto. Toda la información en un solo lugar."),
        ],
        "como-2": [
            ("s21", "¿Te gustó una? Podés ver quiénes pueden ser tus compañeros."),
            ("s22", "Elegí tu habitación y enviá tu solicitud de reserva."),
            ("s23", "Esperás la confirmación de la residencia y listo."),
        ],
        "como-3": [
            ("s31", "Vas a saber siempre el estado de tu solicitud."),
            ("s32", "Seguís cada paso desde tu panel,"),
            ("s33", "y si tenés un familiar vinculado a tu cuenta, te acompaña en todo el proceso."),
        ],
        "como-4": [
            ("s41", "Cuando la residencia acepta, le pagás directo e informás el pago,"),
            ("s42", "y todo queda registrado para tu seguridad."),
        ],
        "como-5": [
            ("s51", "Al confirmarse, recibís tu comprobante con QR,"),
            ("s52", "que cualquiera puede verificar."),
            ("s53", "El fee de EstuRed se paga solo si tu reserva se confirma."),
            ("s54", "Elegí desde lejos, con seguridad y confianza."),
            ("s55", "Sumate antes de la apertura y enterate primero."),
        ],
    }
}


def norm(w):
    w = unicodedata.normalize("NFD", w.lower())
    w = "".join(c for c in w if unicodedata.category(c) != "Mn")
    return re.sub(r"[^a-z0-9]", "", w).replace("fi", "fee") if w.strip(" .,") == "fi" else re.sub(r"[^a-z0-9]", "", w)


def main():
    key = sys.argv[1] if len(sys.argv) > 1 else "como"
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
