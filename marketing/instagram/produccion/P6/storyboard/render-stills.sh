#!/bin/sh
# Uso (desde la raíz del repo): sh marketing/instagram/produccion/P6/storyboard/render-stills.sh
# Los cuadros salen de planosP6(): el número es inicio del plano + frame local.
D="marketing/instagram/produccion/P6/storyboard"
ROOT="$PWD"
# Correr desde video/: el navegador de Remotion se resuelve por cwd.
cd video && node "$ROOT/$D/stills-p6.cjs" "$ROOT/$D/f" "$(python3 "$ROOT/$D/cuadros.py")"
