# P7: la ficha por dentro (carrusel para estudiantes, con reel después)

Estado: carrusel con OK definitivo del dueño (2026-12-01), archivado en `publicar/08-P7-ficha-por-dentro/`. Pendiente: reel, como material extra.
Fuente: `GUIONES_Y_POSTS.md` §5, P7.

## Decisiones del dueño

- 2026-11-30: posteo en carrusel. El reel queda para después, como material extra.
- 2026-12-01: portada «5 preguntas que la ficha te responde antes de viajar».
- 2026-12-01: las preguntas siguen el orden de la ficha. Capturas de escritorio.
- 2026-12-01: cierre con las preguntas frecuentes y el formulario para preguntarle a la residencia.

## 1. Carrusel (8 diapositivas)

| # | Titular | Apoyo | Qué se ve (escritorio) |
|---|---|---|---|
| 1 | 5 preguntas que la ficha te responde antes de viajar | Para estudiantes · Deslizá | Portada de la ficha de Residencia Norte |
| 2 | ¿Cómo es la residencia y qué áreas comunes tiene? | Fotos, descripción y espacios compartidos | Capítulo 01 «Vivir acá»: galería y chips de áreas comunes |
| 3 | ¿Qué condiciones tiene la reserva y qué incluye? | Estadía mínima, depósito y servicios incluidos | «Condiciones de la reserva» y columna «Incluido en el precio» |
| 4 | ¿Cuántas habitaciones hay y quiénes son tus compañeros? | En las residencias que activan la comunidad | Resumen «Habitaciones» (19 habitaciones, 4 tipos) y «La comunidad» (residentes, países, edades, carreras); lupa con la habitación doble y el perfil de Luciana (capturas del dueño, 2026-12-01) |
| 5 | ¿Cuáles son las reglas de la casa? | Silencio, cocina, horario de entrada y más | Capítulo 06 «Reglas de casa» |
| 6 | ¿Dónde queda y a cuántas cuadras está tu facu? | Universidades cercanas, con su distancia | Capítulo 07 «Dónde está»: mapa y universidades |
| 7 | ¿Te queda otra duda? | Leé sus preguntas frecuentes. Si no está la respuesta, le preguntás a la residencia desde la ficha. | Preguntas frecuentes: «¿No encontraste lo que buscabas?» y el formulario «¿Tenés otra pregunta?», sin enviar |
| 8 | Creá tu cuenta y sumate ya | Guardalo para cuando elijas | Ficha y botón «Link en la bio» |

### Retoques sobre el texto del dueño

- 3: «Condiciones de reserva y servicios incluidos» pasa a pregunta, como las demás.
- 4: el dueño corrigió la pregunta (2026-12-01): «¿Cuántos son por habitación?» depende del tipo; la comunidad responde cuántas habitaciones hay y quiénes son tus compañeros. «Compañeros» es el término de la app («Conocé a tus futuros compañeros»): son quienes viven en la residencia, no compañeros asignados.
- 7: «No deberías tener dudas antes de reservar» se quita. Promete un resultado y en la preapertura no se reserva.
- 7: «Consulta directo a la resi» pasa a «le preguntás a la residencia desde la ficha». La app la hace llegar y la residencia responde cuando puede; no es un chat.
- 8: cierre permanente de carruseles.

## 2. Texto del post

> 5 preguntas que la ficha te responde antes de viajar.
> Cómo es, qué incluye, quiénes son tus compañeros, sus reglas y dónde queda.
> Y si te queda una duda, le preguntás a la residencia desde la ficha.
> Cada residencia informa sus datos; los ves antes de enviar tu solicitud de reserva.
> Guardalo para cuando elijas.
> Sumate antes de la apertura desde el link en la bio.
>
> #EstuRed #ResidenciaEstudiantil #EstudiarEnBuenosAires #MudarseABuenosAires

## Comprobado

- Orden de la ficha: 01 Vivir acá, 02 Habitaciones y precio, 03 Qué incluye, 04 Preguntas, 05 Comunidad, 06 Reglas, 07 Dónde está (`FichaView.tsx`).
- Luciana: residente de Norte en habitación doble, Relaciones Internacionales (estured-dev, 2026-12-01). Reemplaza a Nadia por pedido del dueño.
- Comunidad: sin cuenta se ve bloqueada. La captura necesita estudiante demo con sesión.
- «¿No encontraste lo que buscabas?»: `FaqModal.tsx`. Formulario: `AskQuestionForm.tsx` («Escribila acá y se la hacemos llegar a la residencia»).
- Distancias: «aproximadas en línea recta» (`CompactMap.tsx`).

## Capturas y export

- Staging, escritorio (1440×900, 2x), estudiante demo `camila`. Ficha de Residencia Norte (fotos stock).
- 4: capturas del dueño (`capturas/comunidad-resumen.webp`, `capturas/comunidad-luciana.webp`). Luciana: Colombia, banderas solo latinoamericanas.
- 7: abrir el formulario sin enviar.
- Export: `node marketing/instagram/plantillas/carrusel/render.mjs marketing/instagram/produccion/P7/diapositivas.html --hoja`.

## Datos de ejemplo visibles

- «Residencia Norte», la dirección «(demo)», precios y perfiles ficticios. Los cubre la decisión del 2026-11-26.

## Ajustes finales (2026-12-01)

- 1 y 8: la ficha se recorta antes del botón «Elegir habitación». Así queda una sola acción.

## Control antes de publicar (BRAND_KIT §10)

| # | Pregunta | Resultado |
|---|---|---|
| 1 | ¿La portada se lee en miniatura? | Sí: titular de 104 px en tres renglones. |
| 2 | ¿Dice la preapertura en positivo? | Sí, en el pie. Las diapositivas no la mencionan. |
| 3 | ¿Tono de beneficios? | Sí: cada diapositiva responde una duda. |
| 4 | ¿Precios, nombres, contadores o datos personales? | Precios, «Residencia Norte», dirección «(demo)», cifras de su comunidad y el perfil de Luciana: todos ficticios. Sin contadores de resultados de EstuRed. |
| 5 | ¿Veracidad (§1)? | Sí: ver «Comprobado». La comunidad lleva «en las residencias que activan la comunidad». |
| 6 | ¿Contraste permitido? | Sí: plantilla de estudiantes, crema y tinta sobre naranja. |
| 7 | ¿Una sola acción? | Sí: link en la bio. |

