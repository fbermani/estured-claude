"""Genera la voz de las historias destacadas (HL) con tiempos por palabra.

CLI: python3 scripts/generate-hl-voice.py [destacada]   (por defecto: como)
Necesita edge-tts (entorno Python aislado) y conexión. Voz es-AR-ElenaNeural, como el video de lanzamiento.
Salida: public/hl/voz/<id>.mp3 y src/hl/voz.json (palabras por segmento, en segundos). Imprime JSON.
"""
import asyncio
import json
import re
import subprocess
import sys
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public/hl/voz"
DATA = ROOT / "src/hl/voz.json"
VOICE = "es-AR-ElenaNeural"

# Cada historia: segmentos en orden. «apoyo» se muestra en pantalla palabra por palabra al ritmo de la voz.
GUION = {
    "como": {
        "como-1": [
            ("titular", "Primero, buscá."),
            ("apoyo", "Por barrio, universidad y presupuesto. Todas verificadas en persona."),
        ],
        "como-2": [
            ("titular", "Después, pedí tu lugar."),
            ("apoyo", "Elegí tu habitación y enviá tu solicitud. La residencia tiene 48 horas para responderte."),
        ],
        "como-3": [
            ("titular", "La residencia responde."),
            ("apoyo", "Y vos seguís cada paso desde tu panel."),
        ],
        "como-4": [
            ("titular", "Pagá a la residencia."),
            ("apoyo", "Directo, y queda registrado en tu panel."),
        ],
        "como-5": [
            ("titular", "Y confirmá."),
            ("apoyo", "Recibís tu comprobante con QR. El fee EstuRed se paga solo si la residencia confirma."),
            ("cierre", "Sumate antes de la apertura."),
        ],
    }
}


async def generar(story_id, segmentos):
    text = " ".join(t for _, t in segmentos)
    path = OUT / f"{story_id}.mp3"
    words = []
    talk = edge_tts.Communicate(text, VOICE, rate="+6%", pitch="+1Hz", boundary="WordBoundary")
    tmp = path.with_suffix(".tmp")
    with tmp.open("wb") as stream:
        async for chunk in talk.stream():
            if chunk["type"] == "audio":
                stream.write(chunk["data"])
            elif chunk["type"] == "WordBoundary":
                # El motor a veces junta palabras («48 horas»): se reparten en partes iguales.
                parts = chunk["text"].split() or [chunk["text"]]
                a, d = chunk["offset"] / 1e7, chunk["duration"] / 1e7
                for k in range(len(parts)):
                    words.append({"start": a + d * k / len(parts), "end": a + d * (k + 1) / len(parts)})
    tmp.replace(path)
    info = subprocess.check_output(["afinfo", str(path)], text=True)
    duration = float(re.search(r"estimated duration:\s*([\d.]+)", info).group(1))

    tokens = [(seg, tok) for seg, t in segmentos for tok in t.split()]
    aligned = len(tokens) == len(words)
    if not aligned:
        # Reparto proporcional si el motor parte las palabras distinto (números, siglas).
        n = len(words)
        words = [words[min(n - 1, round(i * n / len(tokens)))] for i in range(len(tokens))]
    out = {}
    for (seg, tok), w in zip(tokens, words):
        out.setdefault(seg, []).append({"text": tok, "start": round(w["start"], 3), "end": round(w["end"], 3)})
    return {"audio": f"hl/voz/{path.name}", "seconds": round(duration, 3), "aligned": aligned, "segments": out}


async def main():
    key = sys.argv[1] if len(sys.argv) > 1 else "como"
    OUT.mkdir(parents=True, exist_ok=True)
    data = json.loads(DATA.read_text()) if DATA.exists() else {}
    # Las historias con voz humana (hl/voz-cande) se regeneran con scripts/hl-voice-timings.py: no pisarlas.
    if any(v.get("audio", "").startswith("hl/voz-cande") for k, v in data.items() if k.startswith(key + "-")):
        sys.exit(f"{key}: ya usa la voz humana (hl/voz-cande). Usá scripts/hl-voice-timings.py.")
    for story_id, segmentos in GUION[key].items():
        data[story_id] = await generar(story_id, segmentos)
        print(json.dumps({"story": story_id, "seconds": data[story_id]["seconds"], "aligned": data[story_id]["aligned"]}), flush=True)
    DATA.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n")


asyncio.run(main())
