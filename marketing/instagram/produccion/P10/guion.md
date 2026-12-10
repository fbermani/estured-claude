# P10 · Reel para residencias, «Se liberó un lugar»: guion v1

Estado: guion v1 aprobado por el dueño (2026-12-01). Storyboard v1 aprobado (2026-12-01). Falta voz, música y render: traspaso al final.
Fuente: `GUIONES_Y_POSTS.md` §1 y §5 (P10). Modelo de formato: `../P6/guion.md` y `../P9/guion.md`.

## Cambios frente al guion original de P10

- 1.1 se parte en dos: el lugar libre (1.1) y el problema real (1.2), los pedidos de aviso perdidos en el chat.
- «Publicás tu disponibilidad por tipo» sale: es tema de P3 y P6. El foco queda en la lista.
- Suma 2.2 (tipo de habitación y mes de ingreso) y 3.2 (seguimiento: avisados y «Decidieron esperar»). Ambos existen en el panel.
- 3.1 muestra el aviso por lote («Avisar a 3»), no una fila suelta.
- Cierre como P6: Perfil Verificado gratis + «Quiero ser fundadora». La lista de espera es del Perfil Verificado (DR17).
- Sin cupo de fundadoras: el video no se edita.
- Ritmo de P4 v3: un plano por línea, capturas legibles 1,5–2 s, transiciones de 0,4–0,5 s. Unos 28 s.
- Escritorio en todas las capturas, como P6.

## Tono de voz

- Voz Santo. 1.1 y 1.2 neutrales, con un dejo de cansancio; el resto cálido y seguro, sin euforia.

## Relato

| # | Voz | Texto en pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1.1 | Se liberó un lugar. | Se liberó un lugar | Para residencias | K16: el estado de «Cuádruples mixtas» pasa de «Completa» a «Disponible», con zoom |
| 1.2 | ¿Y quién te había pedido que le avises? | ¿A quién le avisás? | | Burbujas genéricas que se apilan y se desordenan: «¿Me avisás si se libera algo?», «Avisame para marzo», «¿Hay lugar en doble?». Sin marca de apps |
| 2.1 | Con EstuRed, cuando tu residencia está completa, los estudiantes se anotan en tu lista de espera. | Se anotan solos | Desde tu ficha | Panel «Lista de espera» de la ficha de Núñez Río (tipos completos): elige «marzo 2027» y toca «Sumarme a lista de espera». Sin fotos ni precios |
| 2.2 | Y los ves ordenados, por tipo de habitación y mes de ingreso. | Todo ordenado | Tipo de habitación y mes | K17P3: tabla con «Tipo de habitación» y filtro «Ingreso», desplazamiento lento |
| 3.1 | Cuando se libera un lugar, elegís a quiénes y les avisás de una vez. | Avisás de una vez | Desde tu panel | K17: tres casillas se tildan, aparece «Avisar a 3» y toque |
| 3.2 | Y sabés a quién avisaste y quién decidió esperar. | Sin perder a nadie | Avisados y en espera | K17: chips «Avisado hace 3 días» y pestaña «Decidieron esperar» |
| 4.1 | La lista de espera viene con el Perfil Verificado, gratis. | Perfil Verificado gratis | Cada residencia se visita en persona | Sello «Verificada» que se estampa (mismo plano que P6 4.1) |
| 4.2 | Tocá «Quiero ser fundadora» en el link de la bio. | Quiero ser fundadora | Link en la bio | Logo y botón «Quiero ser fundadora», sin captura del popup ni cupo |

Partes: 1 = problema, 2 = lista, 3 = aviso, 4 = acción. Unos 28 s; 2.1 es la línea larga.

## Portada y sonido

- Portada: cuadro de 1.2, burbujas apiladas y «¿A quién le avisás?».
- Sonido: «pop» suave por burbuja (1.2); «clic» en cada casilla y en «Avisar a 3» (3.1); golpe en el sello (4.1). Música de P4 desde 2.1.

## Texto del post

> Se liberó un lugar. ¿Quién te había pedido que le avises?
> En EstuRed, cuando tu residencia está completa, los estudiantes se anotan en tu lista de espera, con tipo de habitación y mes de ingreso. Si se libera un lugar, les avisás desde tu panel, a varios de una vez.
> La lista de espera viene con el Perfil Verificado, que es gratis. Cada residencia se visita en persona antes de publicarse. Fundadoras: Plan Premium bonificado el primer año.
> Sumate antes de la apertura: entrá desde el link en la bio y tocá «Quiero ser fundadora».
>
> #EstuRed #ResidenciaEstudiantil #ResidenciasEstudiantiles #AlojamientoEstudiantil #BuenosAires

## Capturas

- Solo staging (https://estured.vercel.app), sin difuminar. Todo ficticio: Río de la Plata y Núñez Río (-demo), nombres de K17.
- Reusar `K17-lista-positiva-escritorio` (`K17P3`) y `K17-lista-espera-escritorio` de `../CAP/export/`. Sello: el de P6.
- Nuevas: K16 con el estado en «Completa» (cambio en el navegador, sin guardar) y el panel de lista de espera de Núñez Río. Río de la Plata no tiene tipos completos.
- 3.1: casillas y barra «Avisar a 3» tocadas en el navegador, sin enviar.
- Sin montos: K16 muestra «USD 160/mes»; se recorta o se tapa.
- Sin contadores ni cupo de fundadoras.

## Comprobado en la app

- 1.1: estados de disponibilidad por tipo y género (`app/residence/[residence_id]/availability`).
- 2.1: formulario «Sumarme a lista de espera» en la ficha (`app/(public)/residencias/[slug]/JoinWaitlistForm.tsx`): tipo opcional y «¿Para qué mes?».
- 2.2: columna «Tipo de habitación» y filtro «Ingreso» en el panel (`app/residence/[residence_id]/waitlist/page.tsx`).
- 3.1: aviso por lote «Avisar a N», tope 50 (DR41, `WaitlistSelection.tsx`). El aviso es en la app, sin mail todavía (docs/00 §29): la voz no dice «mail».
- 3.2: chip «Avisado hace N días» y pestaña «Decidieron esperar» (DR41).
- 4.1: lista de espera dentro del Perfil Verificado (DR17). Perfil Verificado gratis y visita en persona (`GUIONES_Y_POSTS.md` §1).
- Veracidad: «avisás a tu lista de espera», nunca «llenás tus vacantes».

## Antes de publicar

- Confirmar que el programa de fundadoras sigue abierto (`GUIONES_Y_POSTS.md` §8, punto 4).
- Riesgo aceptado por el dueño (2026-12-02): se publica con la voz Santo del plan gratuito, sin licencia comercial de ElevenLabs.

## Storyboard v1 (aprobado, 2026-12-01)

`storyboard/storyboard.png`: 16 cuadros, 916 frames (30,5 s, tiempos provisionales hasta tener la voz). Sin voz ni música.

- Composición: `video/src/reel/P10.tsx`, con entrada propia `video/src/reel/p10-index.tsx` (id `P10-lista-espera`). No está en `Root.tsx`. Usa `Titulo`, `Tarjeta`, `Lienzo`, `Burbuja`, `P41` (sello) y `Cierre` exportados de `P6.tsx`.
- Capturas: `storyboard/capturar-p10.mjs` (staging; `node --env-file=.env.local …`, con `disp`, `ficha` o `lista` para una sola) → `capturas/`. `storyboard/prep-p10.py` recorta a `video/public/hl/p10`. Nada se guardó ni se envió: los selects, casillas y el panel se tocan solo en el navegador.
- 1.1: «Cuádruples mixtas» de Río de la Plata, sin precio ni etiqueta. Se tapa «1 cama libre de 8», que contradice «Completa».
- 2.1: solo el panel lateral de la ficha de Núñez Río; las fotos y los precios quedan afuera.
- 3.1: tres casillas tildadas (Julieta X., Ignacio S., Lautaro E.) y barra «Avisar a 3», sin tocarla. Filas negativas ocultas, como `K17P3`.
- 3.2: chips «Avisado hace 7/9 días» y pestaña «Decidieron esperar» (`?estado=decidieron-esperar`).
- 4.1 y 4.2: los mismos planos que P6 (sello sobre la ficha de Norte y «Quiero ser fundadora»).
- Cuadros: `storyboard/cuadros.py` → `sh marketing/instagram/produccion/P10/storyboard/render-stills.sh` (desde la raíz) → `python3 hoja.py`.

## Traspaso para producir el video (2026-12-01)

Storyboard v1 aprobado por el dueño (2026-12-01). Falta voz, ajuste de tiempos, mezcla y render. Necesita una sesión con el conector de ElevenLabs: prompt listo en `PROMPT_SESION_VOZ.md`. Mismo proceso que el traspaso de `../P9/guion.md`. Scripts listos en `storyboard/`. El paso 3 (audio en `P10.tsx`) se copia de `video/src/reel/P4.tsx`.

1. Voz: Santo, `creative_generate_speech`, `voice_id` CNBiCLtxaJJKQwl4Hq2q, `model_id` eleven_v4, `generations_count` 1. Una toma por línea de «Relato» (8 tomas), texto exacto. [calm, matter-of-fact] en 1.1 y 1.2; [warm, confident] en el resto. Nunca [excited] ni [upbeat]. Rehacer solo una toma fallida, una vez. Guardar en `video/public/hl/voz-santo/p10-1.1.mp3` … `p10-4.2.mp3`.
2. Revisión: `~/video-tools/venv/bin/python marketing/instagram/produccion/P10/storyboard/p10-timings.py` → `video/src/reel/voz-p10.json`. Revisar «EstuRed» (2.1), «avisás» (3.1) y «fundadora» (4.2).
3. Ajuste: `P10.tsx` a los tiempos de la voz, como `P4.tsx` (`Audio` de `@remotion/media`, clips por plano). Un plano por línea, captura legible 1,5–2 s, transiciones de 0,4–0,5 s, 0,3–0,6 s de silencio entre frases. Quietos ≤ 0,8 s (`video/scripts/hl-quietos.py`). 2.1 es la línea larga: alargar el plano. Toques con la palabra que los nombra. Actualizar `DUR` de `cuadros.py`.
4. Sonido: «pop» por burbuja (1.2); «clic» en el select (1.1), el mes y «Sumarme» (2.1), cada casilla y «Avisar a 3» (3.1); golpe en el sello (4.1). Efectos licenciados en `video/public/hl/sfx/` (tabla `FX` de `P4.tsx`). Música original a 110 BPM desde 2.1: `~/video-tools/venv/bin/python marketing/instagram/produccion/P10/storyboard/p10-music.py <P10_DURACION>` → `video/public/hl/musica/p10-lista-espera.wav` (probado con 916 frames).
5. Mezcla: -14 LUFS (±0,5), picos de -1 dB.
6. Render: `cd video && node ../marketing/instagram/produccion/P10/storyboard/render-p10.cjs ../marketing/instagram/produccion/P10/P10-lista-espera.mp4` (1080×1920, 30 fps). Liviana: `ffmpeg -i P10-lista-espera.mp4 -vf scale=720:1280 -c:v libx264 -crf 23 -c:a aac -b:a 128k P10-lista-espera-liviano.mp4`.
7. Control a tamaño completo: 1.1, 2.1, 3.1, 3.2 y 4.2 del MP4. Sin montos, contadores ni cupo; solo residencias `-demo`. Portada: cuadro de 1.2. Mandar el video al dueño. Archivar en `publicar/NN-P10-lista-espera/` solo con su OK definitivo.
