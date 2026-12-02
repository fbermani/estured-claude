"""Normaliza a -14 LUFS (picos -1 dB, dos pasadas) raw-<id>.mp4 → HL-verificadas-<id>.mp4. Uso: python3 normalizar.py 1 2 3 4 5 completa (desde produccion/HL/verificadas)."""
import json, subprocess, sys
for id in sys.argv[1:]:
    t = subprocess.run(["ffmpeg","-y","-nostats","-i",f"raw-{id}.mp4","-af","loudnorm=I=-14:TP=-1:LRA=7:print_format=json","-f","null","-"],capture_output=True,text=True).stderr
    a = t.rindex("{"); j = json.loads(t[a:t.index("}",a)+1])
    af = f"loudnorm=I=-14:TP=-1:LRA=7:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true"
    subprocess.run(["ffmpeg","-y","-v","error","-i",f"raw-{id}.mp4","-c:v","copy","-af",af,"-c:a","aac","-b:a","192k","-ar","44100",f"HL-verificadas-{id}.mp4"],check=True)
