# Avisos del fee, visibilidad y cierre por fuera — Plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Avisar el final del fee a todas las partes, medir señales por residencia y dar efecto real a la visibilidad.

**Architecture:** Una función única aplica los efectos de un fee vencido. La usan el job y la acción del admin. La búsqueda lee la visibilidad solo en el servidor.

**Tech Stack:** Next.js 15 App Router, Supabase (service role), Vitest, Tailwind v4.

**Spec:** `docs/propuestas/PROMPT_FEE_AVISOS_Y_CIERRE_POR_FUERA_2026-11-29.md`

**Estado (2026-11-29):** Etapa 0. DR80 aprobado y registrado en `docs/00`. Sin código.

## Global Constraints

- Docs primero, código después (`docs/13` §5).
- Sin estados nuevos (`docs/04`).
- Toda mutación pasa por una server action validada en el servidor.
- Los avisos no llevan montos, datos de cobro, nombre del pagador ni motivo del admin.
- Ningún aviso promete disponibilidad, reintegro ni garantías. Ningún aviso culpa a la residencia.
- Ningún mail lleva nombres de personas. El aviso in-app al familiar puede nombrar al estudiante.
- Commits solo con los hunks propios. Hay cambios del dueño sin commitear.
- Tests acotados. Un `npm run build` por commit, en worktree limpio.
- Push a `staging`. A `main` nunca sin OK.
- Migraciones: dev las aplico yo. Prod: link al SQL Editor.

## Review Focus

1. «Reintentar confirmación» repetido: cero avisos duplicados.
2. Falla el comprobante: la reserva queda `confirmed` y los avisos salen sin mencionar comprobante.
3. Fee disputado, cerrado y reabierto: vuelve a vencer con el job.
4. Job y admin cierran el mismo fee a la vez: un solo juego de avisos.
5. Pagador igual al estudiante o al familiar: un solo aviso por persona.

## Hallazgos que cambian el prompt

| # | Hallazgo | Efecto |
|---|---|---|
| H1 | El job ya vence `pending_payment_method`. `pending_manual_payment` no vence nunca. | La acción del admin importa en el fee disputado. |
| H2 | Con 2 reaperturas, un fee disputado no se reabre ni vence. | Hoy es un callejón sin salida. |
| H3 | La reapertura desde `expired` no limpia `admin_disputed_*`. El job excluye fees disputados. | Cerrar sin limpiar deja un fee que no vence. |
| H4 | `payer_user_id` es `NOT NULL` y apunta a `users`. | No existe un pagador sin cuenta. |
| H5 | El fee nace cuando la residencia marca «Pago recibido». | Un fee impago no prueba cierre por fuera. La reserva ya está registrada. |
| H6 | DR65 (b): el uso por fuera no permite denegar una revocación. `docs/00:375`, `09:924` y `19:367` dicen lo contrario. | Alinear los tres textos. La revocación cuenta solo como señal. |
| H7 | El área residencia no tiene enlace para `reservations`. | Los avisos apuntan a `application_requests`. |
| H8 | Nada llama a `revalidateTag("catalog")`. | La visibilidad tardaría hasta 120 s. |
| H9 | Confirmar una renovación no avisa a nadie. Su UPDATE no es condicional. | Sumar avisos y condición por estado. |
| H10 | «No recibí el pago» y su reapertura rechazan renovaciones. | Un fee de renovación informado y trabado sigue sin salida. |

## Decisiones del dueño (cerradas el 2026-11-29)

| # | Tema | Decisión |
|---|---|---|
| 1 | Cierre de un fee impago | «Dar por no pagado», sin estado nuevo. Solo con «No recibí el pago» hace 48 h o más. |
| 2 | Canales | Residencia, estudiante, familiar vinculado y pagador: app, push y mail. Una vez por persona. |
| 3 | Señales | Contacto sin pago, fees vencidos y revocaciones. 90 días. Alerta: 3 casos y 50 %. |
| 4 | `reduced_visibility` | Final de «Recomendadas», después de DR49. No oculta. Precio y `warning` no cambian. |
| 5 | Términos de residencias | Cambiar ahora. El asesor revisa después. |

Definición de la señal (supuestos reversibles):

- Universo: solicitudes que llegaron a contacto en los últimos 90 días.
- Caso: vence sin «Pago recibido», fee vencido o dado por no pagado, o revocación pedida.
- Cada solicitud cuenta una sola vez, según su estado actual.
- Alerta: 3 casos o más y la mitad o más del universo.
- Sin alerta, a la vista: `expired_no_residence_response` y disponibilidad vencida.
- La alerta pide revisión humana. Nunca penaliza sola (`docs/20` §29).

## DR80 (aprobado el 2026-11-29)

**Número:** DR80. DR79 queda reservado para renumerar «Instalá la app».

| Punto | Texto propuesto | Origen |
|---|---|---|
| (a) | Reserva confirmada con fee pagado: avisa a estudiante, familiar vinculado, pagador y equipo de la residencia. | Dueño |
| (a2) | Lo mismo vale al confirmar una renovación. | Supuesto |
| (b) | Fee vencido o dado por no pagado: avisa a las mismas personas. | Dueño |
| (c) | Canales: app, push y mail para todos. Una vez por persona. El push exige activación previa. | Dueño |
| (c2) | Un menor recibe lo mismo, igual que su familiar (criterio de DR74). Los mails no llevan nombres. | Supuesto |
| (d) | La residencia ve el resultado (confirmada o vencida). No ve montos ni pagador. Cierra el pendiente de la 0047. | Supuesto |
| (e) | En la residencia reciben el aviso el dueño y el staff con `payments.residence`. | Supuesto |
| (f) | «Dar por no pagado»: sin estado nuevo, motivo de 10 a 500 caracteres, auditoría. Enmienda DR64 (d). | Dueño |
| (f2) | Lo ejecuta un admin o superadmin. | Supuesto |
| (g) | Solo con «No recibí el pago» hace 48 h o más. Nunca corta un plazo vigente ni un fee sin disputa. | Dueño |
| (g2) | Solo reserva inicial. Las renovaciones quedan fuera. | Supuesto |
| (g3) | El aviso de «No recibí el pago» suma: la reserva puede cerrarse después de 48 horas. | Supuesto |
| (g4) | Si cierra el admin, el aviso dice «no pudimos confirmar el pago» y remite a Soporte. Nunca «no se pagó a tiempo». | Supuesto |
| (h) | Se limpian las marcas de disputa. Motivo y comprobante quedan guardados. El caso de Soporte sigue abierto. | Supuesto |
| (i) | Señales en 90 días: contacto sin «Pago recibido», fee vencido y revocación. Alerta con 3 casos y 50 %. | Dueño |
| (i2) | Cada solicitud cuenta una vez, según su estado actual. Un fee dado por no pagado cuenta como vencido. Solo la ve el admin. | Supuesto |
| (j) | La revocación cuenta como señal. | Dueño |
| (j2) | El reintegro de DR65 (b) no cambia. El motivo enviado a la residencia no menciona revocaciones. | Supuesto |
| (k) | La alerta solo pide revisión humana. El admin decide en `/admin/visibility`. | Dueño |
| (l) | `reduced_visibility` va al final de «Recomendadas», después de DR49. No oculta. Precio y `warning` no cambian. | Dueño |
| (m) | Textos en alta, panel y avisos de visibilidad. Tono positivo, sin costo, sin acusar. | Dueño |
| (n) | Condiciones para residencias: sección y versión nuevas ahora. Revisión legal pendiente. | Dueño |

Docs pendientes de actualizar: `docs/00`, `04` §8.8 y §8.10, `07` §17.2 y §17.9, `08` §8.10, `09` §14.3, §23 y §35, `19:367`, `20` §28–§29.

---

## Ejecución por etapa

| Paso | Agente | Modelo | Esfuerzo | Skill | DR80 |
|---|---|---|---|---|---|
| 0 Plan y DR | sesión principal | opus | high | `superpowers:writing-plans` | (a)–(n) |
| Tareas 1–5 | `constructor` | sonnet | medium | `superpowers:test-driven-development` | (a)–(h) |
| Tests de integración 1–5 | `tester` | sonnet | low | — | (a)–(h) |
| Tarea 6 | `constructor` | sonnet | low | — | (l) |
| Tareas 7–8 | `base-datos`, `disenador`, `interfaz` | sonnet | medium | `supabase:supabase-postgres-best-practices`, `impeccable` | (i)–(k) |
| Tarea 9 textos | `interfaz` | sonnet | medium | `design:ux-copy`, `humanizador:humanizador` | (m) |
| Tarea 10 términos | `constructor` | opus | high | `legal:compliance-check` | (n) |
| Tarea 11 cierre | `revisor`, `seguridad` | sonnet | medium | `code-review` | — |

Orden: 1 → 2 → 3 → 4 → 5. La 6 corre en paralelo. Dos agentes nunca tocan los mismos archivos.

## Etapa 1 — Avisos del fee

### Task 1: Efectos del vencimiento en un solo lugar

**Files:**
- Create: `lib/payments/expireFeeEffects.ts`
- Modify: `lib/jobs/expireEsturedFeeWindows.ts` (mueve el cuerpo del bucle y `expireRenewalOfferOfFee`)
- Test: `lib/jobs/expireEsturedFeeWindows.test.ts`

**Interfaces — Produces:**

```ts
export type ExpiredFee = { id: string; reservation_id: string | null; payer_user_id: string | null };
export type FeeExpiryCause =
  | { source: "job" }
  | { source: "admin"; actorUserId: string; actorRole: "admin" | "superadmin"; reason: string };
export async function applyFeeExpiryEffects(admin: SupabaseClient, fee: ExpiredFee, cause: FeeExpiryCause): Promise<void>;
```

- Auditoría: `estured_fee_expired` (job) y `estured_fee_marked_unpaid_by_admin` (admin).
- Los avisos salen solo si la reserva u oferta cambió de estado en esa llamada.
- El texto depende de la causa: `job` = venció el plazo; `admin` = no pudimos confirmar el pago, ver Soporte.

- [ ] Escribir test: «no avisa si la reserva ya no está en `pending_estured_fee`».
- [ ] Correr `npx vitest run lib/jobs/expireEsturedFeeWindows.test.ts`. Esperado: FAIL.
- [ ] Mover los efectos a `applyFeeExpiryEffects`.
- [ ] Agregar la etiqueta nueva en `lib/format/auditActionLabels.ts`.
- [ ] Correr ese test y `npx vitest run lib/format/auditActionLabels.test.ts`. Esperado: PASS.
- [ ] Commit: `DR80: efectos del fee vencido en un solo lugar`.

### Task 2: Eventos para la residencia

**Files:**
- Modify: `lib/residences/notifyResidenceTeam.ts` (`ResidenceTeamEvent`, `PERMISSION_BY_EVENT`, `CATEGORY_BY_EVENT`, `ENTITY_BY_EVENT`, `pathFor`, `buildResidenceTeamMessage`)
- Test: `lib/residences/notifyResidenceTeam.test.ts`, `lib/notifications/categoryWiring.test.ts`

**Interfaces — Produces:**

| Evento | Categoría | Entidad | Ruta |
|---|---|---|---|
| `reservation_fee_confirmed` | `requests_reservations` | `application_requests` | `/residence/{id}/applications/{applicationId}` |
| `reservation_fee_expired` | `deadlines` | `application_requests` | igual |
| `renewal_fee_confirmed` | `requests_reservations` | `renewal_offers` | `/residence/{id}/renewals` |

Los tres usan el permiso `payments.residence`. La renovación vencida ya existe (`renewal_fee_expired`).

- [ ] Test: cada mensaje nuevo no contiene «reintegr», «garant» ni montos.
- [ ] Test: `renewal_offers` tiene destino en la campana del área residencia. Hoy `links.ts` no lo tiene: agregarlo con `renewal_offers` en `RESIDENCE_SCOPED_ENTITY_TYPES`.
- [ ] Correr los tests. Esperado: FAIL.
- [ ] Agregar los eventos y textos.
- [ ] Correr los tests y `lib/notifications/links.test.ts`. Esperado: PASS.
- [ ] Commit.

### Task 3: Avisos del fee pagado

**Files:**
- Modify: `lib/reservations/confirmAfterFeePaid.ts`, `lib/renewals/confirmRenewalAfterFeePaid.ts`, `lib/notifications/notifyStudent.ts`, `lib/family/familyMilestones.ts`
- Test: `lib/reservations/confirmAfterFeePaid.fake.test.ts`, `lib/renewals/confirmRenewalAfterFeePaid.test.ts`

**Interfaces — Consumes:** eventos de Task 2.

- [ ] Test: «confirmar avisa una vez a la residencia».
- [ ] Test: «estudiante, familiar y pagador reciben un solo mail cada uno».
- [ ] Test: «segunda llamada no avisa».
- [ ] Test: «sin comprobante avisa igual y no menciona comprobante».
- [ ] Test: «ningún mail lleva el nombre del estudiante».
- [ ] Test en `lib/renewals/confirmRenewalAfterFeePaid.test.ts`: «dos llamadas dan un solo aviso».
- [ ] Hacer condicional por estado el UPDATE de la oferta en la renovación.
- [ ] Correr `npx vitest run lib/reservations/confirmAfterFeePaid.fake.test.ts`. Esperado: FAIL.
- [ ] Llamar los avisos en las dos salidas posteriores al UPDATE condicional.
- [ ] Correr. Esperado: PASS.
- [ ] Commit.

### Task 4: Avisos del fee vencido

**Files:**
- Modify: `lib/payments/expireFeeEffects.ts`, `lib/notifications/notifyStudent.ts`
- Test: `lib/jobs/expireEsturedFeeWindows.test.ts`

**Interfaces — Produces:** `StudentReservationMilestone` suma `"fee_expired"`.

- Destinatarios: estudiante, familiar vinculado, pagador. Sin repetidos.
- Residencia: `reservation_fee_expired`.
- Mail a cada destinatario con `sendEmail` y la plantilla `lib/email/layout.ts`.

- [ ] Test: «pagador = estudiante recibe un solo aviso».
- [ ] Test: «pagador familiar recibe un solo aviso».
- [ ] Test: «la residencia recibe `reservation_fee_expired`».
- [ ] Test: «cada persona recibe un solo mail».
- [ ] Test: «cierre del admin no dice no se pagó a tiempo».
- [ ] Test: «ningún mail lleva nombres».
- [ ] Test: «menor y familiar reciben el aviso».
- [ ] Correr. Esperado: FAIL.
- [ ] Implementar con la renovación como modelo.
- [ ] Correr. Esperado: PASS.
- [ ] Commit.

### Task 5: «Dar por no pagado»

**Files:**
- Create: `lib/payments/markFeeUnpaid.ts`, `lib/payments/markFeeUnpaid.test.ts`
- Modify: `app/admin/payments/actions.ts`, `app/admin/payments/FeeReviewActions.tsx`, `app/admin/payments/PaymentDetail.tsx`, `lib/reservations/reopenEsturedFeeWindow.ts`, `lib/payments/feePayerNotices.ts` (aviso `disputed`)
- Test: `lib/reservations/reopenEsturedFeeWindow.test.ts`

**Interfaces — Consumes:** `applyFeeExpiryEffects`, `validateDisputeReason` (10–500).

```ts
export async function markFeeUnpaidCore(admin: SupabaseClient, params: {
  actorUserId: string; actorRole: "admin" | "superadmin";
  feePaymentId: string; reason: unknown; now?: Date;
}): Promise<FeeAdminResult>;
export async function markFeeUnpaidAction(feePaymentId: string, _prev: MarkFeePaidState, formData: FormData): Promise<MarkFeePaidState>;
```

- UPDATE condicional por `status`, `admin_disputed_at` no nulo y antigüedad de 48 h.
- Limpia `admin_disputed_at`, `admin_dispute_reason`, `admin_disputed_by_user_id`.
- La reapertura desde `expired` limpia además `student_reported_paid_at` y archiva el comprobante.
- UI: `ConfirmDialog`, motivo obligatorio, consecuencias visibles.

- [ ] Test: el aviso `disputed` menciona las 48 horas.
- [ ] Test: rechaza un fee de renovación.
- [ ] Test: rechaza motivo de 9 caracteres.
- [ ] Test: rechaza `pending_payment_method` con plazo vigente.
- [ ] Test: rechaza `pending_manual_payment` sin disputa.
- [ ] Test: rechaza disputa de menos de 48 h.
- [ ] Test: cierra, audita el motivo y limpia la disputa.
- [ ] Test: dos llamadas simultáneas dan un solo cierre.
- [ ] Test: cerrar, reabrir y correr el job deja el fee `expired`.
- [ ] Correr `npx vitest run lib/payments/markFeeUnpaid.test.ts lib/reservations/reopenEsturedFeeWindow.test.ts`. Esperado: FAIL.
- [ ] Implementar.
- [ ] Correr. Esperado: PASS.
- [ ] Commit.

## Etapa 2 — Visibilidad en la búsqueda

### Task 6: Orden real

**Files:**
- Modify: `lib/residences/catalog.ts`, `lib/residences/searchFilters.ts`, `app/(public)/search/page.tsx`, `components/marketing/HomeLanding.tsx`, `app/admin/visibility/actions.ts`
- Test: `lib/residences/searchFilters.test.ts`

**Interfaces — Produces:**

```ts
// CatalogResult suma:
reducedSlugs: string[];
export function sortRecommended<T extends { availabilityMode: AvailabilityMode; slug?: string }>(list: T[], reducedSlugs?: ReadonlySet<string>): T[];
export function applySearchFilters<T extends Matchable>(list: T[], f: SearchFilters, reducedSlugs?: ReadonlySet<string>): T[];
```

- Orden: normales → DR49 → reducidas. Dentro de cada bloque rige DR24.
- El loader deja las reducidas al final. Así cubre `for-students` y el panel del estudiante.
- `Residence` no suma campos: la señal es interna.
- Los órdenes por precio no cambian.
- Subir la clave de caché a `catalog-residences-v2`.
- La acción de visibilidad llama a `revalidateTag("catalog")`.

- [ ] Test: «reducida y disponible queda después de una completa».
- [ ] Test: «reducida queda después de DR49».
- [ ] Test: «orden por precio ignora la señal».
- [ ] Test: «ninguna residencia desaparece».
- [ ] Correr `npx vitest run lib/residences/searchFilters.test.ts`. Esperado: FAIL.
- [ ] Implementar.
- [ ] Correr ese test y `lib/residences/setQualityVisibilityByAdmin.test.ts`. Esperado: PASS.
- [ ] Commit.

## Etapa 3 — Estadísticas por residencia

Se detalla con las referencias de pantalla.

- **Task 7 (datos):** `lib/residences/qualitySignals.ts`. Fuentes: `application_requests`, `application_status_events`, `estured_fee_payments`, `audit_logs`, `profile_availability`. Migración solo si hace falta una vista.
- Contacto: evento `contact_established` en `application_status_events`.
- Revocación: `reservations.cancellation_reason_code = 'student_revocation_right'`.
- **Task 8 (pantalla):** `app/admin/residences/page.tsx` y `[id]/page.tsx`, con enlace a `/admin/visibility`. Antes: preguntar referencias o qué destacar.
- En `/admin/visibility`: avisar que la residencia lee el motivo. Sin revocaciones ni datos de estudiantes.
- Test: una solicitud con dos señales cuenta una vez.
- Test: un fee reabierto y pagado no cuenta.
- Seed: `scripts/seed-demo-quality-signals.mjs`.

## Etapa 4 — Textos

Textos y términos van en este bloque. Tono positivo, «sin costo», sin acusar.

- **Task 9:** `AddResidenceForm.tsx`, `RedeemInviteForm.tsx`, panel `app/residence/[residence_id]/page.tsx` (recordatorio contextual), avisos de `lib/residences/setQualityVisibilityByAdmin.ts`.
- **Task 10:** `lib/legal/residenceTermsText.ts`, `lib/legal/versions.ts` (`residence_terms`), `docs/20`. El hash del consentimiento cambia solo. §13 (hoy §14) promete aviso por mail. **Hecho (2026-12-03):** sección 11 nueva, versión 2026-12-03, aviso Q10 y tests.

## Etapa 5 — Cierre

- **Task 11:** `revisor` y `seguridad`. `typecheck`, `lint` y `build` en worktree limpio.
- Probar en dev: estudiante, pagador y residencia, según los canales aprobados.
- Actualizar `MEMORY.md`, `docs/NEXT_STEPS.md` y el runbook.
- Push a `staging`. Verificar en `estured.vercel.app`.
