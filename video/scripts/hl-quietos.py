"""Lista tramos de > 0,8 s casi sin cambio en un video (10 fps, 64x114)."""
import subprocess, sys, numpy as np
for path in sys.argv[1:]:
    raw = subprocess.check_output(["ffmpeg","-v","error","-i",path,"-vf","fps=10,scale=64:114","-f","rawvideo","-pix_fmt","rgb24","-"])
    fr = np.frombuffer(raw, np.uint8).reshape(-1, 114, 64, 3).astype(int)
    d = np.abs(np.diff(fr, axis=0)).sum(axis=3).mean(axis=(1, 2))
    runs, run = [], 0
    for i, v in enumerate(d):
        if v < 2.0: run += 1
        else:
            if run >= 8: runs.append(f"{(i-run)/10:.1f}s+{run/10:.1f}")
            run = 0
    if run >= 8: runs.append(f"{(len(d)-run)/10:.1f}s+{run/10:.1f} (final)")
    print(path.split('/')[-1], f"{len(fr)/10:.1f}s", "mediana", round(float(np.median(d)),1), "quietos:", runs or "ninguno")
