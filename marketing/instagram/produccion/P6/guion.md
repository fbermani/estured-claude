# P6 · Reel para residencias, «La misma pregunta»: guion v2

Estado: guion v2 aprobado por el dueño (2026-11-30), con sus cambios en 2.1, 2.2, 3.1 y 4.0 y las burbujas de 1.1. Falta storyboard, voz, música y render.
Fuente: `GUIONES_Y_POSTS.md` §3 y §5 (P6). Modelo de formato: `../P5/guion.md` §3 y `../P4/GUION_v1.md`. Datos de residencias: `../P3/guion.md`.

## Cambios frente al guion original de P6

- Sin contador «×12» en las burbujas. Se lee como dato aunque sea ilustrativo. Las burbujas se apilan solas.
- 2.2 dice «una sola vez» en lugar de «hasta cinco preguntas frecuentes». La app tiene un catálogo de preguntas, hasta 5 propias y hasta 6 destacadas: «cinco» era inexacto.
- v2 (dueño, 2026-11-30): 2.1 suma «Con EstuRed»; 2.2 «completás la información… como tu propia página web»; 3.1 «tu link personalizado»; 4.0 nueva, remarca el beneficio inicial.
- 3.1 muestra el envío del link con su vista previa, como la diapositiva 4 de P3. No la pantalla de compartir.
- Cierre sin cupo de fundadoras: el video no se edita y el cupo cambia.
- Cierre en residencias: «Quiero ser fundadora» (CTA de P6 en §3), no «Creá tu cuenta y sumate ya».
- Ritmo de P4 v3: un plano por línea, capturas legibles 1,5–2 s, transiciones de 0,4–0,5 s. Unos 32 s con 4.0.
- Escritorio en todas las capturas, como P3: permite zoom y movimientos de cámara.

## Tono de voz

- Voz Santo, tono de la toma A. Pregunta (1.1) neutral, con un dejo de cansancio; el resto cálido y seguro.
- Frases cortas que acompañan cada plano.

## Relato

| # | Voz | Texto en pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1.1 | ¿Cuántas veces contestaste esto hoy? | ¿Otra vez la misma pregunta? | Para residencias | Burbujas genéricas que se apilan, en este orden: «¿Tienen disponibilidad?», «¿Qué incluye la mensualidad?», «¿Tienen habitación individual?», «¿Tienen toque de queda?», «¿La cocina está equipada?», «¿Tienen wifi?» (dueño, 2026-11-30). Sin marca de apps de mensajería |
| 2.1 | Con EstuRed, tu ficha lo responde por vos. | Tu ficha responde | Fotos, servicios y habitaciones | K04 (escritorio): galería de Residencia Norte y desplazamiento lento a servicios, sin columna de precios |
| 2.2 | Completás la información una sola vez, y listo. Todo queda a la vista, casi como tener tu propia página web. | Una sola vez | Como tu propia página web | K06P3: acercamiento a «Preguntas que más nos hacen»; un toque abre una. Después la ficha se aleja y se ve entera |
| 3.1 | Cuando te consultan, mandás tu link personalizado. | Tu link | Tu ficha, con link propio | Chat compuesto: burbuja «¿Qué habitaciones tienen?» y respuesta con la vista previa K18V y «estured.com/r/residencia-norte-demo» |
| 3.2 | Y las solicitudes llegan ordenadas, con fecha y estado. | Solicitudes ordenadas | Con fecha y estado | K15P3: «Solicitud de Camila R.», «Contacto establecido» y fecha de ingreso |
| 4.0 | Ordenamos tu información y tu gestión: dejá de contestar lo mismo todo el día y concentrate en tu residencia. | Concentrate en tu residencia | Información y gestión, ordenadas | K14: panel de la residencia, alejamiento lento |
| 4.1 | Sumá tu residencia: el Perfil Verificado es gratis. | Perfil Verificado gratis | Cada residencia se visita en persona | Ficha de Norte: acercamiento al sello «Verificada», que se estampa (mismo plano que P5 2.1) |
| 4.2 | Tocá «Quiero ser fundadora» en el link de la bio. | Quiero ser fundadora | Link en la bio | Logo y botón «Quiero ser fundadora», sin captura del popup ni cupo |

Partes: 1 = problema, 2 = ficha, 3 = link y solicitudes, 4 = acción. Unos 32 s.

## Portada y sonido

- Portada: cuadro de 1.1 con las burbujas apiladas y «¿Otra vez la misma pregunta?».
- Sonido: «pop» suave por cada burbuja en 1.1; música de P4 desde 2.1; golpe en el sello de 4.1.

## Texto del post

> ¿Cuántas veces contestaste hoy lo mismo?
> Tu ficha en EstuRed muestra fotos, servicios, habitaciones, reglas y preguntas frecuentes, con un link propio para compartir. Precios y disponibilidad los informás vos.
> Cada residencia se visita en persona antes de publicarse. El Perfil Verificado es gratis. Fundadoras: Plan Premium bonificado el primer año.
> Sumate antes de la apertura: entrá desde el link en la bio y tocá «Quiero ser fundadora».
>
> #EstuRed #ResidenciaEstudiantil #ResidenciasEstudiantiles #AlojamientoEstudiantil #BuenosAires

## Capturas

- Solo staging (https://estured.vercel.app), sin difuminar. Todo ficticio: Residencia Norte (-demo), Camila R.
- Reusar las de P3 en `../CAP/export/`: `K06P3`, `K15P3`, `K18V`. K04 y el sello: las de P5 (`../P5/capturas/`).
- Sin montos, contadores de resultados ni cupo de fundadoras. K18V se recorta sin la franja de montos.
- Banderas solo latinoamericanas: K15P3 ya muestra «Lima, Perú».

## Comprobado en la app

- 2.2: catálogo de preguntas frecuentes, hasta 5 propias (`OWN_FAQ_MAX`, `lib/residences/ownFaq.ts`) y hasta 6 destacadas (`FEATURED_FAQ_MAX`, `lib/residences/featuredFaq.ts`).
- 3.1: link propio `estured.com/r/<slug>` con vista previa (P3 §8). `/r/[slug]` redirige a la ficha.
- 3.2: solicitudes con fecha y estado en el panel de la residencia (K15, P3).
- 4.1: «El Perfil Verificado es gratis» y visita en persona (`GUIONES_Y_POSTS.md` §1).
- 4.2: botón «Quiero ser fundadora» en el popup y en `/fundadoras` (P3 §6). Revisarlo el día de publicar.

## Storyboard v1 (aprobado, 2026-12-01)

`storyboard/storyboard.png`: 16 cuadros, 1036 frames (34,5 s, tiempos provisionales hasta tener la voz). Sin voz ni música.

- Composición: `video/src/reel/P6.tsx`, con entrada propia `video/src/reel/p6-index.tsx` (id `P6-consultas`). No está en `Root.tsx`.
- Capturas: `storyboard/prep-p6.py` recorta CAP y P5 a `video/public/hl/p6`. Al hero de la ficha se le tapa la fila de precio.
- Cuadros: `storyboard/cuadros.py` → `sh marketing/instagram/produccion/P6/storyboard/render-stills.sh` (desde la raíz) → `python3 hoja.py`.
- 2.2: la pregunta que se abre es «¿Hay toque de queda?», la misma que una burbuja de 1.1.
- 2.2: después, la ficha en una ventana con `estured.com/r/residencia-norte-demo`: «como tu propia página web».
- 3.2: solo la tarjeta de Camila R. y el detalle, sin la lista ni la tarifa.
- 4.0: el panel K14 muestra «1 residente busca cambiar» y «Residentes: 5 pendientes». Datos ficticios.

## Traspaso para producir el video (2026-12-01)

Storyboard v1 aprobado por el dueño (2026-12-01). Falta voz, ajuste de tiempos, mezcla y render. Necesita una sesión con el conector de ElevenLabs. Scripts listos en `storyboard/`: `p6-timings.py`, `p6-music.py` y `render-p6.cjs`. El paso 3 (audio en `P6.tsx`) se copia de `video/src/reel/P4.tsx`.

1. Voz: Santo, `creative_generate_speech`, `voice_id` CNBiCLtxaJJKQwl4Hq2q, `model_id` eleven_v4, `generations_count` 1. Una toma por línea de «Relato» (8 tomas), texto exacto. Etiqueta [calm, matter-of-fact] en 1.1; [warm, confident] en el resto. Nunca [excited] ni [upbeat]. Rehacer solo una toma fallida, una vez. Guardar en `video/public/hl/voz-santo/p6-1.1.mp3` … `p6-4.2.mp3`.
2. Revisión: `~/video-tools/venv/bin/python marketing/instagram/produccion/P6/storyboard/p6-timings.py` (listo). Whisper medium a ciegas y tiempos por palabra → `video/src/reel/voz-p6.json`. Revisar «EstuRed» (2.1) y «Quiero ser fundadora» (4.2). Sin cortes: hay una toma por línea.
3. Ajuste: `P6.tsx` a los tiempos de la voz, como `P4.tsx` (`Audio` de `@remotion/media`, clips por plano). Ritmo: un plano por línea, captura legible 1,5–2 s, transiciones de 0,4–0,5 s, 0,3–0,6 s de silencio entre frases. 2.2 y 4.0 son las líneas largas: alargar esos planos, no apurar la voz. Cierre 4.2 de unos 3 s. Quietos ≤ 0,8 s (`video/scripts/hl-quietos.py`).
4. Sonido: «pop» suave por burbuja en 1.1, toque en 2.2 y 3.2, golpe en el sello de 4.1. Efectos ya licenciados en `video/public/hl/sfx/` (tabla `FX` de `P4.tsx`, ~línea 285: `clic`, `whoosh`, `campana`). Música original a 110 BPM desde 2.1, cortes al pulso: `~/video-tools/venv/bin/python marketing/instagram/produccion/P6/storyboard/p6-music.py <P6_DURACION>` (listo; probado con 1036 frames) → `video/public/hl/musica/p6-consultas.wav`.
5. Mezcla: -14 LUFS (±0,5), picos de -1 dB.
6. Render por API (la CLI falla): `cd video && node ../marketing/instagram/produccion/P6/storyboard/render-p6.cjs ../marketing/instagram/produccion/P6/P6-consultas.mp4` (listo). Salida: `produccion/P6/P6-consultas.mp4` (1080×1920, 30 fps) y `P6-consultas-liviano.mp4` (720×1280).
7. Control: abrir a tamaño completo 2.2, 3.1, 3.2, 4.1 y 4.2 del MP4. Sin montos, contadores ni cupo; solo residencias `-demo`. Portada: cuadro de 1.1 con las seis burbujas. Mandar el video al dueño. Archivar en `publicar/08-P6-consultas/` solo con su OK definitivo.
