"""Prepara las capturas de P4 para Remotion: copia a video/public/hl/p4 y arma tiras de la ficha (la página entera pasa el límite de textura)."""
from PIL import Image
import glob, os, shutil
Image.MAX_IMAGE_PIXELS = None
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "capturas")
DST = os.path.abspath(os.path.join(HERE, "../../../../../video/public/hl/p4"))
os.makedirs(DST, exist_ok=True)
for f in glob.glob(SRC + "/*.png"):
    n = os.path.basename(f)
    if n.startswith(("ficha-", "_err")): continue
    shutil.copy(f, os.path.join(DST, n))
def tira(nombre, cortes, alto, x0=0, w=None):
    im = Image.open(os.path.join(SRC, nombre)).convert("RGB")
    w = w or im.width
    t = Image.new("RGB", (w, alto * len(cortes)), (255, 253, 248))
    for i, y in enumerate(cortes): t.paste(im.crop((x0, y, x0 + w, min(im.height, y + alto))), (0, i * alto))
    return t
tira("ficha-d.png", [120, 2354, 3690, 12350], 2300, 360, 1800).save(os.path.join(DST, "ficha-d-tira.jpg"), quality=90)
print("ok", os.listdir(DST))
