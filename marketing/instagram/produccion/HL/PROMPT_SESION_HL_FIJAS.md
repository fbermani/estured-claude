# Prompt: 14 historias fijas de HL (Guías, Familias, Fundadoras)

Sesión nueva en la raíz del repo. Modelo Sonnet, esfuerzo medio. Pegá el bloque de abajo.

```text
Producí las 14 historias de imagen fija de tres destacadas de Instagram de EstuRed y dejalas listas para publicar. Respondé en español rioplatense, frases cortas. No pidas confirmaciones intermedias: ejecutá y mostrame el resultado una sola vez.

LEÉ ANTES (solo esto, con offset/limit si hace falta)
1. marketing/instagram/HISTORIAS_DESTACADAS.md: §1 reglas, §2 portadas, §5 Guías, §6 Familias, §8 Fundadoras. Los titulares, apoyos, capturas (K) y stickers están ahí: no los cambies ni inventes.
2. marketing/instagram/BRAND_KIT.md: colores, tipografías, texturas, ubicación §10.1.
3. marketing/instagram/GUIONES_Y_POSTS.md §1 y §7 (reglas y códigos de captura).
4. marketing/instagram/plantillas/carrusel/ (carrusel.css, render.mjs): copiá el enfoque HTML + Playwright.
5. marketing/instagram/publicar/05-HL-costos/ (texto.md y portada.png): es el formato exacto de archivo que tenés que replicar.

QUÉ PRODUCIR
- 14 PNG de 1080×1920 (contenido dentro de 1080×1420; margen seguro arriba y abajo para la interfaz de Instagram): Guías 5, Familias 5, Fundadoras 4.
- Una sola plantilla HTML con las tres destacadas (diseño de historia fija: titular grande, apoyo corto, captura de celular dentro de un marco, textura de fondo, marca EstuRed discreta). Una idea por historia. Sin rótulo E7. Sin contadores, cupos restantes, precios ni nombres propios.
- 3 portadas de destacada, 1080×1080, mismo estilo que publicar/05-HL-costos/portada.png y grilla-portadas.html: Guías (libro abierto), Familias (casa con dos figuras), Fundadoras (casa con estrella). Usá el color que usaron «Cómo funciona» y «Costos» (el cambio a forest oscuro sigue pendiente: no lo decidas).
- Las historias no llevan stickers dibujados: se agregan desde Instagram. Documentá cada sticker (tipo, texto, link con UTM) en texto.md.

CAPTURAS
- Fuente: produccion/CAP/export/ (K13 Guías, K11 vista familiar, K01 popup, K19 Fundadoras, K18 compartir ficha). Usá las versiones de celular.
- Si falta una o muestra contador, cupo, barra demo, precios reales o datos que no cumplan las reglas, recapturala con produccion/CAP/capturar.mjs contra staging (estured.vercel.app, nunca localhost ni producción). Estados positivos, sin difuminar, perfiles ficticios mayores de 18, banderas solo latinoamericanas, nunca fotos de residencias reales.
- Fundadoras: verificá que /fundadoras diga 15 lugares y ocultá el contador de cupo.
- Familias 3 y 4: antes de producirlas, revisá el copy contra /preregistro/familiar y los Términos. Si hay una discrepancia, parate y avisame.

LINKS DE LOS STICKERS
- Formato: ruta + ?utm_source=instagram&utm_medium=destacada&utm_content=<código> con códigos hl-guias, hl-familias, hl-fundadoras.
- Verificá que cada ruta responde 200 en staging antes de documentarla. Guías: las 5 rutas de §5. Familias: /preregistro/familiar. Fundadoras: /fundadoras.

ARCHIVO FINAL (solo después de mi OK definitivo sobre la hoja de revisión)
- Carpetas con los próximos números libres de marketing/instagram/publicar/ (hoy el último es 09): NN-HL-guias, NN+1-HL-familias, NN+2-HL-fundadoras.
- Dentro de cada una: 01.png…0N.png en orden, portada.png y texto.md.
- texto.md, mismo esquema que publicar/05-HL-costos/texto.md: formato, cómo subirla paso a paso, sticker de ubicación «Buenos Aires, Argentina» en la primera historia, tabla de stickers con link y UTM, nombre de la destacada y texto alternativo de cada historia. Sin la advertencia de ElevenLabs (no hay voz).
- Mientras no haya OK, dejá todo en marketing/instagram/produccion/HL/<destacada>/ (no en publicar/).

CONTROL DE CALIDAD (sin iterar a ciegas)
1. Renderizá todo en un solo comando y armá UNA hoja de revisión con las 14 miniaturas + 3 portadas.
2. Abrí solo 3 imágenes a tamaño completo (una por destacada, la de más texto) y revisá: texto cortado, contraste, márgenes seguros, capturas nítidas, textura visible (fondos nunca planos).
3. Corregí todo lo que veas en una sola pasada y mostrame la hoja final. Recién ahí te pido el OK.

AL CERRAR
- Actualizá la fila HL de marketing/instagram/PRODUCCION.md y el estado en HISTORIAS_DESTACADAS.md (una línea cada uno).
- No commitees: esos archivos tienen ediciones de otras sesiones. Listame los archivos nuevos que creaste.
- No toques el código de la app, ni main, ni producción.
```
