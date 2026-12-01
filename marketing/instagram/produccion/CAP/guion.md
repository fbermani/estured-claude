# CAP: capturas de la app para Instagram

Pieza interna. Cerrada con OK del dueño el 2026-11-27. No se publica. Alimenta P1 a P12 y las destacadas.

## Qué hay
- `export/`: PNG de K01 a K19, cada código en celular (390×844, 3x) y escritorio (1440×900, 2x). `-completa` = página entera.
- Escritorio para carruseles; celular para reels e historias.
- `capturar.mjs`: rehace todas o algunas (`node --env-file=.env.local marketing/instagram/produccion/CAP/capturar.mjs K04`).
- `fotos/`: ilustraciones planas de 10 ambientes en 6 paletas (`escenas.mjs`, `render.mjs`, `png/`).
- `_hoja.mjs`: arma hojas de contacto para revisar.

## Fuente de datos
- Staging (`estured.vercel.app`) sobre `estured-dev`. Nunca producción.
- Solo residencias ficticias (`slug` termina en `-demo`). Las del CRM se ocultan al capturar.
- Fotos: ilustraciones planas cargadas con `scripts/seed-demo-instagram-fotos.mjs` (quitar con `--remove`).
- Desde 2026-11-29, Norte y Río de la Plata usan solo fotos de stock (`scripts/seed-demo-fotos-stock.mjs`; con `--remove` vuelven las ilustraciones).
- Lista de espera: `scripts/seed-demo-waitlist.mjs` en Río de la Plata.
- K12: cuenta ficticia `seed-preap-joaquin@estured.test`, con enlace mágico sin contraseña.

## Limpieza al capturar
- Sin difuminado: todo es ficticio (decisión del dueño, 2026-11-26).
- Contadores ocultos: resultados, cifras por filtro, cupo de fundadoras, insignias «99+».
- Barra demo, chips «Simular usuario» y residencias de tests ocultos.
- Estados positivos: `scripts/seed-demo-instagram-estados.mjs` (propuestas pendientes y plazo de pago vigente; correrlo antes de recapturar, deshacer con `--remove`).

## Sesiones demo vencidas
- Si la sesión guardada venció, la captura sale deslogueada y marca ✓ igual.
- Borrá `$TMPDIR/estured-cap-auth/<rol>.json` y repetí. Mirá siempre el PNG.

## Banderas (DR67 k)
- Perfiles ficticios: solo banderas latinoamericanas, mayoría Argentina, Ecuador, Brasil, Venezuela y Perú.
- K07 recapturada el 2026-11-27 (celular y escritorio).
- Cambio en `estured-dev`, Residencia Norte: Emiliano A. Chile → Perú (Arequipa), Gonzalo C. Bolivia → Venezuela (Valencia), Marcos L. Chile → Brasil (Curitiba).
- Si se vuelve a sembrar la comunidad, revisá esas banderas antes de capturar.

## Índice
| Código | Archivos | Nota |
|---|---|---|
| K01 | popup celular y escritorio | Cupo de fundadoras oculto |
| K02 | búsqueda lista, grilla y mapa | Pines del mapa sin nombres. `K02-busqueda-mapa-sin-montos-escritorio` (`K02P2`): pines como puntos, para P2 |
| K03 | filtros | `K03-filtros-elegidos-escritorio` (`K03P2`): cuatro filtros elegidos, para P2 |
| K04 | ficha Residencia Norte | Portada: living. `K04-ficha-sin-precio-escritorio` (`K04P2`), para P2 |
| K05 | sello en la ficha | Mismo encuadre que el inicio de K04 |
| K06 | reglas, tarifas, preguntas | `K06-preguntas-angostas-escritorio` (`K06P3`), para P3 |
| K07 | comunidad de la residencia | |
| K08 | solicitud: paso 1 y paso 2 | No se envió nada |
| K09 | seguimiento | Lucía, Río de la Plata, «Reserva confirmada» |
| K10 | comprobante | |
| K11 | propuestas del familiar y panel del familiar | 2 propuestas pendientes |
| K12 | perfil de preapertura y Mi lugar | |
| K13 | guías | |
| K14 a K17 | panel, solicitudes, disponibilidad, lista de espera | K15: «Vence en 47 h»; K17 en Río de la Plata. `K15-solicitud-positiva` y `K17-lista-positiva` (`K15P3`, `K17P3`), para P3 |
| K18 | compartir ficha | `K18-compartir-sin-montos` (`K18P3`) y `K18-vista-previa-link.jpg` (`K18V`: imagen del link, trae montos arriba), para P3 |
| K19 | fundadoras | `K19-fundadoras-15` (`K19P3`), para P3 |

## Pendiente
- Marcos: los agrega cada pieza. E7 está retirado (dueño, 2026-11-27).
