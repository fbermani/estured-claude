# Prompt — Avisos del fee, visibilidad y cierre por fuera (2026-11-29)

Pegar en un chat nuevo de Claude Code, en la raíz del repo.

---

## Contexto

Proyecto: EstuRed (Next.js 15 App Router, Supabase, Tailwind v4, Vercel). Español rioplatense con voseo.

Leé primero, en este orden:
1. `CLAUDE.md`, `MEMORY.md` y `.claude/estilo-respuestas.md`.
2. `docs/13_CLAUDE_PROJECT_INSTRUCTIONS.md`: protocolo de fases, ambigüedades y Definition of Done.
3. DR8, DR63 y DR64 en `docs/00_DECISION_LOG.md`. DR64 (d) quedó ratificado el 2026-11-29: un fee en `pending_manual_payment` no vence.
4. `docs/20_RESIDENCE_AGREEMENT_TEMPLATE.md`: §16, §28 y §29 («Cierre por fuera de EstuRed»).
5. `docs/00` §22 y `docs/09` §23: score de calidad y visibilidad.

Reglas que no se negocian:
- Docs primero, código después (`docs/13 §5`). Toda regla nueva lleva un DR nuevo en `docs/00`. El último es DR78; el siguiente libre es DR79, salvo que se use para renumerar el DR59 duplicado (ver roadmap). Confirmalo antes de numerar.
- No inventes estados (`docs/04`). Las decisiones del dueño se piden de a una, con tu recomendación.
- Toda mutación pasa por una server action validada en el servidor.
- Push a `staging` autorizado. A `main` nunca, sin el OK explícito del dueño.
- Migraciones: las aplicás vos en dev (`estured-dev`). En prod nunca; dejale al dueño el link del SQL Editor.
- Build del commit exacto en un worktree limpio antes de pushear. El árbol tiene cambios del dueño sin commitear: commiteá solo tus hunks.
- Tests acotados a lo tocado. Un `npm run build` por commit, con el dev server parado.
- Antes de crear una pantalla nueva, preguntá al dueño por referencias o qué destacar.

## Qué pidió el dueño (textual, resumido)

1. Cuando el admin marca pagado el fee, se cierra el proceso y se habilita el comprobante final. Ese aviso tiene que llegar al estudiante **y a la residencia**.
2. Si el fee no se paga y la reserva vence, o el admin de EstuRed la cancela por falta de pago, **la residencia y el estudiante reciben aviso**.
3. Esto tiene que verse claro en el admin de EstuRed, **con estadísticas por residencia**, para detectar residencias que reinciden en cerrar reservas por fuera.
4. Las residencias tienen que saberlo desde el principio: en el alta (onboarding) y con recordatorios en su panel. Tres factores reducen la visibilidad de la ficha y pueden llevar a suspender la cuenta:
   - el cierre por fuera de EstuRed;
   - empujar reservas por fuera cuando el contacto llegó por el portal;
   - no responder, o no actualizar la ficha y la disponibilidad.
5. **Tono:** cauto, amable, que estimule el uso del portal. El mensaje es «queremos mejorar tu gestión, es una buena herramienta y no tiene costo».

## Estado actual relevado (2026-11-29)

**Avisos del fee**
- Fee pagado: `app/admin/payments/actions.ts:36` → `recordManualFeePayment` → `confirmReservationAfterFeePaid`.
  - Avisa en la app y por push al estudiante y al familiar vinculado (`lib/reservations/confirmAfterFeePaid.ts:264-265`).
  - No manda mail.
  - **La residencia no recibe aviso:** `notifyResidenceTeam` no tiene un evento de reserva confirmada (`lib/residences/notifyResidenceTeam.ts:99-121`).
  - El pagador solo recibe aviso si también es el familiar vinculado.
- Fee de reserva vencido (`lib/jobs/expireEsturedFeeWindows.ts:70`):
  - Solo avisa al familiar.
  - **El estudiante, el pagador y la residencia no reciben nada.**
  - La renovación sí avisa a todos (`:106-119`, `notifyResidenceTeam("renewal_fee_expired")` con mail). Sirve de modelo.
- **No existe una acción del admin para cancelar por falta de pago.** Solo existe reabrir el plazo (`lib/reservations/reopenEsturedFeeWindow.ts`, `app/admin/activity/views/ReservationsView.tsx:124`).
  - `docs/09:832` lista «cancelar reserva» como acción crítica, pero no está implementada.
  - DR64 (d) ya prevé «No recibí el pago» con reapertura: el fee vuelve a `pending_payment_method` con 48 h más.

**Nombre de la falta**
- El término oficial es **«Cierre por fuera de EstuRed»** (`docs/20` §29, :369-377).
- Cuenta el uso sistemático de EstuRed como canal de captación, sin registrar las reservas en la plataforma. No se penaliza cada charla externa.
- Las medidas son: contacto, revisión y, eventualmente, visibilidad, suspensión o baja (§28, :361-367).
- «Bypass» aparece en `docs/00:375,1445`, `docs/09:924` y `docs/19:367`, siempre ligado a revocar el fee.
- Los términos que acepta la residencia al registrarse (`lib/legal/residenceTermsText.ts` §4 y §11) **no lo mencionan**.

**Métricas en el admin**
- Hoy solo existe el aviso de disponibilidad sin actualizar hace más de 45 días: `app/admin/dashboard/page.tsx:103,162` y `app/admin/residences/page.tsx:50-52`, con `lib/residences/staleAvailability.ts`.
- Revocaciones: hay un total global y la lista `/admin/revocations`.
- Fees vencidos: solo una etiqueta por fila en `ReservationsView.tsx:17,57`.
- **No hay estadísticas por residencia** de fees vencidos, revocaciones, tiempo o tasa de respuesta, ni señales de cierre por fuera.
- La ficha del admin (`app/admin/residences/[id]/page.tsx`) muestra camas, residentes y casos de Soporte.

**Visibilidad**
- `docs/00` §22 (:763-778) define un score ponderado. Los pesos y fórmulas están pendientes (:977-979).
- `/admin/visibility` aplica a mano `normal_visibility`, `warning` o `reduced_visibility` (`lib/residences/setQualityVisibilityByAdmin.ts:32-39`).
- **Ninguna búsqueda lee `quality_visibility_status`.** Hoy reducir la visibilidad no tiene ningún efecto.
- Orden actual: «Recomendadas» en `lib/residences/searchFilters.ts:238-247`; el catálogo por `created_at` en `lib/residences/catalog.ts:86-87`.
- La suspensión es manual (`residences.status`). Lo único automático: un tipo de habitación sin actualizar hace más de 45 días se oculta.

**Textos para residencias**
- El alta solo enlaza `/terms/residencias` (`app/residence/settings/new/AddResidenceForm.tsx:64`, `RedeemInviteForm.tsx:23`).
- El panel tiene el aviso de 45 días (`app/residence/[residence_id]/page.tsx:17,96`) y una FAQ contra publicar contactos externos (`faq/page.tsx:231`).
- **No hay ningún texto** sobre visibilidad, suspensión ni cierre por fuera.

## Etapas

### Etapa 0 — Plan (vos, sin código)
- Invocá `superpowers:writing-plans`.
- Armá el plan por etapas. Para cada paso: archivos, DR afectado, tests, agente, modelo y esfuerzo.
- Listá las decisiones abiertas del dueño en orden y preguntalas de a una, con tu recomendación:
  1. **Cierre de un fee impago por el admin.** Recomendación: acción «Dar por no pagado», que vence el fee en ese momento, sin estado nuevo. Pide un motivo de 10 a 500 caracteres, queda en la auditoría y dispara los mismos avisos que un vencimiento. Alternativa: un estado propio «cancelada por falta de pago», que obliga a tocar `docs/04`.
  2. **Canales de cada aviso:** app, push y mail. Recomendación: los tres para la residencia; app y push para el estudiante y el pagador; mail al pagador si no tiene cuenta.
  3. **Señales de cierre por fuera** que cuentan en las estadísticas. Por ejemplo: fees vencidos tras el pago a la residencia, revocaciones del fee, solicitudes aceptadas sin reserva y disponibilidad vencida. Definí la ventana de tiempo y el umbral de alerta.
  4. **Efecto de `reduced_visibility` en la búsqueda.** Recomendación: la ficha va al final de «Recomendadas» y nunca se oculta. `warning` no cambia el orden.
  5. **Cambio en los términos de residencias.** Implica subir la versión legal, avisar a las residencias y conviene que lo revise el asesor legal (punto 19 del roadmap).
- Proponé el DR nuevo con los puntos (a), (b), (c)… y pedile el OK al dueño antes de tocar código.

### Etapa 1 — Avisos del fee (backend)
- Evento nuevo en `notifyResidenceTeam`: reserva confirmada con fee pagado, y vencida o dada por no pagada.
- Avisos al estudiante y al pagador en el vencimiento de la reserva, con la renovación como modelo.
- Acción admin «Dar por no pagado», si el dueño la aprueba, en `ReservationsView` o en `/admin/payments`.
- Usá `ConfirmDialog`, valores fijos que salen del servidor y una actualización condicional por estado.
- Tests de integración contra `estured-dev`.

### Etapa 2 — Visibilidad real en la búsqueda
- `searchFilters` y `catalog` leen `quality_visibility_status` según la decisión 4.
- Tests unitarios del orden.

### Etapa 3 — Estadísticas por residencia en el admin
- Preguntá al dueño por referencias antes de diseñar.
- Primero la query o vista (agente `base-datos`), después la UI: una tabla por residencia en `/admin/residences`, más el detalle en `[id]`, con señales, tendencia y un enlace a `/admin/visibility`.

### Etapa 4 — Textos para residencias
- Alta: un paso o bloque «Cómo funciona tu visibilidad».
- Panel: un recordatorio contextual, no permanente. Por ejemplo, cuando hay disponibilidad vencida o solicitudes sin responder.
- Términos de residencias: una sección nueva, con versión legal nueva.
- Tono del punto 5: positivo, «te ayuda a gestionar», «sin costo». Nunca acusar.

### Etapa 5 — Cierre
- Revisión con `revisor` y `seguridad`.
- `typecheck`, `lint` y `build` en un worktree limpio.
- `MEMORY.md` (2–4 líneas), `docs/NEXT_STEPS.md` y el runbook si hay migración o variables para prod.
- Push a `staging` y verificación en `estured.vercel.app`.

## Agentes, modelo y esfuerzo

| Etapa | Agente | Modelo | Esfuerzo | Skill |
|---|---|---|---|---|
| 0 Plan y DR | vos (sesión principal) | opus | high | `superpowers:writing-plans` |
| 1 Avisos y acción del admin | `constructor` | sonnet | medium | `superpowers:test-driven-development` |
| 1 Tests de integración | `tester` | sonnet | low | — |
| 2 Búsqueda | `constructor` | sonnet | low | — |
| 3 Query y vista | `base-datos` | sonnet | medium | `supabase:supabase-postgres-best-practices` |
| 3 Pantalla de estadísticas | `disenador` → `interfaz` | sonnet | medium | `impeccable` |
| 4 Textos | `interfaz` | sonnet | medium | `design:ux-copy`, `humanizador:humanizador` |
| 4 Términos | `constructor` | opus | high | `legal:compliance-check` |
| 5 Revisión | `revisor` + `seguridad` | sonnet | medium | `code-review` |

- Delegá con reportes de 10 líneas como máximo. No vuelques archivos enteros al contexto.
- Dos agentes nunca tocan los mismos archivos a la vez.

## Definition of Done
- DR nuevo en `docs/00`, aprobado por el dueño. `docs/04`, `docs/08` y `docs/09` actualizados si corresponde.
- Avisos probados en dev: estudiante, pagador y residencia; app, push y mail según la decisión 2.
- `reduced_visibility` cambia el orden real de la búsqueda.
- Estadísticas por residencia visibles en el admin, con datos demo sembrados (`scripts/seed-*`).
- Textos en el alta, el panel y los términos, con versión legal nueva si se tocaron los términos.
- `typecheck`, `lint` y `build` en verde. `MEMORY.md` actualizado. Commit a `staging` con prefijo de ciclo.
- `main` queda intacto hasta el OK del dueño.
