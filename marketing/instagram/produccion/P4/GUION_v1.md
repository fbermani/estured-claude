# P4 · Reel para estudiantes, «Filtros»: guion v1

Estado: guion aprobado (2026-11-29). Storyboard aprobado. Video v3 (26,3 s, -14 LUFS) aprobado por el dueño el 2026-11-30 y archivado en `publicar/06-P4-filtros/`.
Fuente: `GUIONES_Y_POSTS.md` §3 y §5 (P4). Modelo de tono y formato: `../HL/como-funciona/GUION_v5.md`.

## Cambios frente al guion original de P4

- Cierre permanente en el video: «Creá tu cuenta y sumate ya» (el video de un reel no se edita). «Sumate antes de la apertura» queda solo en el pie, que sí se edita.
- Montos sin difuminar: todo es ficticio.
- Suma la ficha de Residencia Norte con sus fotos (2.2): el filtro termina en algo concreto.
- Reel a pantalla completa, 9:16, unos 24 s. Sin zona segura de destacada.
- Línea 2.3 «Elegís, reservás y listo»: pedida y elegida por el dueño (2026-11-30), frente a la alternativa con la confirmación de la residencia.
- Ritmo v2: cada captura legible 1,5–2 s, un plano por línea, transiciones de 0,4–0,5 s; unos 28 s (dueño, 2026-11-30: v1 de 19,7 s demasiado rápida).
- Escritorio siempre que se vea mejor: permite zoom y movimientos de cámara (dueño, 2026-11-29).

## Tono de voz

- Voz Santo, tono de la toma A. Pregunta (1.1) neutral; el resto cálido y seguro.
- Frases cortas que acompañan cada toque.

## Relato

| # | Voz | Texto en pantalla | Qué se ve |
|---|---|---|---|
| 1.1 | ¿Buscás residencia cerca de tu facultad? | ¿Cerca de tu facu? | Mapa de `/search` con los pines de universidades; zoom rápido a uno (escritorio) |
| 1.2 | Elegís tu universidad, | Universidad cercana | Primer plano del filtro «Universidad cercana»: toque en una de la UBA (escritorio) |
| 1.3 | sumás barrio y presupuesto mensual, | Barrio y presupuesto | Barrio tildado y deslizador de «Presupuesto mensual» en USD (escritorio) |
| 1.4 | y el tipo de habitación y los servicios que querés. | Habitación y servicios | Etiquetas que se activan en «Tipo de habitación» y «Servicios» (celular, cajón de filtros) |
| 2.1 | En el mapa ves cuáles te quedan cerca. | En el mapa | Vista «Mapa» que se aleja: residencias junto a los pines de facultades (escritorio) |
| 2.2 | Y en cada ficha, fotos, habitaciones y reglas, antes de viajar. | antes de viajar | Ficha de Residencia Norte con sus fotos nuevas, habitaciones y reglas (celular) |
| 2.3 | Elegís, reservás y listo. | Elegís · Reservás · Listo | Tres golpes: habitación elegida, botón «Enviar solicitud» y aviso de reserva confirmada (escritorio) |
| 3.1 | Creá tu cuenta y sumate ya. | Creá tu cuenta y sumate ya | Logo y acción, sin captura del popup (el popup desaparece al abrir) |

Partes: 1 = filtros, 2 = mapa, ficha y reserva, 3 = acción. Unos 27 s (v2).

## Texto del post

> ¿Cerca de tu facu, en tu barrio y dentro de tu presupuesto?
> Así vas a buscar residencia en Buenos Aires: filtros, mapa y fichas con fotos y reglas.
> Cada residencia se visita en persona antes de publicarse.
> Sumate antes de la apertura desde el link en la bio y enterate primero.
> Si acompañás a alguien que se muda, mandale este reel.
>
> #EstuRed #ResidenciaEstudiantil #EstudiarEnBuenosAires #MudarseABuenosAires #VidaUniversitaria

## Capturas

- Solo staging (https://estured.vercel.app), estudiante demo logueado, sin difuminar.
- Sin contadores de resultados: recortar los números de cada filtro y el botón «Ver N residencias».
- Ficha: Residencia Norte (-demo), con las fotos nuevas.

## Comprobado en la app

- 1.1 y 2.1: vista «Mapa» con pines de universidades por categoría (`lib/maps/universityPins`, `SearchShell.tsx`).
- 1.2: filtro «Universidad cercana» (`app/(public)/search/page.tsx`).
- 1.3: filtros «Barrio» y «Presupuesto mensual», en USD por persona.
- 1.4: filtros «Tipo de habitación» y «Servicios».
- 1.4: cada filtro muestra cuántos resultados hay; regla §1, sin cantidad de resultados.
- 3.1: la preapertura crea una cuenta real (`lib/preapertura/accounts.ts`); después de abrir, también. `/search` redirige a `/preregistro` en la preapertura de producción.

## Producción (v3, 2026-11-30)

- Ritmo: un plano por línea, transiciones de 14 frames (0,47 s), silencios de 0,4 a 0,6 s entre frases de voz, capturas legibles 1,5 a 2 s con deriva lenta. Duración: 26,3 s. Versiones previas: `P4-filtros-v1.mp4` (19,7 s) y `P4-filtros-v2.mp4` (26,8 s, cierre de 4 s y sin comprobante).
- Cierre 3.1: 2,9 s desde que entra «Creá tu cuenta y sumate ya». Música cortada en el pulso 48 (110 BPM), con fade de 0,5 s.
- 2.3: después del golpe «Listo» y del aviso, aparece el comprobante de reserva con QR y «Válido» (2,4 s). Es el mismo de «Cómo funciona» 5.1 (sin montos ni nombres, QR real de la captura `K10.png`).
- Aviso agrandado: el chip «Reserva confirmada» y la línea «Ya pagaste el fee EstuRed: tu reserva está confirmada.» se recapturaron en 3x (sesión `lucia`, la línea ajustada al ancho del texto) y ocupan el ancho del cuadro; el texto mide unos 37 px.
- Voz: Santo, ElevenLabs v4, tomas `p4-1` a `p4-5` en `video/public/hl/voz-santo/` (sin voz nueva en v3). Tiempos: `video/src/reel/voz-p4.json`. Whisper medium a ciegas: 2.3 coincide; en 1.1 oyó «acerca de» por «cerca de» (falta que el dueño escuche 1.1 y la marca 3.1).
- Mezcla: -14,0 LUFS, picos de -1,1 dB. Quietos: ninguno (`video/scripts/hl-quietos.py`).
- 1.2: la misma fila «UBA - Facultad de Derecho» vacía y tildada. 2.3 (a) y (b) con `camila`; (c) con `lucia`, recortando solo el aviso (sin el nombre de la residencia).
- Scripts: `storyboard/cap-p4.mjs`, `prep-p4.py`, `p4-clips.py`, `p4-music.py`, `render-p4.cjs` (render por API desde `video/`; la CLI falla en esta máquina) y `render-stills.sh`.
- Salida: `P4-filtros.mp4` (1080×1920, 30 fps, 26,3 s) y `P4-filtros-liviano.mp4` (720×1280). Sin commitear.
