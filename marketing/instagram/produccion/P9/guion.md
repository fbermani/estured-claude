# P9 · Reel para estudiantes, «Antes que tu valija»: guion v2

Estado: guion v2 aprobado por el dueño (2026-12-01), con sus cambios en 3.2 y 4.1. Storyboard v1 aprobado (2026-12-01). Video producido y archivado en publicar/14-P9-comunidad/ (2026-12-02).
Fuente: `GUIONES_Y_POSTS.md` §2, §3 y §5 (P9). Modelo de formato: `../P6/guion.md` y `../P4/GUION_v1.md`.

## Cambios frente al guion original de P9

- Sin rótulo «Ejemplo» en el carrusel (dueño, 2026-11-27).
- Cierre de reel: «Creá tu cuenta y sumate ya», no «Sumate gratis». Sin 18+ en el video (dueño, v2); queda en el texto del post.
- Suma 2.2 (hábitos e intereses).
- v2 (dueño, 2026-12-01): 3.2 pasa a la comunidad de la residencia; «lo sacás cuando quieras» queda solo en el post.
- 3.1 usa el carrusel real del popup (K01): «Así vas a ver a tus posibles compañeros».
- Sin promesas de afinidad ni de elegir compañeros (`GUIONES_Y_POSTS.md` §2).
- Sin «las residencias ven tu perfil» (beneficios reales solamente).
- Ritmo de P4 v3: un plano por línea, capturas legibles 1,5–2 s, transiciones de 0,4–0,5 s. Unos 28 s.
- Escritorio en las capturas de K12 y K01: permite zoom y movimientos de cámara.

## Tono de voz

- Voz Santo. 1.1 neutral; el resto cálido y seguro, sin euforia.

## Relato

| # | Voz | Texto en pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1.1 | ¿Te mudás a Buenos Aires sin conocer a nadie? | ¿Sin conocer a nadie? | Para estudiantes | Fondo forest con textura; una valija ilustrada entra sola |
| 1.2 | Tu perfil puede llegar antes que tu valija. | Antes que tu valija | Tu perfil en EstuRed | La tarjeta de Joaquín (K12, «Así te van a ver») entra y pasa adelante de la valija |
| 2.1 | Contás de dónde sos, qué estudiás y cuándo llegás. | De dónde sos y qué estudiás | Tu perfil, en vivo | K12: acercamiento a país, universidad, carrera y «¿Cuándo querés entrar?»; la tarjeta se arma a la derecha |
| 2.2 | Sumás tus hábitos y tus intereses. | Hábitos e intereses | Vos decidís cuáles | K12: toques en «Me acuesto tarde» y «Hago deporte»; las etiquetas aparecen en la tarjeta |
| 2.3 | Y si querés, aparecés en la comunidad. | Vos elegís | Es opcional | K12: zoom al casillero «Mostrar mi perfil… en la comunidad de la web» y toque |
| 3.1 | Ahí ves a otros estudiantes que también llegan. | Otros que también llegan | Carrera, país e intereses | K01: carrusel «Así vas a ver a tus posibles compañeros», Joaquín y Lucía, desplazamiento lateral lento |
| 3.2 | Y cuando la residencia activa la comunidad, vas a poder saber quiénes podrían ser tus compañeros. | Tus posibles compañeros | En las residencias que activan la comunidad | K07 recapturada: habitaciones de Residencia Norte con residentes, bandera, edad y carrera; desplazamiento lento. Sin el panel de cifras |
| 4.1 | Creá tu cuenta y sumate ya. | Creá tu cuenta y sumate ya | Gratis · Link en la bio | Logo y acción, sin captura del popup |

Partes: 1 = problema, 2 = perfil, 3 = comunidad, 4 = acción. Unos 28 s; 3.2 es la línea larga.

## Portada y sonido

- Portada: cuadro de 1.2, tarjeta de Joaquín y «Antes que tu valija».
- Sonido: «clic» en cada toque de 2.2 y 2.3; «whoosh» en la entrada de la tarjeta (1.2); música de P4 desde 1.2.

## Texto del post

> ¿Te mudás a Buenos Aires sin conocer a nadie?
> En EstuRed armás tu perfil: de dónde sos, qué estudiás, cuándo llegás, tus hábitos y tus intereses. Si querés, aparece en la comunidad de la web y ves a otros estudiantes que también llegan.
> Es opcional y para mayores de 18. Lo sacás cuando quieras.
> Si acompañás a alguien que se muda, compartíselo.
> Sumate antes de la apertura: creá tu cuenta desde el link en la bio.
>
> #EstuRed #ResidenciaEstudiantil #EstudiarEnBuenosAires #MudarseABuenosAires #EstudiantesLatinoamericanos

## Capturas

- Solo staging (https://estured.vercel.app), sin difuminar. Todo ficticio: Joaquín (Salta, Argentina), Lucía (Uruguay).
- K12 sale de la cuenta `seed-preap-joaquin@estured.test` (`../CAP/guion.md`).
- 2.1 a 2.3 piden estados nuevos de K12: formulario a medio completar, etiquetas sin tildar y casillero sin tildar. Se recapturan para el storyboard.
- 3.2: K07 se recaptura. El panel de escritorio cambió el 2026-12-01 (cifras, frase y países) y la captura del 27/11 muestra «34 actuales». Se encuadran solo las habitaciones.
- Sin cupo de fundadoras ni contadores. Banderas solo latinoamericanas: revisar las de Norte (Perú, Venezuela, Ecuador, Argentina, Brasil en K07).

## Comprobado en la app

- 2.1 y 2.2: campos y etiquetas de `components/preapertura/ProfileForm.tsx`; la tarjeta «Así te van a ver» se arma en vivo.
- 2.3: casillero opcional y sin tildar; un menor lo ve deshabilitado («Disponible desde los 18 años»).
- 3.1: carrusel público `MiniCommunityRail` del popup; solo estudiantes 18+ con el casillero tildado (`lib/preapertura/communityRailData.ts`).
- 3.2: comunidad de la residencia en `/residencias/[slug]/comunidad`, solo si la residencia la activa y con residentes que eligen mostrarse (`GUIONES_Y_POSTS.md` §2).
- Post: al guardar con el casillero destildado, la tarjeta sale del carrusel al instante (`revalidateTag`).

## Antes de publicar

- Asesor legal: difundir en Instagram la comunidad pública (`GUIONES_Y_POSTS.md` §2).
- Riesgo aceptado por el dueño (2026-12-02): se publica con la voz Santo del plan gratuito, sin licencia comercial de ElevenLabs.

## Storyboard v1 (aprobado, 2026-12-01)

`storyboard/storyboard.png`: 16 cuadros, 906 frames (30,2 s, tiempos provisionales hasta tener la voz). Sin voz ni música.

- Composición: `video/src/reel/P9.tsx`, con entrada propia `video/src/reel/p9-index.tsx` (id `P9-comunidad`). No está en `Root.tsx`. Usa `Titulo`, `Tarjeta` y `Lienzo` exportados de `P6.tsx`.
- Capturas: `storyboard/capturar-p9.mjs` (staging; `node --env-file=.env.local …`, con `k12` o `k07` para una sola) → `capturas/`. `storyboard/prep-p9.py` recorta a `video/public/hl/p9`.
- K12: el formulario de Joaquín se toca solo en el navegador (sin guardar). Estados: a medio completar, sin hábitos, casillero sin tildar y lleno. Los cambios en pantalla son parches y cruces entre esas capturas.
- K07: comunidad de Residencia Norte con la sesión de Camila. Solo las habitaciones individuales, sin el panel de cifras. Banderas: Perú, Venezuela, Ecuador, Argentina, Brasil, Bolivia.
- 3.1: carrusel del popup de K01 (2026-11-27): Joaquín y Lucía.
- 1.1 y 1.2: valija ilustrada en SVG, colores de marca.
- Cuadros: `storyboard/cuadros.py` → `sh marketing/instagram/produccion/P9/storyboard/render-stills.sh` (desde la raíz) → `python3 hoja.py`.

## Traspaso para producir el video (2026-12-01)

Storyboard v1 aprobado por el dueño (2026-12-01). Falta voz, ajuste de tiempos, mezcla y render. Necesita una sesión con el conector de ElevenLabs: prompt listo en `PROMPT_SESION_VOZ.md`. Scripts listos en `storyboard/`: `p9-timings.py`, `p9-music.py` (probado con 906 frames) y `render-p9.cjs`. El paso 3 (audio en `P9.tsx`) se copia de `video/src/reel/P4.tsx`.

1. Voz: Santo, `creative_generate_speech`, `voice_id` CNBiCLtxaJJKQwl4Hq2q, `model_id` eleven_v4, `generations_count` 1. Una toma por línea de «Relato» (8 tomas), texto exacto. Etiqueta [calm, matter-of-fact] en 1.1; [warm, confident] en el resto. Nunca [excited] ni [upbeat]. Rehacer solo una toma fallida, una vez. Guardar en `video/public/hl/voz-santo/p9-1.1.mp3` … `p9-4.1.mp3`.
2. Revisión: `~/video-tools/venv/bin/python marketing/instagram/produccion/P9/storyboard/p9-timings.py`. Whisper medium a ciegas y tiempos por palabra → `video/src/reel/voz-p9.json`. Revisar «EstuRed» (1.2), «comunidad» (2.3 y 3.2) y «sumate ya» (4.1).
3. Ajuste: `P9.tsx` a los tiempos de la voz, como `P4.tsx` (`Audio` de `@remotion/media`, clips por plano). Un plano por línea, captura legible 1,5–2 s, transiciones de 0,4–0,5 s, 0,3–0,6 s de silencio entre frases. 3.2 es la línea larga: alargar el plano, no apurar la voz. Los toques (2.1, 2.2, 2.3) y los parches van con la palabra que los nombra. Cierre 4.1 de unos 3 s. Quietos ≤ 0,8 s (`video/scripts/hl-quietos.py`). Actualizar `DUR` de `cuadros.py`.
4. Sonido: «whoosh» en la entrada de la valija (1.1) y de la tarjeta (1.2); «clic» en cada toque de 2.1, 2.2 y 2.3. Efectos ya licenciados en `video/public/hl/sfx/` (tabla `FX` de `P4.tsx`). Música original a 110 BPM desde 1.2: `~/video-tools/venv/bin/python marketing/instagram/produccion/P9/storyboard/p9-music.py <P9_DURACION>` → `video/public/hl/musica/p9-comunidad.wav`.
5. Mezcla: -14 LUFS (±0,5), picos de -1 dB.
6. Render por API (la CLI falla): `cd video && node ../marketing/instagram/produccion/P9/storyboard/render-p9.cjs ../marketing/instagram/produccion/P9/P9-comunidad.mp4`. Salida: `produccion/P9/P9-comunidad.mp4` (1080×1920, 30 fps) y `P9-comunidad-liviano.mp4` (720×1280).
7. Control: abrir a tamaño completo 2.1, 2.2, 2.3, 3.1, 3.2 y 4.1 del MP4. Sin contadores ni cupo; solo residencias `-demo` y banderas latinoamericanas. Portada: cuadro de 1.2. Mandar el video al dueño. Archivar en `publicar/NN-P9-comunidad/` solo con su OK definitivo.
