#!/bin/sh
# Uso (desde la raíz del repo): sh marketing/instagram/produccion/HL/verificadas/storyboard/render-stills.sh
D="marketing/instagram/produccion/HL/verificadas/storyboard"
ROOT="$PWD"
cd video && node "$ROOT/$D/stills.cjs" "$ROOT/$D/f" "$(python3 "$ROOT/$D/cuadros.py")"
