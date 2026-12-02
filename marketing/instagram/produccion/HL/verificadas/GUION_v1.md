# «Verificadas» v1: guion y storyboard

Estado: guion y storyboard v2 aprobados por el dueño (2026-12-02). Video con voz y música producido (34,5 s, -14 LUFS), pendiente del OK definitivo. Historia 5 reemplazada: «Se renueva cada año» sale (en la preapertura no aplica y es difícil de sostener).
Fuente: `HISTORIAS_DESTACADAS.md` §7 y `produccion/P5/guion.md` §3. Referencia de formato: `produccion/HL/costos/GUION_v2.md`.

## Tono de voz

- Voz Santo, calma y segura; etiqueta [calm, matter-of-fact] en 1.1 y [warm, confident] en el resto.
- Sin renovación anual, sin contadores, sin precios ni nombres.
- Capturas de staging, residencias `-demo`, sin fotos de residencias reales.

## Relato

| # | Voz | Pantalla | Apoyo | Qué se ve |
|---|---|---|---|---|
| 1.1 | ¿Qué significa que una residencia sea Verificada? Te lo mostramos. | ¿Qué significa «Verificada»? | Te lo mostramos en cuatro pantallas | K05: ficha con el sello y una lupa sobre el sello |
| 2.1 | Cada residencia se visita en persona antes de publicarse. | Vamos en persona | Antes de publicar cada residencia | K05: el sello «Verificada» se estampa en la ficha |
| 3.1 | Controlamos la identidad de quien responde por ella, | Qué revisamos | Identidad, ubicación y fotos, mediante control presencial | K04: bloque «Residencia verificada», identidad resaltada |
| 3.2 | comprobamos que funcione en esa dirección | Dónde está | Dirección comprobada | Mapa «Dónde queda»: acercamiento al pin |
| 3.3 | y comparamos las fotos con el lugar. | Fotos y lugar | Comparados en la visita | Una foto de la galería en pantalla completa |
| 4.1 | Entonces, ¿qué significa «Verificada»? Que con EstuRed podés reservar con seguridad y confianza. | Reservá con seguridad y confianza | Entonces, ¿qué significa «Verificada»? · Sabés qué se revisó | Ficha de Norte: bloque «¿Te ves viviendo acá?» con el cursor sobre «Elegir habitación», sin clic (captura de P5 5.1) |
| 5.1 | Sumate antes de la apertura y enterate primero. | Sumate y enterate primero | Antes de la apertura | K05 y logo. Sticker link `/preregistro`: «Sumate gratis» |

Historias: 1 = gancho, 2 = visita, 3 = qué se revisa (3 planos, cada uno con la aclaración al pie), 4 = beneficio, 5 = acción de preapertura.

## Voces

- Reusadas de P5 (`video/public/hl/voz-santo/`): `p5-3.1.mp3`, `p5-3.2.mp3`, `p5-3.3.mp3`.
- Nuevas: 1.1, 2.1, 4.1 y 5.1 (4 tomas).

## Notas

- «Qué no cubre» sale como historia (decisión del dueño, 2026-12-02): no se quiere destacar. Va como aclaración al pie de 3.1, 3.2 y 3.3, solo en pantalla: «La verificación no es garantía de calidad, de convivencia ni de aspectos legales.»
- 4.1 pasa a ser el beneficio. El texto de la voz lo propuso el dueño como ejemplo.
- Los titulares 3.2 y 3.3 («Dónde está», «Fotos y lugar») son rótulos de plano de P5 dentro de la historia 3, cuyo titular de §7 es «Qué revisamos».
- Solo la historia 5 dice «antes de la apertura». Al abrir se reemplaza solo esa.
- Duración provisional: unos 33 s en total (se ajusta a la voz).
- Composición: `video/src/hl/Verificadas.tsx` (entrada `video/src/hl/verificadas-index.tsx`).
