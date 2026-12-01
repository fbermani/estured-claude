#!/bin/sh
# Uso (desde la raíz del repo): sh marketing/instagram/produccion/P4/storyboard/render-stills.sh
D="marketing/instagram/produccion/P4/storyboard"
ROOT="$PWD"
# Correr desde video/: el navegador de Remotion se resuelve por cwd (desde la raíz el render se cuelga).
cd video && node "$ROOT/$D/stills-p4.cjs" "$ROOT/$D/f" '[["P4-filtros",70,"1.1"],["P4-filtros",160,"1.2"],["P4-filtros",215,"1.3"],["P4-filtros",300,"1.4"],["P4-filtros",365,"2.1"],["P4-filtros",470,"2.2"],["P4-filtros",548,"2.3a"],["P4-filtros",575,"2.3b"],["P4-filtros",610,"2.3c"],["P4-filtros",720,"3.1"]]'
