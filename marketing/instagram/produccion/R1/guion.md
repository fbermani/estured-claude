# R1 · «Ruleta de roomies» (reel e historias, 20,2 s)

Estado: video aprobado (2026-12-07), en `publicar/22-R1-ruleta-roomies`. Historias programadas el 7/12 13:30; falta el reel. La v1 se descartó: eran diapositivas animadas.

## Idea
Juego de pausa con compañeros de cuarto inventados. Frena. La tarjeta gira en 3D y aparece una habitación de Comunidad.
Venta: antes de mudarte podés saber quiénes podrían ser tus compañeros.

| # | Seg | Voz (Santo, después del OK) | Texto en pantalla | Qué se ve |
|---|---|---|---|---|
| 1 | 0–1,5 | Pausá el video. | Pausá: ¿qué roomies te tocan? | Máquina ya girando: 4 camas, 4 personajes |
| 2 | 1,5–6 | (efectos) | Un apodo por personaje: Cocina a las 3 AM · Ceba mate todo el día · Canta en la ducha · Madruga a las 6 · Estudia con música · Presta el cargador | Cada cama cambia sola; es una cuádruple |
| 3 | 6–8 | ¿Te vas a mudar a ciegas? | ¿Te mudás a ciegas? | Frena en seco; quedan 4 siluetas con «?» |
| 4 | 8–13 | En EstuRed podés ver quiénes podrían ser tus compañeros. | Mirá quiénes podrían ser tus compañeros · En las residencias que activan la comunidad | Giro 3D: aparece la habitación real (4 perfiles, banderas, carreras); la cámara recorre uno por uno |
| 5 | 13–17 | La convivencia también se elige. Creá tu cuenta y sumate ya. | La convivencia también se elige · Creá tu cuenta y sumate ya | Logo |

## Puesta v2 (storyboard aprobado 2026-12-07)
Video: `storyboard/r1-video.mp4` (20,2 s, 606 f, voz de Santo, `r1-music.py`, `video/src/reel/r1/sonido.tsx`). Storyboard: `storyboard/storyboard.png`. Personajes: `personajes.md`.
- 0–5 s: el cuarto es la máquina. Dos cuchetas = cuatro camas; cada cama es un tambor con desenfoque de movimiento y rebote. Etiquetas con el apodo.
- 5–6,6 s: freno en seco con golpe de cámara; apagón de la guirnalda; cuatro siluetas «?».
- 6,6–14,6 s: el cuarto gira en 3D; el dorso es el mismo cuarto con cuatro camas de costado (misma manta que en el frente). Cada «?» gira y deja ver el avatar con bandera ampliado de la captura, con nombre, edad y carrera recortados de su fila. Cuarto completo quieto 2,5 s.
- 14–20,2 s: cierre en naranja con logo; el cuarto vuelve a subir como en el cuadro 0 (bucle).
Frames (30 fps): frenadas con apodo A20 B30 C40 D50 A74 B88 C102 · freno 150 · apagón 153 · giro 199 · perfiles 256/286/316/346 · completo 362 · convivencia 433 · logo 447 · «Creá tu cuenta» 451 · «sumate» (voz) 518 · bucle 591.
Desvíos: apodos sin cifras («Chef de madrugada», «Madruga más que el sol»); el bloque 4 dura unos 8 s; duración 20,2 s; el círculo y la inicial del avatar se dibujan.

## Texto del post
Pausá y contame en los comentarios qué roomie te tocó.
Es un juego. En las residencias que activan la comunidad vas a poder ver quiénes podrían ser tus compañeros antes de mudarte.
Mandáselo a quien se muda con vos.
Sumate antes de la apertura desde el link en la bio.

#EstuRed #ResidenciaEstudiantil #EstudiarEnBuenosAires #MudarseABuenosAires

## Capturas
`video/public/hl/r1/cuarto.png`: comunidad demo en staging, habitación cuádruple, datos ficticios. Script: `storyboard/capturar-r1.mjs`.
