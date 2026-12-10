# Producción de Instagram: una pieza por chat

Documento vivo, 2026-11-25. Decisión del dueño: guion y producción de cada posteo en chats aparte, uno a uno, con Opus 5.5.

## 1. Cómo trabajar
1. Abrí un chat nuevo en la carpeta de este proyecto.
2. Elegí Opus 5.5 en el selector de modelo. Esfuerzo: alto en las piezas que crean plantillas, medio en el resto.
3. Pegá el pedido de §2 con el código de la pieza.
4. Aprobá el guion antes de producir.
5. Trabajá un chat por vez: comparten carpeta y archivos.

## 2. Pedido para pegar

Empezá por CAP: las demás piezas dependen de las capturas.

```text
Producí la pieza CAP de Instagram de EstuRed.
Leé marketing/instagram/PRODUCCION.md, BRAND_KIT.md, las reglas de GUIONES_Y_POSTS.md §1 y la fuente de esa pieza (tabla de §2).
Primero mostrame el guion final o el plan y esperá mi aprobación. Después producí.
Al cerrar, actualizá el estado en PRODUCCION.md.
No uses el agente ilustrador ni personajes.
```

| Código | Fuente de la pieza |
|---|---|
| CAP | `GUIONES_Y_POSTS.md` §7 |
| HL | `HISTORIAS_DESTACADAS.md` |
| P1 a P3 | `GUIONES_Y_POSTS.md` §4 |
| P4 a P12 | `GUIONES_Y_POSTS.md` §5 |

**CAP (hecho):** fotos = ilustraciones planas (`scripts/seed-demo-instagram-fotos.mjs`); índice en `produccion/CAP/guion.md`. **CAP escribe datos.** Solo en `estured-dev`, nunca en producción. Sin Sin Fronteras ni residencias del CRM. Fotos: ilustraciones planas, nunca de residencias reales.

## 3. Qué entrega cada chat

| Pieza | Guion final | Producción |
|---|---|---|
| Carrusel | Texto exacto por diapositiva, texto del post, hashtags (3 a 5), texto alternativo | PNG 1080×1350 |
| Reel | Tabla por segundo, voz, texto en pantalla, sonidos, portada, texto del post, hashtags | MP4 1080×1920 y portada PNG |
| Historias | Texto final, captura, sticker y link por historia | PNG 1080×1920 y portadas |

- Carpeta: `marketing/instagram/produccion/<código>/`, con `guion.md`, fuentes y `export/`.
- Herramienta sugerida para imágenes: HTML con Playwright, como `brand/muestra.html`.
- Herramienta sugerida para reels: Remotion (`video/`). Confirmala en P4.
- Control final: `BRAND_KIT.md` §10 y `GUIONES_Y_POSTS.md` §1.
- Videos: no los subas a git sin acordarlo.
- Carpeta de publicación: `marketing/instagram/publicar/NN-<código>-<nombre>/`, con diapositivas `01.png…` y `texto.md` (texto del post, hashtags, texto alternativo).
- Una pieza entra a `publicar/` solo con el OK definitivo del dueño. CAP es material interno y no entra.

## 4. Orden y estado

| Orden | Código | Pieza | Depende de | Estado |
|---|---|---|---|---|
| 0 | CAP | Residencia de ejemplo y capturas K01 a K19 | Fotos propias o autorizadas | Hecho (2026-11-27). Índice: `produccion/CAP/guion.md` |
| 1 | P1 | Carrusel familias. Crea la plantilla de carrusel | CAP | Hecho (2026-11-27). En `publicar/01-P1-familias/`. Guion: `produccion/P1/guion.md`. Plantilla: `plantillas/carrusel/` |
| 2 | P2 | Carrusel estudiantes | CAP | Hecho (2026-11-27). En `publicar/02-P2-estudiantes/`. Guion y plantilla: `produccion/P2/guion.md` |
| 3 | P3 | Carrusel residencias | CAP | Hecho (2026-11-27). En `publicar/03-P3-residencias/`. Guion: `produccion/P3/guion.md` |
| 4 | HL | 6 portadas y 29 historias (`HISTORIAS_DESTACADAS.md`) | CAP | En curso: historias en video con voz, música y efectos (Remotion, `video/src/hl/`). «Cómo funciona» v5.3 aprobada (2026-11-29), archivada en `publicar/04-HL-como-funciona/`: guion v5 y storyboard aprobados, sin la línea del fee (pasa a «Costos»), voz Santo (ElevenLabs v4), sello real de la web, capturas de staging, `produccion/HL/como-funciona/`. «Costos» aprobada (2026-11-29), archivada en `publicar/05-HL-costos/`: 6 historias, portada y voz Santo, `produccion/HL/costos/`. Resto (dueño, 2026-12-02): «Guías», «Familias» y «Fundadoras» en imagen fija: 14 historias y 3 portadas listas en `produccion/HL/<destacada>/`, hoja en `produccion/HL/fijas/hoja-revision.png`, aprobadas (2026-12-02) y archivadas en `publicar/10-HL-guias`, `11-HL-familias` y `12-HL-fundadoras`; «Verificadas» aprobada (2026-12-02), archivada en `publicar/15-HL-verificadas/`: 5 historias con voz Santo, portada y completo de 34,5 s, `produccion/HL/verificadas/` |
| 5 | P4 | Reel filtros. Crea la plantilla de reel y define la voz | CAP | Hecho (2026-11-30): video v3 de 26,3 s en `publicar/06-P4-filtros/`. Guion: `produccion/P4/GUION_v1.md`. Motor: `video/src/reel/`. Riesgo aceptado por el dueño (2026-12-02): se publica con la voz Santo del plan gratuito, sin licencia comercial de ElevenLabs. |
| 6 | P5 | Carrusel verificación | CAP | Hecho (2026-11-30): carrusel de 6 en `publicar/07-P5-verificacion/`. Guion: `produccion/P5/guion.md`. Reel: storyboard v2 aprobado (2026-11-30), falta voz, música y render; traspaso en `produccion/P5/guion.md` al final. Historias pendientes |
| 7 | P6 | Reel consultas repetidas | P4 | En curso: guion v2 aprobado (2026-11-30), `produccion/P6/guion.md`. Storyboard v1 aprobado (2026-12-01). Falta voz, música y render: traspaso al final de `produccion/P6/guion.md` |
| 8 | P7 | Carrusel ficha por dentro (era reel; el reel queda para después) | CAP | Hecho (2026-12-01): carrusel de 8 en `publicar/08-P7-ficha-por-dentro/`. Guion: `produccion/P7/guion.md`. Reel pendiente |
| 9 | P8 | Carrusel checklist | CAP | Hecho (2026-12-01): carrusel de 7 en `publicar/09-P8-checklist/`. Guion: `produccion/P8/guion.md` |
| 10 | P9 | Reel comunidad | P4 | En curso: guion v2 aprobado (2026-12-01), `produccion/P9/guion.md`. Storyboard v1 aprobado (2026-12-01). Falta voz, música y render: traspaso al final de `produccion/P9/guion.md` |
| 11 | P10 | Reel lista de espera | P4 | Hecho y archivado (2026-12-02) en `publicar/16-P10-lista-espera/` (video 32,8 s, portada, texto). Historial:  guion v1 aprobado (2026-12-01), `produccion/P10/guion.md`. Storyboard v1 aprobado (2026-12-01). Falta voz, música y render: traspaso al final de `produccion/P10/guion.md` y prompt en `produccion/P10/PROMPT_SESION_VOZ.md` |
| 12 | P11 | Carrusel antes de viajar (guías 02, 03 y 07). Reemplaza al P11 original, acompañar (`archivo/`) | Plantilla de P1 | Aprobado y archivado (2026-12-02) en `publicar/17-P11-antes-de-viajar/` (7 diapositivas, texto y alt). Historial: guion v2 aprobado (2026-12-01), carrusel v1 en `produccion/P11/export/`. Decisión 3 nueva: «Mirá qué incluye y viajá liviano». Falta el OK definitivo |
| 13 | P12 | Carrusel pagos. Plantilla naranja | CAP | Listo, archivado en `publicar/18-P12-pagos/` (2026-12-02) |

Este es el orden de producción. El de publicación, por importancia, está en `GUIONES_Y_POSTS.md` §3.

**Para abrir la cuenta hacen falta:** avatar, bio, P1 a P3 y las seis destacadas. Y el popup abierto en producción.

Las historias diarias (`GUIONES_Y_POSTS.md` §6) se producen por semana, después de P4.

## 5. Decisiones pendientes
- Voz: definitiva «Santo» (ElevenLabs v4), masculina joven argentina, elegida para siempre el 2026-11-28. Tono: problema neutral, solución segura, sin euforia. Reemplaza a Cande.
- Flujo de video: guion numerado en el chat → storyboard → video, cada paso con OK del dueño.
- Color de las portadas de destacadas (HL). La muestra usa forest oscuro.
- Segundo link «Soy residencia» en la bio.
- Titular de los popups: alinear o no con las portadas.

En el chat de estrategia quedan: métricas, plan de lanzamiento y automatización (`ESTRATEGIA_INSTAGRAM.md` §5).
