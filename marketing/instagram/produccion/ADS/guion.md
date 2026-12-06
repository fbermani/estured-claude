# Meta Ads · prueba 1 · creativos nuevos (guion, 2026-12-06)

Estado: guion y storyboard para el OK del dueño. Nada producido: sin voz, sin música, sin render.
Fuente: `PROMPT_SESION_ADS.md`, `META_ADS_TEST1.md`, video `EstuRed-9x16`, `publicar/07-P5-verificacion` y `publicar/01-P1-familias`.

## Video A (9:16, ≤ 30 s, para estudiantes)

Composición: `video/src/reel/AdsA.tsx`, entrada `video/src/reel/ads-index.tsx` (id `ADS-A`). No toca `Root.tsx` ni `scenes/`.
Zonas seguras: texto, precios y datos entre y=270 y y=1250 (14 % arriba y 35 % abajo libres, cifra de guías de terceros: Meta no publica porcentajes). Fotos decorativas hasta y=1420. El vacío de abajo es a propósito: ahí van el texto del anuncio y el botón «Registrarte».

### Ganchos

| Gancho | Texto y voz | Qué se ve |
|---|---|---|
| G1 (recomendado) | ¿Te mudás a estudiar a Buenos Aires? | Chip «Para estudiantes». Fotos de residencias que pasan. |
| G2 | ¿Es como en las fotos? | Una foto que pierde color y se desenfoca. |
| G3 | Elegí residencia sin viajar a verla. | Ruta punteada desde «Tu ciudad» hasta una ficha en Buenos Aires. |

El gancho está entero en pantalla desde el frame 0.

### Relato

| # | Voz | Texto en pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1 | (gancho elegido) | (gancho) | Para estudiantes | Según el gancho |
| 2 | En EstuRed, cada residencia se visita en persona antes de publicarse. | Vamos en persona | Antes de publicarse | Ficha de Residencia Norte; el sello «Verificada» se estampa |
| 3 | En la ficha ves reglas, precios y qué se paga aparte. | Todo a la vista | Qué incluye y qué se paga aparte | Habitación con precio y bloque «Se paga aparte» (sin el fee) |
| 4 | Si la residencia activa la comunidad, conocés a tus posibles compañeros. | Tus posibles compañeros | De dónde son y qué estudian | Tarjetas de Joaquín y Lucía; grilla de habitaciones |
| 5 | Enviás tu solicitud de reserva desde donde estés. | Desde donde estés | Enviás tu solicitud de reserva | «¿Te ves viviendo acá?», cursor sobre «Elegir habitación», sin clic |
| 6 | Y si algo no coincide, tenés Soporte. | ¿Algo no coincide? | Abrís un caso de Soporte | Formulario de Soporte, sin enviar |
| 7 | Creá tu cuenta y sumate ya. Es gratis. | Creá tu cuenta y sumate ya | Registro gratis | Logo; sin botón dibujado |

63 palabras. Tiempos provisionales: 792 frames (26,4 s). Se ajustan a la voz de Santo después del OK.

### Copy del anuncio A (`a-video`)

- Texto: ¿Te mudás a estudiar a Buenos Aires? En EstuRed cada residencia se visita en persona antes de publicarse. Sumate gratis antes de la apertura.
- Título: Residencias para estudiantes
- Descripción: Registro gratis
- Hipótesis: A logra mayor CTR de enlace que B y C en el mismo conjunto.

## Carrusel B · Verificación (6 placas, para familias)

| # | Cambio sobre `publicar/07-P5-verificacion` |
|---|---|
| 1 | Gancho nuevo: «¿Son reales esas fotos?», sin bajada. Fotos con el sello «Verificada» estampado: la 2 responde. Chip «Para familias». |
| 2–5 | Iguales. En la 3 sale «Se renueva todos los años» (pendiente de OK). |
| 6 | «Creá tu cuenta y sumate ya». Habitaciones y chip «Registro gratis» en lugar de «Link en la bio». |

## Carrusel C · Familias (8 placas)

| # | Cambio sobre `publicar/01-P1-familias` |
|---|---|
| 1 | Gancho nuevo: «¿Se muda a estudiar a Buenos Aires?». Apoyo: «Acompañá su elección, aunque estés lejos.» El celular se recorta sin el botón «Buscar». |
| 2–7 | Iguales. Río de la Plata es `-demo`; banderas AR y PE. |
| 8 | «Creá tu cuenta y sumate ya». Apoyo: «Gratis, como familia.» Sin el popup de preapertura: ficha de Residencia Norte con el sello, sin botones. Chip «Registro gratis». |

Numeración 1/6…6/6 y 1/8…8/8. En Meta: apagar «mostrar primero las tarjetas con mejor rendimiento».
Al cargar: confirmar que el carrusel del anuncio acepta 4:5 (1080×1350). Si exige 1:1, se rehacen las placas.

Export: `node marketing/instagram/plantillas/carrusel/render.mjs marketing/instagram/produccion/ADS/B/diapositivas.html --hoja` (y `C`). Storyboard del video: `ADS/storyboard/` (`prep-ads.py`, `cuadros.py`, `stills-ads.cjs`, `hoja.py`).
