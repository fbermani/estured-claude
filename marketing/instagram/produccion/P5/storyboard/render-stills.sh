#!/bin/sh
# Uso (desde la raíz del repo): sh marketing/instagram/produccion/P5/storyboard/render-stills.sh
# Los cuadros salen de planos(): el número es inicio del plano + frame local.
D="marketing/instagram/produccion/P5/storyboard"
ROOT="$PWD"
# Correr desde video/: el navegador de Remotion se resuelve por cwd.
cd video && node "$ROOT/$D/stills-p5.cjs" "$ROOT/$D/f" "$(python3 "$ROOT/$D/cuadros.py")"
