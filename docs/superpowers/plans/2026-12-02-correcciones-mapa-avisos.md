# Correcciones del mapa de avisos: plan maestro por olas

> **Para agentes:** ejecutar ola por ola con `superpowers:subagent-driven-development`. Pasos con casilla `- [ ]`.

**Meta:** cerrar BUG-1, G1 y los grupos A y B del mapa, más DR80, sin romper nada.
**Decisiones:** DR80 y DR81 en `docs/00`. Mapa: `docs/propuestas/MAPA_AVISOS_2026-11-29.md`.
**Plan de detalle de DR80:** `docs/superpowers/plans/2026-11-29-avisos-fee-visibilidad-cierre-por-fuera.md` (tareas T1–T11).

## Reglas globales

- Rigen las restricciones globales del plan de DR80 (sin estados nuevos, sin montos ni nombres en mails, sin prometer disponibilidad, sin culpar a la residencia).
- Docs primero. Cada ola cierra con tests acotados, `typecheck`, `lint` y un commit propio con solo sus archivos.
- Un solo escritor por archivo. Archivos calientes (`notifyResidenceTeam.ts`, `notifyStudent.ts`, `familyMilestones.ts`, `links.ts`): una ola a la vez.
- Todo aviso nuevo: una función de aviso por momento, idempotente, con test que prueba que un reintento no duplica.
- Un `npm run build` por ola, en worktree limpio, antes de pushear a `staging`. `main` nunca.
- Migraciones: las aplica el agente en `estured-dev`. En prod, link del SQL Editor al dueño y paso en `docs/PLAN_SALIDA_PRODUCCION.md`.
- Texto de cada aviso: `design:ux-copy` y `humanizador`. Voseo, positivo, sin culpar.

## Paradas permitidas (solo estas)

1. Referencias para la pantalla de estadísticas (Ola 6), antes de diseñarla.
2. Texto que ve la residencia en un caso de Soporte (X8, fuera de alcance) si aparece.
3. Aplicar migraciones en producción.

## Olas

| Ola | Contenido | Agente / modelo / esfuerzo | Depende de |
|---|---|---|---|
| 0 | Cascada de docs: `docs/04` §5.7 y §8.8/§8.10, `07` §17, `08` §8.10, `09` §14.3/§23/§35, `19`, `20` §28/§29, `GAPS.md` | `documentador` sonnet low | DR80, DR81 |
| 1 | DR80 avisos del fee: T1–T5 (expiración, confirmación, «Dar por no pagado»). Cubre F-7, F-8, R9, R10 | `constructor` sonnet medium + `tester` sonnet low | 0 |
| 2 | BUG-1 y ciclo de la solicitud: test rojo, plazo +48 h en promoción y reapertura; S6, S9, S10, S12, S13, S14, S19 | `constructor` sonnet medium | 1 |
| 3 | Resultados sin aviso: S1, S11, S17, S18, F-16 y recordatorio S7 | `constructor` sonnet medium | 2 |
| 4 | Fee y renovación: F-6, F-9, F-10, F-11, F-14, R4, R5, R7, R8 | `constructor` sonnet medium | 3 |
| 5a | Búsqueda: DR80 T6 y G1 (`catalog.ts`, `searchFilters.ts`, `HomeLanding.tsx`, `app/admin/visibility/actions.ts`) | `constructor` sonnet low | 0 |
| 5b | Residencia y calidad: Q5, Q6, Q7 (`checkStaleAvailability.ts`, `setQualityVisibilityByAdmin.ts`) | `constructor` sonnet medium | 4 |
| 6 | Estadísticas y alerta Q8: query y vista, luego UI tras preguntar referencias; datos demo | `base-datos` sonnet medium → `interfaz` sonnet medium | 5a, 5b |
| 7 | Textos de residencia y términos: DR80 T9, T10 (con Q10) | `interfaz` sonnet medium; términos `constructor` opus high | 6 |
| 8 | Cierre: `revisor` y `seguridad`, `typecheck`, `lint`, `build` en worktree limpio, `MEMORY.md`, `NEXT_STEPS`, runbook, push a `staging`, verificación en estured.vercel.app | `revisor` + `seguridad` sonnet medium | todas |

Las olas 5a y 0 corren en paralelo con la 1: archivos distintos. Las demás, en orden.

## Contrato de cada ola

- [ ] Leer las tareas y los momentos del mapa que cubre.
- [ ] Escribir el test que falla (integración contra `estured-dev` o unitario con fakes, según el patrón vecino).
- [ ] Implementar el mínimo. Reusar `notifyResidenceTeam`, `notifyStudent*` y `familyMilestones`.
- [ ] Correr solo los tests tocados, `typecheck` y `lint`.
- [ ] Reporte de 10 líneas: qué cambió, qué probó, qué no probó.
- [ ] Revisión con `revisor` (diff de la ola). Corregir hallazgos.
- [ ] Commit con prefijo «DR81:» o «DR80:», solo los archivos de la ola.

## Casos de revisión (Review Focus)

- Reintento de un job o acción: no duplica avisos.
- Estudiante menor: él y su familiar reciben el aviso, sin nombres en el mail.
- Pagador que es el estudiante o el familiar: un solo aviso.
- Falla del push o del mail: no rompe la acción ni quita el aviso en la app.
- Solicitud promovida o reabierta: no vence en la corrida siguiente.
- Aviso a la residencia: no contiene montos, pagador, motivo del admin ni la palabra «revocación».

## Fuera de alcance

Grupo C del mapa, regla de mail de fondo para esos momentos, X8, acciones directas inexistentes (cancelar una solicitud, cancelar una reserva, «No-show»).
