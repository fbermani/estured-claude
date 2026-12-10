# P5: verificación (carrusel para familias, con reel e historias después)

Estado: carrusel con OK definitivo del dueño (2026-11-30), archivado en `publicar/07-P5-verificacion/`. Reel con OK definitivo del dueño (2026-12-02), archivado en `publicar/13-P5-reel-verificacion/`.
Fuente: `GUIONES_Y_POSTS.md` §5, P5. Comparte contenido con la destacada «Verificadas» (`HISTORIAS_DESTACADAS.md` §7).

## Decisión de formato (dueño, 2026-11-30)

- Posteo: carrusel de 6.
- Reel: para reels, para alguna historia destacada o para historias sueltas. Se produce después del carrusel.

## 1. Carrusel (texto del dueño)

| # | Titular y apoyo | Qué se ve |
|---|---|---|
| 1 | ¿Y si la residencia no es como en las fotos? | Portada: tres fotos de Residencia Norte (stock, `marketing/CREDITOS_FOTOS.md`) |
| 2 | Por eso, cada residencia se visita en persona antes de publicarse y controlamos: → | Ficha con el sello «Verificada», lupa sobre el sello |
| 3 | La identidad de quien responde por ella. Que funcione en esa dirección. Que las fotos coincidan con el lugar. · Se renueva todos los años | Bloque «Residencia verificada» de la ficha |
| 4 | Los precios y la disponibilidad los informa cada residencia, y los ves en la ficha junto con las reglas y las preguntas frecuentes. | Habitaciones, reglas y preguntas de la ficha |
| 5 | Y si algo no coincide, se abre un caso con Soporte desde la reserva. | Soporte, estudiante demo `lucia`, sin enviar |
| 6 | Creá tu cuenta y sumate ya | Habitaciones y precios (recorte antes de sus botones) y botón «Link en la bio» |

### Retoques sobre el texto del dueño

- 2: «Por esto» pasa a «Por eso».
- 3: tres viñetas paralelas. «Comparamos las fotos con el lugar» pasa a «Que las fotos coincidan con el lugar», como en la app.
- 4: «Precios» en minúscula. «Preguntas más frecuentes» pasa a «preguntas frecuentes», como en la app.
- 6: el dueño pidió cambiar el cierre (2026-11-30). «Creá tu cuenta, elegí y reservá! sumate ya!» pasa al cierre permanente. «Reservar» no está disponible en la preapertura (§1).

## 2. Texto del post

> ¿Y si la residencia no es como en las fotos?
> Cada residencia se visita en persona antes de publicarse.
> Identidad, ubicación y fotos revisadas por EstuRed mediante control presencial.
> La verificación no es garantía de calidad, de convivencia ni de aspectos legales.
> Sumate antes de la apertura desde el link en la bio.
> Guardá este post para conversarlo en casa.
> Si quien se muda sos vos, compartilo con tu familia.
>
> #EstuRed #ResidenciaEstudiantil #EstudiarEnBuenosAires #MudarseABuenosAires

## 3. Reel (guion aprobado)

| # | Voz | Texto en pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1.1 | ¿Y si la residencia no es como en las fotos? | ¿Y si no es como en las fotos? | Para familias | Fotos de Residencia Norte que pasan, con acercamiento lento (escritorio) |
| 2.1 | Por eso, cada residencia se visita en persona antes de publicarse. | Vamos en persona | Antes de publicar | Ficha de Norte: acercamiento al sello «Verificada», que se estampa |
| 3.1 | Controlamos la identidad de quien responde por ella, | Quién responde | Identidad controlada | Bloque «Residencia verificada», con «identidad del responsable» resaltado |
| 3.2 | comprobamos que funcione en esa dirección | Dónde está | Dirección comprobada | Mapa «Dónde queda»: acercamiento al pin |
| 3.3 | y comparamos las fotos con el lugar. | Fotos y lugar | Comparados en la visita | Una foto de la galería en pantalla completa |
| 4.1 | Esas tres cosas son las que revisa la visita. | Tres puntos revisados | Identidad, ubicación y fotos revisadas por EstuRed mediante control presencial | Mismo bloque, con tres tildes que aparecen de a uno |
| 4.2 | Precios y disponibilidad los informa cada residencia, y los ves en la ficha. | Precios y disponibilidad | Los informa cada residencia | Habitaciones de la ficha, con precios y estado |
| 4.3 | Ahí también leés las reglas y las preguntas frecuentes. | Leé antes de elegir | Reglas y preguntas | Recorrido hasta las reglas; un toque abre una pregunta |
| 5.1 | Así reservás con más confianza: sabés qué se revisó y qué informa cada residencia. | Reservá con confianza | Sabés qué se revisó | Ficha de Norte: bloque «¿Te ves viviendo acá?» con «Enviar la solicitud es gratis y queda sujeta a confirmación de la residencia.» y el cursor sobre «Elegir habitación», sin clic |
| 5.2 | Y si algo no coincide, se abre un caso de Soporte desde la reserva. | ¿Algo no coincide? | Abrís un caso de Soporte | `lucia`: botón de Soporte y formulario, sin enviar |
| 6.1 | Creá tu cuenta y sumate ya. | Creá tu cuenta y sumate ya | EstuRed | Logo y acción |

Cambio del dueño (2026-11-30): 5.1 ya no habla de la renovación anual. En la preapertura no aplica y es una promesa difícil de sostener. El reel y las historias no la mencionan.

Para «Verificadas»: partes 1 a 5 como cinco historias. 1.1 pasa a «¿Qué significa Verificada?». Cierre: «Sumate antes de la apertura».

## Comprobado

- Identidad, dirección, fotos y visita: `/nosotros`, bloque «Residencia verificada» de la ficha y lista de control del admin.
- Renovación anual: `/nosotros` y `lib/jobs/expireResidenceVerifications.ts`.
- Soporte: `/nosotros` y `app/students/support`. EstuRed no garantiza un resultado.
- Sin invitar a visitar: DR18 quitó la pregunta frecuente de visitas.

## Capturas y export

- Solo staging, estudiante demo (`camila` para la ficha, `lucia` para Soporte). Script: `cap-p5.mjs`.
- Export: `node marketing/instagram/plantillas/carrusel/render.mjs marketing/instagram/produccion/P5/diapositivas.html --hoja`.

## Datos de ejemplo visibles

- 2, 4 y 6 muestran precios, «Residencia Norte» y la dirección «(demo)». Los cubre la decisión del 2026-11-26.

## Control antes de publicar (BRAND_KIT §10)

| # | Pregunta | Resultado |
|---|---|---|
| 1 | ¿La portada se lee en miniatura? | Sí: titular de 108 px en tres renglones. |
| 2 | ¿Dice la preapertura en positivo? | Sí, en el pie. Las diapositivas no la mencionan. |
| 3 | ¿Tono de beneficios? | Sí. La aclaración de garantía va solo en el pie. |
| 4 | ¿Precios, nombres, contadores o datos personales? | Precios, «Residencia Norte» y dirección «(demo)», ficticios. Sin contadores de resultados ni datos personales. |
| 5 | ¿Veracidad (§1)? | Sí: ver «Comprobado». |
| 6 | ¿Contraste permitido? | Sí: tinta, gris texto y forest sobre crema. |
| 7 | ¿Una sola acción? | Sí: link en la bio. La 6 se recorta antes de los botones de la app. |


## Traspaso para producir el video (2026-11-30)

Storyboard v2 aprobado por el dueño (2026-11-30): `storyboard/storyboard.png`, 16 cuadros, 1220 frames (40,7 s). Falta voz, música, mezcla y render. Se hace en la sesión de Instagram porque tiene el conector de ElevenLabs.

Estado de los archivos (sin commit):
- Composición: `video/src/reel/P5.tsx`, con entrada propia `video/src/reel/p5-index.tsx` (id `P5-verificacion`). No está en `Root.tsx`: el render y los stills usan esa entrada.
- Cambios v2: 5.1 nuevo («Reservá con confianza», captura `video/public/hl/p5/reserva.png`, 110 frames); 4.3a con margen y sin franja; 5.2a con `soporte-boton.png` recapturado a 340 px. `renueva.png` quedó sin uso.
- Stills: `sh marketing/instagram/produccion/P5/storyboard/render-stills.sh` y `python3 .../hoja.py` (lee los textos de este guion).

Pasos (mismo proceso que P4, ver `produccion/P4/GUION_v1.md` «Producción» y sus scripts en `P4/storyboard/`):
1. Voz: Santo, `creative_generate_speech`, `voice_id` CNBiCLtxaJJKQwl4Hq2q, `model_id` eleven_v4, `generations_count` 1. Una toma por línea de §3 (11 tomas), texto exacto. Etiqueta [calm, matter-of-fact] en 1.1; [warm, confident] en el resto. Nunca [excited] ni [upbeat]. Rehacer solo una toma fallida, una vez. Guardar en `video/public/hl/voz-santo/p5-1.1.mp3` … `p5-6.1.mp3`.
2. Revisión: Whisper medium a ciegas y tiempos por palabra → `video/src/reel/voz-p5.json` (copiar `P4/storyboard/p4-timings.py` y `p4-clips.py`).
3. Ajuste: `P5.tsx` a los tiempos de la voz, como `P4.tsx` (`Audio` de `@remotion/media`, clips por plano). Ritmo: un plano por línea, captura legible 1,5–2 s con deriva lenta, transiciones de 0,4–0,5 s, 0,3–0,6 s de silencio entre frases. Cierre 6.1 de unos 3 s. Quietos ≤ 0,8 s (`video/scripts/hl-quietos.py`).
4. Música: original a 110 BPM, pista continua, cortes al pulso (copiar `P4/storyboard/p4-music.py` con la duración nueva) → `video/public/hl/musica/p5-verificacion.wav`.
5. Mezcla: -14 LUFS (±0,5), picos de -1 dB.
6. Render por API (la CLI falla): copiar `P4/storyboard/render-p4.cjs` con `entryPoint` `src/reel/p5-index.tsx` e id `P5-verificacion`. Salida: `produccion/P5/P5-verificacion.mp4` (1080×1920, 30 fps) y `P5-verificacion-liviano.mp4` (720×1280).
7. Control: abrir a tamaño completo 4.2, 4.3a, 5.1, 5.2a y 6.1 del MP4. Sin desbordes, sin contadores, solo residencias `-demo`. Mandar el video al dueño. Archivar en `publicar/` solo con su OK definitivo.

Después del reel:
- Historias de «Verificadas»: partes 1 a 5 como cinco historias; 1.1 pasa a «¿Qué significa Verificada?»; cierre «Sumate antes de la apertura». Sin la renovación anual.
- Preguntar al dueño si la diapositiva 3 del carrusel saca «Se renueva todos los años» (`diapositivas.html`, línea ~61). Él lo sacó del reel por la preapertura y porque es difícil de sostener.
- Riesgo aceptado por el dueño (2026-12-02): se publica con la voz Santo del plan gratuito, sin licencia comercial de ElevenLabs.
