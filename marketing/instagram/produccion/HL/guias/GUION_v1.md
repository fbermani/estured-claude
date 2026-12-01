# «Guías» v1: borrador de guion

Estado: borrador (2026-11-29). El dueño suma la guía 07. Pieza en pausa: el dueño prioriza otra pieza para la preapertura. Sin storyboard ni video.
Nota: `/guias` sigue abierta en la preapertura de producción (DR42.2–DR42.3, `next.config.ts`).
Modelo de tono y formato: `../como-funciona/GUION_v5.md` y `../costos/GUION_v2.md`. Fuente: `HISTORIAS_DESTACADAS.md` §5 y `content/guias/`.

## Tono de voz

- Voz Santo, tono de la toma A: calma, segura, sin euforia.
- Gancho (1.1) neutral; el resto cálido y seguro.
- Sin montos, plazos ni contadores: una destacada dura meses.
- «Gratis» solo en la voz; nunca como sello en pantalla.

## Relato

| # | Voz | Texto en pantalla | Qué se ve |
|---|---|---|---|
| 1.1 | Mudarte a estudiar trae muchas preguntas. | muchas preguntas | Preguntas que caen: «¿Qué barrio?», «¿Qué papeles necesito?», «¿Cómo convivo?» (guías 01, 02 y 04) |
| 1.2 | Por eso armamos guías gratis para cada momento. | para cada momento | Centro de Guías, «¿En qué momento estás?» con las etapas (escritorio). Sticker link `/guias` |
| 2.1 | Antes de elegir residencia, mirá ubicación, habitaciones, reglas y costos. | Cómo elegir residencia | Guía 01 (celular) que pasa a la ficha de Residencia Norte con sus fotos: habitaciones y reglas (escritorio) |
| 2.2 | Y repasá sus preguntas antes de confirmar. | antes de confirmar | Tipografía: las preguntas del «Checklist antes de confirmar», tomadas del texto de la guía. Sticker link guía 01 |
| 3.1 | ¿Residencia o departamento compartido? Te contamos por qué conviene empezar por la residencia. | ¿Residencia o departamento? | Guía 07 (celular) que pasa a los espacios comunes de Río de la Plata con sus fotos (escritorio) |
| 3.2 | Convivir, crear vínculos y ganar autonomía, con una red de contención. | con una red de contención | Lista de habilidades de la guía. Sticker link guía 07 |
| 4.1 | ¿Te mudás a Buenos Aires? Documentos, movilidad y primer mes, paso a paso. | paso a paso | Hub en escritorio, etapa «Estoy por viajar», que pasa al índice «En esta guía» de la guía 02 (celular). Sticker link guía 02 |
| 5.1 | Seis errores comunes al mudarte, y cómo evitarlos desde el primer día. | Seis errores comunes | Guía 03: los seis títulos pasan rápido (celular). Sticker link guía 03 |
| 6.1 | Ya en la residencia, organizá tu semana y conviví mejor. | Estudiar y convivir | Guía 04 (celular) que pasa a las reglas de Río de la Plata (escritorio) |
| 6.2 | Y cinco puntos para charlar con tus compañeros. | cinco puntos para charlar | Tipografía: silencio, limpieza, visitas, espacios y desacuerdos, tomados de «Tu miniacuerdo de convivencia». Sticker link guía 04 |
| 7.1 | Para familias: cómo acompañar la nueva etapa con acuerdos. | acompañar con acuerdos | Guía 05, «Acompañar autonomía» (celular) que pasa al vínculo familiar del panel de Camila (escritorio). Sticker link guía 05 |
| 8.1 | Sumate antes de la apertura y enterate primero. | Sumate antes de la apertura | Logo y acción. Sticker link `/preregistro`: «Sumate gratis» |

Historias: 1 = gancho y hub, 2 a 7 = una guía cada una, 8 = acción de preapertura. Unos 55 s.
Orden por etapa, igual que «¿En qué momento estás?»: buscando (2, 3), por viajar (4, 5), ya vivo (6), familias (7).

## Cambios frente a `HISTORIAS_DESTACADAS.md` §5 (a confirmar)

- Suma la guía 07, publicada y fuera del doc.
- Orden por etapa en lugar del orden del doc.
- Gancho propio (1) y cierre separado (8), como «Costos».

## Historia 8 separada

- La única con «antes de la apertura». Al abrir, se reemplaza solo esa.
- Composición propia en Remotion, con el texto como parámetro.

## Capturas

- Solo staging (https://estured.vercel.app), estudiante demo logueado, sin difuminar.
- Fichas: Residencia Norte y Río de la Plata (-demo), con las fotos nuevas.
- Guías en celular; fichas, hub y panel en escritorio.

## Comprobado en la app

- 1.1: preguntas que responden las guías 01 (ubicación), 02 (documentación) y 04 (convivencia).
- 1.2: hub `/guias`, «¿En qué momento estás?» (`components/guides/StartHere.tsx`, `STAGE_META`).
- 2.1: guía 01, «ubicación, convivencia, reglamento y costos». 2.2: «Checklist antes de confirmar».
- 3.1–3.2: guía 07, «por qué conviene empezar por la residencia» y su lista de habilidades.
- 4.1: guía 02, documentación, movilidad, presupuesto del primer mes.
- 5.1: guía 03, «Seis errores comunes… (y cómo evitarlos)».
- 6.2: guía 04, «Tu miniacuerdo de convivencia»: un párrafo con cinco puntos, no una herramienta.
- 2.2: el checklist de la guía 01 es un párrafo de preguntas, no una lista interactiva.
- 7.1: guía 05, «Acompañar autonomía: acuerdos, no vigilancia». Rol del familiar: DR4. El estudiante acepta la vinculación (`docs/00`, flujo familiar).
- 8.1: cierre aprobado en «Cómo funciona» v5.

## Pendiente fuera de esta pieza

- `/guias` no captura UTM: los links de 1 a 7 no se atribuyen.
