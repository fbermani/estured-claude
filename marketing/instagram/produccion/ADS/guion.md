# Meta Ads · prueba 1 · creativos nuevos (guion de venta, 2026-12-06)

Estado: guion aprobado por el dueño (2026-12-06). Video A producido: `ads-a-video.mp4` (29,5 s, -14,2 LUFS, picos -1,4 dB) y `ads-a-video-liviano.mp4`. Carruseles exportados en `B/export/` y `C/export/`. Falta el OK definitivo para archivar en `publicar/`.
Fuente: `PROMPT_SESION_ADS.md`, `META_ADS_TEST1.md`, video `EstuRed-9x16`, `publicar/07-P5-verificacion` y `publicar/01-P1-familias`.

Enfoque: un ángulo líder por pieza. Dolor, solución de EstuRed y beneficio de sumarse ahora.
Lectura para dueños de residencias: «solo se publican las que pasan la visita» y «ya estamos sumando residencias».

| Pieza | Público | Ángulo líder | Motivo para sumarse ya |
|---|---|---|---|
| A · video | Estudiantes | Vamos a verla por vos | Enterate primero cuáles quedaron verificadas |
| B · carrusel | Familias | Verificación en persona, y solo se publican las que la pasan | Sé de los primeros en enterarte |
| C · carrusel | Familias | Pagar con comprobante, no a ciegas | Enterate primero |

## Video A (9:16, ≤ 30 s, para estudiantes)

Composición: `video/src/reel/AdsA.tsx`, entrada `video/src/reel/ads-index.tsx` (id `ADS-A`). No toca `Root.tsx` ni `scenes/`.
Zonas seguras: texto, precios y datos entre y=270 y y=1250 (14 % arriba y 35 % abajo libres, cifra de guías de terceros: Meta no publica porcentajes). Capturas decorativas hasta y=1420. El vacío de abajo es a propósito: ahí van el texto del anuncio y el botón «Registrarte».

### Ganchos

| Gancho | Texto y voz | Qué se ve |
|---|---|---|
| G1 (recomendado) | Vamos a ver la residencia por vos. Voz: «¿Te mudás a estudiar a Buenos Aires? Estamos visitando residencias para que vos no tengas que ir.» | Chip «Estudiantes en Buenos Aires». Cuatro fotos de stock reciben el sello «Verificada» de a una. |
| G2 | ¿Vas a pagar una residencia que nunca viste? Voz igual al texto, más «EstuRed la visita en persona.» | Píldora «EstuRed la visita en persona» desde el frame 0. La foto gana color y cae el sello. |
| G3 | Elegí tu residencia antes de viajar. Voz igual al texto, más «Verificada en persona.» | Ruta punteada desde «Tu ciudad» hasta la ficha. Chip «Verificada en persona». |

Cada gancho dice de qué se habla (residencias en Buenos Aires) y qué hace EstuRed, entero desde el frame 0.

### Relato

| # | Voz | Texto en pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1 | (gancho elegido) | (gancho) | Estudiantes en Buenos Aires | Según el gancho |
| 2 | Comprobamos quién responde, la dirección y las fotos. | Verificada en persona | Identidad, dirección y fotos | Ficha de Residencia Norte; el sello se estampa |
| 3 | Precios, reglas y qué se paga aparte, a la vista. | Costos claros | Qué incluye y qué se paga aparte | Habitación con precio y bloque «Se paga aparte» (sin el fee) |
| 4 | Y conocés a la comunidad: de dónde son y qué estudian. | Conocé la comunidad | De dónde son y qué estudian | Tarjetas de Joaquín y Lucía; grilla de habitaciones |
| 5 | Cuando se confirma tu reserva, recibís tu comprobante con código y QR. | Tu comprobante | Con código y QR | Comprobante de Reserva Confirmada (demo, sin fee); código resaltado y bloque del QR |
| 6 | Ya estamos sumando residencias. Enterate primero cuáles quedaron verificadas. | Enterate primero | Cuáles quedaron verificadas | Cuatro fotos; los sellos caen de a uno |
| 7 | Creá tu cuenta gratis y sé de los primeros en elegir. | Creá tu cuenta y sumate ya | Gratis. Sin tarjeta. | Logo; sin botón dibujado |

68 palabras con G1. Voz de Santo (eleven_v4, [warm, confident]), tomas a 1,06× para entrar en 30 s: 885 frames (29,5 s). Producción: `storyboard/ads-timings.py` (Whisper a ciegas), `ads-music.py` (110 BPM, original), `render-ads.cjs` y loudnorm de dos pasadas a -14 LUFS.

### Copy del anuncio A (`a-video`)

- Texto: Estamos visitando residencias en Buenos Aires para que vos no tengas que ir. Creá tu cuenta gratis y enterate primero cuáles quedaron verificadas.
- Título: Residencias verificadas en persona
- Descripción: Registro gratis

## Carrusel B · Verificación (6 placas, para familias)

| # | Placa |
|---|---|
| 1 | «Antes de que se mude, vamos a ver la residencia por vos». Apoyo: «Residencias estudiantiles en Buenos Aires, verificadas en persona.» Fotos con el sello. |
| 2 | «Las fotos no cuentan todo. Por eso, vamos en persona». Ficha con el sello. «y controlamos:» |
| 3 | Los tres controles. Píldora nueva: «Solo se publican las que pasan la visita.» |
| 4 | Igual: precios y disponibilidad los informa cada residencia. |
| 5 | Igual: Soporte. |
| 6 | «Creá tu cuenta y sumate ya». Apoyo: «Sé de los primeros en enterarte cuáles quedaron verificadas.» Chip «Registro gratis». |

Portadas alternativas: «Fotos lindas hay muchas. Nosotros vamos a verla.» y «¿Está como en las fotos? Fuimos a comprobarlo.»

## Carrusel C · Familias (8 placas)

| # | Placa |
|---|---|
| 1 | «¿Vas a pagar una residencia que nunca viste?». Apoyo: «La visitamos en persona. Y cada reserva confirmada tiene su comprobante.» |
| 2–4 | Iguales a P1: el dolor, la verificación y los costos claros. |
| 5 | «El proceso queda registrado». La viñeta pasa a «Solicitud, respuesta y pago, juntos.» |
| 6 | Igual: acompañás el proceso. |
| 7 | Nueva, en lugar de las guías: «Tu reserva, con comprobante». «Con código y QR que cualquiera puede verificar.» «Lo emite EstuRed al validar el pago de la reserva.» Captura K10 sin las filas del fee, más el bloque del QR. |
| 8 | «Creá tu cuenta y sumate ya». Apoyo: «Enterate primero cuáles quedaron verificadas.» Chip «Registro gratis». |

Portadas alternativas: «Se muda a estudiar a Buenos Aires. Vos acompañás desde casa.» y «Su residencia en Buenos Aires, elegida con datos».
Pendiente menor: la captura de la placa 5 muestra el paso «Fee EstuRed» del seguimiento, como en P1 publicado.

Numeración 1/6…6/6 y 1/8…8/8. En Meta: apagar «mostrar primero las tarjetas con mejor rendimiento».
Al cargar: confirmar que el carrusel del anuncio acepta 4:5 (1080×1350). Si exige 1:1, se rehacen las placas.

## Hipótesis (pueden perder)

- A logra mayor CTR de enlace que B y C en el mismo conjunto.
- C (pagar con comprobante) logra menor costo por registro que B (verificación) entre familias.

## Comprobado

| Afirmación | Fuente en la app |
|---|---|
| Cada residencia se visita en persona antes de publicarse | Popup de preapertura; `WELCOME_REASONS`; página de Fundadoras |
| Se controla identidad, dirección y fotos | Bloque «Residencia verificada» de la ficha |
| Solo se publican las verificadas | RLS pública: `residences.status = 'verified_active'` |
| Estamos sumando residencias antes de abrir | Popup: «Estamos visitando residencias una por una»; Fundadoras: «Estamos sumando las primeras residencias» |
| Sé de los primeros / enterate primero | `FIRST_TO_CHOOSE`; popup: «enterate primero cuáles quedaron verificadas» |
| Comprobante con código y QR, al validar el pago | `WELCOME_REASONS`; `app/students/receipts/[id]` |
| Cualquiera puede verificar el comprobante | Texto del bloque del QR en K10 |
| Gratis, sin tarjeta | Popup: «Gratis. Sin tarjeta.» |

No se dice: que EstuRed proteja o garantice el pago, ni disponibilidad.
Dueños: `/preregistro` (destino del anuncio) no enlaza a Fundadoras. Línea opcional en el texto del anuncio: «¿Tenés una residencia? estured.com/fundadoras».

Export: `node marketing/instagram/plantillas/carrusel/render.mjs marketing/instagram/produccion/ADS/B/diapositivas.html --hoja` (y `C`). Storyboard del video: `ADS/storyboard/` (`prep-ads.py`, `cuadros.py`, `stills-ads.cjs`, `hoja.py`).
