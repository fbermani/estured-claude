# 04_STATE_MACHINES.md
# EstuRed — Máquinas de estado del MVP

**Versión:** 1.3
**Estado:** Especificación actualizada para construcción
**Producto:** EstuRed
**Mercado inicial:** CABA
**Formato MVP:** webapp responsive
**Última actualización:** 2026-11-25 (DR66: tope de reaperturas y escalado a 7 días en §5.8, §8.8 y §8.10; antes, 2026-10-24: DR3/DR3b y DR8)

---

## 1. Propósito del documento

Este documento define las máquinas de estado principales de EstuRed para que el producto pueda construirse sin ambigüedades.

Debe usarse como referencia para:

- base de datos (enums, constraints);
- backend (validaciones server-side de transiciones);
- frontend (estados visibles, labels, colores);
- dashboards;
- notificaciones (el push web de DR61 no agrega ni cambia ningún estado de las máquinas de este documento);
- permisos;
- auditoría;
- QA y casos borde;
- integraciones de pago;
- comprobantes;
- reglas de visibilidad;
- panel admin.

Ningún módulo crítico del MVP debe implementarse con estados improvisados fuera de este documento.

Si Claude Code necesita agregar un nuevo estado, debe justificarlo y verificar que no contradiga estas reglas.

---

## 2. Principios generales

### 2.1. Separar entidades

No se debe usar un único estado global para representar todo el flujo. EstuRed separa como mínimo:

- propuesta de solicitud (iniciada por familiar);
- solicitud de reserva;
- negociación de condiciones;
- pago a residencia;
- reserva;
- fee EstuRed;
- comprobante;
- disponibilidad;
- lista de espera;
- renovación;
- aviso de cambio de residencia ("Quiero cambiar");
- residencia;
- verificación;
- ediciones de perfil;
- familiar vinculado;
- comunidad visible / residente;
- soporte / resolución de conflictos;
- penalización / visibilidad;
- notificaciones.

Esto evita que una falla de pago, un reclamo, una reemisión de comprobante o una renovación rompa todo el flujo principal.

---

### 2.2. Estados técnicos vs. estados visibles

Los estados técnicos deben ser estables, claros y en `snake_case`.

Los textos visibles para usuarios pueden cambiar por UX, pero siempre deben mapearse a un estado técnico definido en este documento.

Ejemplo:

- técnico: `residence_payment_pending`
- visible estudiante: `Esperando pago a la residencia`
- visible residencia: `Esperando pago del estudiante`

---

### 2.3. Auditoría obligatoria

Toda transición crítica debe generar un registro de auditoría.

Eventos auditables mínimos:

- creación de propuesta de solicitud por familiar;
- aprobación / rechazo de propuesta por estudiante;
- expiración de propuesta;
- envío de solicitud;
- apertura / revisión de solicitud por residencia;
- contacto establecido (timestamp del botón WhatsApp presionado);
- propuesta de ajuste enviada por residencia;
- aceptación / rechazo de propuesta de ajuste por estudiante;
- pausa o reactivación de solicitud;
- rechazo de solicitud + motivo;
- vencimiento de solicitud;
- carga de comprobante por estudiante;
- residencia marca pago recibido (timestamp de aceptación de términos);
- intento de cobro del fee;
- fee pagado;
- fee fallido;
- fee expirado;
- fee reembolsado;
- factura emitida (TusFacturas.app);
- reserva confirmada;
- comprobante emitido;
- comprobante reemitido;
- comprobante anulado;
- cancelación;
- no-show;
- edición de tarifas;
- alerta por variación de tarifas mayor al 15%;
- cambio de disponibilidad;
- entrada o salida de lista de espera;
- creación, envío y aceptación de renovación;
- creación, cancelación, respuesta de la residencia, resolución y vencimiento de un aviso "Quiero cambiar";
- cambios de visibilidad de perfil;
- apertura de reclamo;
- acciones admin (toda intervención);
- penalizaciones;
- suspensiones;
- override de tipo de cambio;
- cambio de feature flag de plan por residencia.

Cada evento debe guardar:

- entidad afectada (tabla + ID);
- estado anterior;
- estado nuevo;
- usuario o sistema que ejecutó la acción (userId);
- rol del actor;
- timestamp;
- motivo si aplica;
- metadata relevante;
- IP / user agent cuando corresponda;
- fuente de acción: `user`, `residence`, `admin`, `system`, `payment_provider`.

---

## 3. Loop central del MVP

```
Estudiante busca residencia
→ envía solicitud (o aprueba propuesta del familiar)
→ residencia revisa
→ residencia establece contacto
→ [negociación opcional: residencia propone ajuste, 1 vez; estudiante acepta o rechaza]
→ estudiante acepta condiciones finales
→ estudiante paga a la residencia
→ residencia marca Pago recibido
→ EstuRed cobra el fee
→ reserva confirmada
→ comprobante emitido
```

**Regla central:** No existe reserva confirmada dentro de EstuRed si el fee EstuRed no está pagado.

**Regla complementaria:** No existe Comprobante de Reserva Confirmada si la reserva no está confirmada.

---

# 4. Máquina de estados: Propuesta de solicitud (familiar)

## 4.1. Entidad

```
family_application_proposal
```

Representa la sugerencia que un familiar vinculado hace al estudiante para iniciar una solicitud en una residencia específica.

**No es una solicitud activa.** No es visible para la residencia hasta que el estudiante la apruebe.

---

## 4.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `draft` | El familiar está completando los parámetros. No enviada al estudiante aún. |
| `pending_student_approval` | Propuesta enviada al estudiante. Esperando aprobación o rechazo. |
| `approved_by_student` | El estudiante aprobó. Se convierte en solicitud (`application_request`). |
| `rejected_by_student` | El estudiante rechazó la propuesta. |
| `expired` | El estudiante no respondió dentro del plazo (48 horas). |

---

## 4.3. Transiciones permitidas

| Desde | Hacia | Evento | Actor |
|---|---|---|---|
| `draft` | `pending_student_approval` | Familiar envía propuesta al estudiante | Familiar |
| `pending_student_approval` | `approved_by_student` | Estudiante aprueba | Estudiante |
| `pending_student_approval` | `rejected_by_student` | Estudiante rechaza | Estudiante |
| `pending_student_approval` | `expired` | 48 horas sin respuesta | Sistema |

---

## 4.4. Reglas

- El familiar solo puede proponer, no enviar directamente a la residencia.
- El estudiante solo puede aprobar o rechazar. No puede modificar parámetros.
- Si quiere cambiar parámetros, debe rechazar y el familiar puede crear una nueva propuesta.
- Las propuestas en `pending_student_approval` **no cuentan** en el límite de 2 solicitudes activas del estudiante.
- Al aprobar, se crea una `application_request` con `initiated_by = family_member` y `contact_target = family_member`. El snapshot se genera en ese momento.
- Si el estudiante rechaza o la propuesta expira: el familiar recibe notificación. No hay acción automática adicional.
- El plazo de aprobación es de **48 horas**.

---

# 5. Máquina de estados: Solicitud de reserva

## 5.1. Entidad

```
application_request
```

Representa la intención formal del estudiante de reservar una plaza, habitación o tipo de habitación en una residencia. Puede haberse originado en el estudiante o en una propuesta aprobada del familiar.

---

## 5.2. Estados técnicos

| Estado técnico | Descripción | Cuenta como solicitud activa |
|---|---|:---:|
| `draft` | Solicitud iniciada, todavía no enviada. | No |
| `submitted` | El estudiante envió la solicitud. | Sí |
| `queued_for_place` | Entró en cola porque la plaza/tipo ya tiene el máximo visible. | Sí |
| `under_review` | La residencia abrió o comenzó a revisar la solicitud. | Sí |
| `contact_established` | La residencia decidió avanzar. En «Contacto directo por WhatsApp» habilitó el contacto. En «Cobro con medios habilitados» alcanza con «Aceptar» (DR63). | Sí |
| `offer_pending_student_acceptance` | **Legacy (DR87):** la residencia envió una propuesta de ajuste antes del 2026-12-06. El estudiante debe responder. No se crean estados nuevos. | Sí |
| `conditions_accepted` | El estudiante respondió a la propuesta de ajuste (aceptó las nuevas condiciones o eligió continuar con las originales). Solo existe en el flujo con negociación. Listo para pagar. | Sí |
| `paused_due_to_other_active_request` | Pausada porque el estudiante está avanzando con otra solicitud. | No |
| `residence_payment_pending` | El estudiante debe pagar a la residencia lo configurado. | Sí |
| `residence_payment_reported` | La residencia marcó Pago recibido. Fee EstuRed pendiente. | Sí |
| `converted_to_reservation` | La solicitud generó una reserva. La entidad reserva toma el control. | No |
| `rejected` | La residencia rechazó la solicitud. | No |
| `expired_no_residence_response` | La residencia no respondió dentro del plazo. | No |
| `expired_no_student_payment` | El estudiante no pagó a la residencia dentro de las 48 horas. | No |
| `expired_offer_no_response` | El estudiante no respondió a la propuesta de ajuste dentro de las 48 horas. | No |
| `cancelled_by_student` | El estudiante canceló antes de confirmar. | No |
| `cancelled_by_residence` | La residencia canceló antes de confirmar. | No |
| `closed_due_to_other_confirmed_reservation` | El estudiante confirmó reserva en otra residencia. | No |
| `disputed` | Existe reclamo o mediación asociado. | Depende del caso |

---

## 5.3. Estados visibles

| Estado técnico | Visible estudiante | Visible residencia |
|---|---|---|
| `draft` | Solicitud en preparación | Borrador no visible |
| `submitted` | Solicitud enviada | Nueva solicitud |
| `queued_for_place` | En cola para esta plaza | En cola |
| `under_review` | En revisión | En revisión |
| `contact_established` | Contacto habilitado | Contacto establecido |
| `offer_pending_student_acceptance` | Propuesta de ajuste recibida — revisá los cambios | Propuesta enviada — esperando respuesta |
| `conditions_accepted` | Condiciones aceptadas — completá el pago | Condiciones aceptadas |
| `paused_due_to_other_active_request` | Solicitud pausada | Pausada por otra solicitud activa |
| `residence_payment_pending` | Esperando pago a la residencia | Esperando pago del estudiante |
| `residence_payment_reported` | Pago informado por residencia | Pago recibido informado |
| `converted_to_reservation` | Reserva en proceso | Reserva en proceso |
| `rejected` | Solicitud rechazada | Rechazada |
| `expired_no_residence_response` | Solicitud vencida | Venció sin respuesta |
| `expired_no_student_payment` | Solicitud vencida | Venció por falta de pago |
| `expired_offer_no_response` | Propuesta vencida | Propuesta sin respuesta |
| `cancelled_by_student` | Cancelada por vos | Cancelada por estudiante |
| `cancelled_by_residence` | Cancelada por residencia | Cancelada por residencia |
| `closed_due_to_other_confirmed_reservation` | Cerrada por otra reserva confirmada | Cerrada automáticamente |
| `disputed` | En revisión por EstuRed | En revisión por EstuRed |

---

## 5.4. Transiciones permitidas

| Desde | Hacia | Evento | Actor |
|---|---|---|---|
| `draft` | `submitted` | Enviar solicitud | Estudiante |
| `submitted` | `queued_for_place` | Plaza/tipo tiene cupo visible completo | Sistema |
| `queued_for_place` | `submitted` | Se libera cupo visible | Sistema / Admin |
| `submitted` | `under_review` | Residencia abre solicitud | Residencia |
| `submitted` | `contact_established` | Residencia decide avanzar directamente | Residencia |
| `under_review` | `contact_established` | Residencia decide avanzar | Residencia |
| ~~`contact_established`~~ | ~~`offer_pending_student_acceptance`~~ | Reemplazado por DR87: la residencia ya no envía propuestas de ajuste | — |
| `contact_established` | `residence_payment_pending` | Sin propuesta de ajuste: al establecerse el contacto se habilita el pago con las condiciones originales (`snapshot_final = snapshot_original`) | Sistema |
| `offer_pending_student_acceptance` | `conditions_accepted` | Estudiante acepta propuesta | Estudiante |
| `offer_pending_student_acceptance` | `conditions_accepted` | Estudiante rechaza propuesta y elige continuar con condiciones originales | Estudiante |
| `offer_pending_student_acceptance` | `cancelled_by_student` | Estudiante rechaza propuesta y cierra la solicitud | Estudiante |
| `offer_pending_student_acceptance` | `expired_offer_no_response` | 48 horas sin respuesta del estudiante | Sistema |
| `conditions_accepted` | `residence_payment_pending` | Se habilita pago a residencia | Sistema |
| `residence_payment_pending` | `residence_payment_reported` | Residencia marca Pago recibido | Residencia |
| `residence_payment_reported` | `converted_to_reservation` | Se crea reserva asociada | Sistema |
| `contact_established` | `rejected` | Residencia rechaza antes de habilitar el pago (DR87 (g)) | Residencia |
| `submitted` | `rejected` | Residencia rechaza | Residencia |
| `under_review` | `rejected` | Residencia rechaza | Residencia |
| `queued_for_place` | `cancelled_by_student` | Estudiante cancela | Estudiante |
| `submitted` | `cancelled_by_student` | Estudiante cancela | Estudiante |
| `under_review` | `cancelled_by_student` | Estudiante cancela | Estudiante |
| `contact_established` | `cancelled_by_student` | Estudiante cancela antes de pagar | Estudiante |
| `residence_payment_pending` | `cancelled_by_student` | Estudiante cancela antes de pagar | Estudiante |
| `submitted` | `expired_no_residence_response` | Residencia no responde dentro de 48 horas | Sistema |
| `under_review` | `expired_no_residence_response` | Residencia no avanza dentro del plazo | Sistema |
| `contact_established` | `expired_no_student_payment` | No hay pago a residencia dentro de 48 horas | Sistema |
| `residence_payment_pending` | `expired_no_student_payment` | No hay pago a residencia dentro de 48 horas | Sistema |
| `submitted` | `paused_due_to_other_active_request` | Otra solicitud del estudiante avanza | Sistema |
| `under_review` | `paused_due_to_other_active_request` | Otra solicitud del estudiante avanza | Sistema |
| `queued_for_place` | `paused_due_to_other_active_request` | Otra solicitud del estudiante avanza | Sistema |
| `paused_due_to_other_active_request` | `submitted` | La solicitud activa se cancela o vence | Sistema / Estudiante |
| `paused_due_to_other_active_request` | `closed_due_to_other_confirmed_reservation` | Se confirma otra reserva del estudiante | Sistema |
| Cualquier no terminal | `disputed` | Se abre reclamo | Admin / Sistema |

---

## 5.5. Campos clave de la entidad

- `initiated_by`: `student` | `family_member` — quién originó la solicitud.
- `contact_target`: `student` | `family_member` — a quién contacta la residencia al avanzar. **Si el estudiante es menor de edad, es siempre `family_member`, independientemente de `initiated_by`.**
- `snapshot_original`: condiciones al momento de enviar/aprobar la solicitud.
- `snapshot_final`: condiciones finales aceptadas (igual a original si no hubo ajuste; actualizado si hubo propuesta aceptada).
- `negotiation_proposal`: datos de la propuesta de ajuste enviada por la residencia (si existió).
- `negotiation_history`: historial de condiciones originales y propuesta para mostrar al estudiante.
- `proposal_count`: contador de propuestas enviadas por la residencia (máximo 1).

---

## 5.6. Reglas de solicitudes activas

- Un estudiante puede tener máximo **2 solicitudes activas** (estados que cuentan como activas según tabla 5.2).
- Las propuestas del familiar en `pending_student_approval` **no cuentan**.
- Si una solicitud avanza a `contact_established`, la otra solicitud activa pasa a `paused_due_to_other_active_request`.
- La solicitud pausada no se cierra automáticamente.
- La solicitud pausada se reactiva si la solicitud activa se cancela, vence o no se confirma.
- La solicitud pausada se cierra definitivamente solo cuando otra reserva del estudiante queda confirmada.
- **Un estudiante con reserva vigente o estadía en curso no puede crear solicitudes con fechas superpuestas** a ese período (ver §5.6bis).

---

## 5.6bis. Reserva vigente o estadía en curso: bloqueo por superposición de fechas

*Decisión del dueño, 2026-10-23 (`docs/00` §31, DR1). Reemplaza la regla simple "un estudiante alojado no puede solicitar".*

**Período vigente del estudiante** = desde el `start_date` hasta el fin de contrato vigente, para cada reserva vigente o estadía en curso:

- **Reserva vigente:** `reservation` en cualquier estado de §7.2 salvo los no vigentes (`expired_fee_unpaid`, `cancelled_by_student`, `cancelled_by_residence`, `no_show`, `completed`); es decir, `pending_estured_fee`, `estured_fee_processing`, `estured_fee_failed`, `confirmed`, `receipt_pending`, `receipt_issued` y `disputed` (fuente única en código: `lib/reservations/reservationStatus.ts`, `LIVE_RESERVATION_STATUSES`). Una reserva `confirmed` cuya estadía ya terminó deja de contar. Fin de contrato = `start_date` + `initial_duration_months`.
- **Estadía en curso:** `resident_stay` del estudiante en estado `pending_activation` o `active` (§16.2), sin salida real registrada (`end_date` nulo). Fin de contrato = `expected_end_date` ("contrato hasta"; lo extienden las renovaciones confirmadas). Si falta, el de la reserva asociada (`start_date` + duración).
- Cuando coexisten reserva y estadía del mismo estudiante, el fin de contrato vigente es la fecha **más tardía** de las dos.

**Regla:**

- El estudiante **no puede** crear solicitudes (`application_request`) **ni** anotarse en listas de espera cuyo período deseado (`desired_start_date` hasta `desired_start_date` + duración deseada) **se superponga** con el período vigente.
- **Sí puede** solicitar o anotarse para fechas **posteriores** al fin del período vigente (ingreso deseado posterior al fin de contrato).
- Una lista de espera sin `desired_start_date` se considera superpuesta mientras haya período vigente. *(Supuesto reversible: sin fecha no se puede probar que no se superpone.)*
- Se mantiene el máximo de **2 solicitudes activas** (§5.6); el bloqueo se suma, no lo reemplaza.
- La validación es server-side al enviar; la UI explica el motivo y, si corresponde, ofrece elegir una fecha posterior al fin de contrato (mensaje accionable, sin jerga).
- Aplica igual a las propuestas del familiar (§4): se valida al crearlas y de nuevo al aprobarlas. *(Supuesto reversible.)*
- **Excepción (DR3, 2026-10-23, `docs/00` §31):** mientras el estudiante tenga un aviso **"Quiero cambiar"** en estado `open` sobre ese período (§12bis), el bloqueo por superposición **no aplica** a sus solicitudes, propuestas del familiar y listas de espera. El máximo de 2 solicitudes activas se mantiene. Si el aviso se cancela, vence o se resuelve, vuelve a regir esta sección completa (qué pasa con lo creado bajo la excepción: §12bis.4). Bajo la excepción rige además el preaviso de 48 h antes de avanzar al pago de una reserva nueva (§12bis.4).

---

## 5.7. Cola por plaza o tipo de habitación

La cola aplica **por plaza** en Gestión Operativa y **por tipo de habitación** en Perfil Verificado (donde no existen plazas individuales).

- Hasta **3 solicitudes visibles** para la residencia por plaza (GO) o tipo de habitación (PV).
- Hasta **2 solicitudes en cola** por plaza (GO) o tipo de habitación (PV).
- La residencia solo puede avanzar con **1 solicitud a la vez** por plaza o tipo de habitación.
- Cuando una solicitud visible se rechaza, vence o cancela, el sistema promueve la primera de la cola.
- La promoción genera notificación.
- **DR81 (c), (d) (enmienda, sin implementar):** promover desde la cola renueva el plazo de respuesta: `expires_at = now() + 48 h`. Reabrir una solicitud hace lo mismo. Sin renovación, la solicitud vence en la corrida siguiente del job. La promoción avisa al estudiante, al familiar y a la residencia.

---

## 5.8. Plazos

Ver la tabla canónica de plazos en `00_DECISION_LOG.md` §9.1. Resumen:

- La solicitud **vence a las 48 horas** de ser enviada si la residencia no responde. Ese plazo **se detiene** cuando la residencia establece contacto. Al vencer: mostrar detalle + botón "Actualizar con mismos parámetros".
- Después de `contact_established`, la residencia tiene **48 horas** para habilitar el pago (DR87: sin negociación).
- *(Legacy, DR87: solo filas previas)* Al enviarse una propuesta de ajuste (`offer_pending_student_acceptance`), el plazo de 48 horas se reiniciaba. El estudiante tiene 48 horas para responderla.
- **Si el estudiante acepta la propuesta, el plazo de 48 horas para el pago a la residencia se reinicia nuevamente desde la aceptación.**
- La residencia recibe recordatorios diarios sobre solicitudes nuevas o pendientes.

> **Decisión D6 (2026-10-20, `docs/00` §31).** El pago a la residencia **solo se habilita desde `contact_established`** (nunca antes). Si no se habilita ni se envía una propuesta de ajuste, `contact_established` **vence a las 48 horas** con `expired_no_student_payment` (fila de transición de §5.4), igual que `residence_payment_pending`. El job de vencimiento debe cubrir ambos estados. El plazo restante es **visible** en el inbox de la residencia y en el detalle de la solicitud del estudiante. Supuesto reversible: la habilitación del pago sigue siendo la acción explícita de la residencia ("Continuar sin cambios (habilitar pago)"), no una transición automática del sistema como sugiere la fila de §5.4; el vencimiento de 48 h evita que la solicitud quede colgada.

> **DR63 (2026-11-20, `docs/00`): «Ya pagué» detiene el vencimiento.** Si el estudiante informa el pago (`student_reported_paid_at` no nulo), `residence_payment_pending` deja de vencer a las 48 horas. El job `expire_application_requests` excluye esas solicitudes. El sync de `external_residence_payments` a `expired` no toca filas en `student_reported_paid`. La solicitud espera a «Pago recibido» de la residencia. **Recordatorios (supuesto reversible):** aviso a la residencia a las 24 horas de «Ya pagué» sin confirmar. Aviso al estudiante 12 horas antes del plazo, solo si no informó el pago. **Resuelto (dueño, 2026-11-20):** si la residencia no confirma, a las 72 horas de «Ya pagué» el sistema alerta al admin y abre un caso de Soporte. No hay transición automática a `disputed`. Sin esa alerta la solicitud quedaría colgada y las demás del estudiante seguirían pausadas (§5.6). **«No recibí el pago» (decidido):** la residencia registra la negativa con motivo de al menos 10 caracteres. El pago pasa a `disputed` (§6.2). La solicitud pasa a `disputed` solo por acción de Sistema o Admin (§5.4, «Cualquier no terminal a `disputed`»).

> **DR63 (l): «No pude realizar el pago» (camino A, supuestos reversibles).** El estudiante avisa que no pudo pagar, con motivo opcional. `external_residence_payments.student_payment_issue_at` queda con fecha y el estado sigue en `pending`. El aviso **detiene** el vencimiento de 48 horas, igual que «Ya pagué». El job excluye las solicitudes con aviso abierto (`student_payment_issue_at` no nulo y `student_payment_issue_resolved_at` nulo). La residencia responde con «Contactar por WhatsApp» (la solicitud pasa a `collection_mode = whatsapp_direct`) o con «Cambiar medio / volver a habilitar el pago». Al responder, el aviso se cierra y `payment_deadline_at` se reinicia a 48 horas. Sin respuesta: aviso a la residencia a las 24 horas y alerta al admin con caso de Soporte a las 72 horas. No cambia las reglas del fee. El estudiante nunca contacta a la residencia.

> **DR66 (a) (2026-11-25, `docs/00`): tope de reaperturas y escalado en la reserva.** Máximo **2 reaperturas** por pago: cada «Volver a habilitar el pago» suma 1 a `external_residence_payments.reopen_count`. Con 2 hechas, el botón se deshabilita y solo resuelve Soporte. «Contactar por WhatsApp» no cuenta. **Sin vencimiento a los 7 días:** un «Ya pagué» sin confirmar o un «No pude realizar el pago» sin responder escala a los 7 días a todos los superadmin (aviso in-app, una vez, marca `admin_escalated_at`). No vence ni cambia de estado. Un pago en `disputed` no escala.

---

# 6. Máquina de estados: Pago a residencia

## 6.1. Entidad

```
residence_payment_reference
```

EstuRed no procesa directamente este pago en el MVP. Se registra para trazabilidad.

---

## 6.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `not_required_yet` | Todavía no corresponde pagar a residencia. |
| `pending` | El estudiante debe pagar a la residencia. |
| `student_reference_uploaded` | El estudiante cargó comprobante para referencia. Se conserva para filas anteriores a DR63. |
| `student_reported_paid` | El estudiante avisó con «Ya pagué» (DR63). Detiene el vencimiento. El comprobante es opcional. |
| `reported_received_by_residence` | La residencia informó que recibió el pago. |
| `expired` | El estudiante no pagó dentro del plazo. |
| `disputed` | Hay conflicto sobre pago, monto o recepción. |

---

## 6.3. Reglas

- El monto y condiciones de pago a residencia se establecen en las condiciones finales aceptadas (snapshot_final).
- Si hubo propuesta de ajuste aceptada, los nuevos valores son los que aplican.
- La residencia no puede modificar el monto fuera del proceso de propuesta de ajuste.
- El estudiante carga comprobante de pago como referencia. No confirma la reserva.
- La acción clave es que la residencia marque **Pago recibido**, con confirmación explícita y aceptación de términos.
- El reembolso de lo abonado a la residencia depende de la residencia y sus condiciones.
- **DR63 (2026-11-20, `docs/00`):** la residencia configura cómo cobra la reserva. Al habilitar el pago por «Cobro con medios habilitados», monto, medio e instrucciones quedan congelados en `external_residence_payments` (`expected_amount_usd`, `expected_amount_ars`, `chosen_method`, `instructions_snapshot`).
- **DR63:** `pending` o `student_reference_uploaded` a `student_reported_paid` ocurre cuando el estudiante o el familiar vinculado toca «Ya pagué». Notifica a la residencia. La pantalla de la residencia muestra el comprobante, si existe, junto a «Pago recibido».
- **DR63:** `student_reported_paid` a `reported_received_by_residence` ocurre solo con «Pago recibido» de la residencia (regla de arriba, sin cambios). «Ya pagué» no confirma nada.
- **DR63:** `student_reported_paid` a `disputed` ocurre cuando la residencia registra «No recibí el pago» con motivo de al menos 10 caracteres (decidido). Avisa al estudiante y abre un caso de Soporte. El admin resuelve.
- **DR63 (l):** `pending` con aviso «No pude realizar el pago» abierto no pasa a `expired` por plazo hasta que la residencia responda. No agrega un estado al enum.
- **DR63:** `student_reported_paid` no pasa a `expired` por plazo (ver §5.8). El monto y el medio informados por el estudiante (`amount_reported_*`, `payment_method_to_residence`) son distintos de los fijados por la residencia (`expected_*`, `chosen_method`).
- **DR63:** los pagos posteriores a la reserva no pasan por EstuRed. Los acuerda cada residencia con cada estudiante.

---

# 7. Máquina de estados: Reserva

## 7.1. Entidad

```
reservation
```

La reserva nace cuando la residencia marca `reported_received_by_residence` en el pago a residencia.

---

## 7.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `pending_estured_fee` | La residencia informó pago recibido, pero falta pagar el fee EstuRed. |
| `estured_fee_processing` | El fee está en proceso de cobro. |
| `estured_fee_failed` | El intento de cobro falló. |
| `confirmed` | El fee EstuRed fue pagado correctamente. Reserva confirmada. |
| `expired_fee_unpaid` | El fee EstuRed venció sin pago (sin intentos, o con los 3 intentos fallidos). Estado terminal. La residencia puede liberar la plaza. |
| `receipt_pending` | Reserva confirmada, comprobante todavía no generado. |
| `receipt_issued` | Comprobante emitido correctamente. |
| `cancelled_by_student` | El estudiante canceló después de confirmar. |
| `cancelled_by_residence` | La residencia canceló después de confirmar. |
| `no_show` | El estudiante no se presentó en la fecha acordada. |
| `completed` | La estadía inicial finalizó o fue cerrada correctamente. |
| `disputed` | Existe reclamo activo. |

**Nota sobre estados de comprobante:** `receipt_pending` y `receipt_issued` en la reserva reflejan el progreso del comprobante asociado. El estado autoritativo del comprobante vive en `booking_receipt.status`. La reserva actualiza su estado cuando el comprobante cambia.

---

## 7.3. Transiciones permitidas

| Desde | Hacia | Evento | Actor |
|---|---|---|---|
| `pending_estured_fee` | `estured_fee_processing` | Intento de cobro iniciado | Sistema / Payment provider |
| `estured_fee_processing` | `confirmed` | Fee pagado | Payment provider / Admin |
| `estured_fee_processing` | `estured_fee_failed` | Cobro fallido | Payment provider |
| `estured_fee_failed` | `estured_fee_processing` | Nuevo intento (máx. 3 en 48h) | Sistema / Usuario |
| `estured_fee_failed` | `pending_estured_fee` | Se espera nuevo pago manual | Admin / Sistema |
| `pending_estured_fee` | `expired_fee_unpaid` | Venció el plazo de 48h sin ningún intento de pago | Sistema |
| `estured_fee_failed` | `expired_fee_unpaid` | Fee vencido sin pago en 48h (intentos agotados) | Sistema |
| `confirmed` | `receipt_pending` | Se inicia generación de comprobante | Sistema |
| `confirmed` | `cancelled_by_student` | Estudiante cancela antes de emitirse el comprobante | Estudiante / Admin |
| `confirmed` | `cancelled_by_residence` | Residencia cancela antes de emitirse el comprobante | Residencia / Admin |
| `receipt_pending` | `cancelled_by_student` / `cancelled_by_residence` | Cancelación durante la generación del comprobante | Admin |
| `receipt_pending` | `receipt_issued` | Comprobante emitido | Sistema |
| `receipt_pending` | `confirmed` | Fallo técnico recuperable del PDF | Sistema / Admin |
| `receipt_issued` | `cancelled_by_student` | Estudiante cancela | Estudiante / Admin |
| `receipt_issued` | `cancelled_by_student` | Estudiante ejerce derecho de revocación del fee (dentro de 10 días corridos desde el pago) — `reason_code = student_revocation_right` | Estudiante / Sistema |
| `receipt_issued` | `cancelled_by_residence` | Residencia cancela | Residencia / Admin |
| `receipt_issued` | `no_show` | Estudiante no se presenta en 24h | Residencia / Admin |
| `receipt_issued` | `completed` | Estadía inicial finalizada | Sistema / Admin |
| Cualquier no terminal | `disputed` | Se abre reclamo | Admin / Sistema |

---

## 7.4. Reglas

- No hay reserva confirmada sin fee EstuRed pagado.
- Una reserva vigente (§5.6bis) bloquea nuevas solicitudes y listas de espera con fechas superpuestas a su período. Al pasar a `confirmed`, se anulan todas las listas de espera del estudiante y se lo notifica (§11.3).
- El estado `confirmed` es independiente de `receipt_issued` para manejar fallos técnicos del PDF/QR.
- Si el comprobante falla, la reserva puede estar confirmada y el comprobante quedar pendiente.
- Admin puede emitir o reemitir comprobante manualmente.
- No-show: si el estudiante no se presenta dentro de **24 horas** posteriores a la fecha acordada de ingreso y no responde por canales registrados, la residencia puede marcar `no_show`.
- En caso de `no_show`, el fee EstuRed no se reembolsa.
- `expired_fee_unpaid` es un estado terminal propio del sistema: **no debe registrarse como cancelación del estudiante** (afectaría métricas y auditoría de forma incorrecta).
- **Chargeback:** si un fee ya `paid` recibe contracargo (`chargeback`), la reserva y el comprobante **no cambian automáticamente**. Se genera una alerta admin y el admin decide las acciones (anular comprobante, abrir caso de soporte, suspender), todas auditadas con motivo.

---

# 8. Máquina de estados: Fee EstuRed

## 8.1. Entidad

```
estured_fee_payment
```

---

## 8.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `not_required_yet` | Todavía no corresponde cobrar fee. |
| `pending_payment_method` | El usuario debe cargar o seleccionar medio de pago. |
| `pending_manual_payment` | El usuario debe pagar por transferencia u otro canal manual. |
| `pending_auto_charge` | Existe medio de pago cargado y se intentará cobro automático. |
| `processing` | El proveedor está procesando el cobro. |
| `paid` | Fee pagado. |
| `failed` | Cobro fallido. |
| `expired` | No se pagó dentro del plazo de 48 horas. Estado terminal. |
| `refunded` | Fee reintegrado: por causa atribuible a residencia, revisión de EstuRed, normativa aplicable o **revocación dentro de los 10 días corridos (DR6, §8.9)**. Estado terminal. |
| `chargeback` | Contracargo o desconocimiento. |

---

## 8.3. Reglas de cálculo

El fee EstuRed es:

```
5% fijo del total de la estadía inicial reservada
```

**Calculado siempre sobre los valores finales aceptados** (`snapshot_final`), no sobre los valores originales si hubo propuesta de ajuste aceptada.

Incluye:

- tarifa mensual final × duración inicial reservada;
- matrícula o cargo de ingreso obligatorio no reembolsable.

Excluye:

- depósito reembolsable;
- servicios opcionales;
- consumos variables;
- multas;
- cargos no obligatorios;
- ajustes futuros.

El fee se calcula sobre la tarifa actual guardada en el `snapshot_final`. No recalcula por ajustes futuros.

---

## 8.4. Moneda y proveedores — DECISIÓN CONFIRMADA

- El fee puede cobrarse en **ARS** (MercadoPago) o **USD** (PayU Argentina).
- El pagador elige el proveedor al momento de pagar.
- Si el pagador está fuera de Argentina, la UI sugiere PayU como opción recomendada.
- Si el pago es en USD: el fee base se calcula en ARS usando el tipo de cambio del `snapshot_final`, y se convierte a USD. Se muestra aclaración al pagador.
- Debe existir la abstracción técnica `PaymentProvider` desacoplada de cualquier proveedor específico.
- **DR64 (2026-11-21, sin implementar; supuestos del agente):** EstuRed habilita medios del catálogo común (`lib/payments/paymentMethods.ts`) para el fee, con datos de cobro propios, separados de los de la residencia. El pagador elige el medio. En medios en USD, el monto usa el tipo de cambio del `snapshot_final`. MercadoPago y PayU automáticos siguen como proveedores `PaymentProvider`. Cada medio tiene su moneda (`ARS` o `USD`), que fija `payment_currency`.

---

## 8.5. Facturación — DECISIÓN CONFIRMADA

- EstuRed emite **Factura C** como monotributista.
- Integración con **TusFacturas.app** para emisión automática.
- La factura se emite cuando el fee es cobrado correctamente (o cuando el admin confirma pago manual).
- La factura se emite a nombre de quien paga.
- La descripción indica el beneficiario del servicio reservado.

---

## 8.6. Tipo de cambio — DECISIÓN CONFIRMADA

- Fuente: **monedapi.ar — dólar blue, valor venta**.
- Actualización diaria automática.
- Admin puede hacer override manual si la fuente falla.
- Cada solicitud guarda snapshot del tipo de cambio al momento de enviar/aprobar.
- El snapshot no cambia después de enviada la solicitud.
- El fee usa siempre el tipo de cambio del `snapshot_final`, **que hereda la cotización, fuente y fecha del snapshot original de la solicitud**: la aceptación de una propuesta de ajuste actualiza montos y condiciones, nunca el tipo de cambio.

---

## 8.7. Redondeo

- Tarifas en USD: terminan en 0 o 5.
- Tarifas en ARS: terminan en 500 o 000.
- Fee EstuRed: se calcula exacto y se redondea al múltiplo de 500 ARS más cercano. En caso de empate exacto entre dos múltiplos, se redondea hacia arriba.

---

## 8.8. Intentos de cobro e idempotencia

- Después de que la residencia marca Pago recibido, el estudiante/familiar tiene **48 horas** para pagar el fee.
- Si existe medio de pago automático, el sistema puede intentar cobrar automáticamente.
- Si falla: hasta **3 intentos dentro de las 48 horas**.
- Cada intento queda auditado.
- **DR80 (b), (c) (sin implementar):** si el fee vence, o el admin lo da por no pagado (§8.10), avisan estudiante, familiar vinculado, pagador y equipo de la residencia, sin estado nuevo. Una vez por persona, por app, push y mail.
- El usuario recibe notificaciones después de cada fallo.
- Si los 3 intentos fallan o vence el plazo: el fee pasa a `expired` (estado terminal) y la reserva pasa a `expired_fee_unpaid`.
- Sin fee pagado: no se confirma reserva, no se emite comprobante, la residencia puede liberar la plaza.
- **El cobro debe ser idempotente.** Si el proveedor envía el webhook múltiples veces, no debe generarse un cobro duplicado ni un comprobante duplicado.

> **DR64 (2026-11-21, supuestos del agente pendientes de ratificación): plazo del fee en modo manual.**
> - **«Ya pagué»:** es el pase `pending_payment_method` → `pending_manual_payment` (comprobante obligatorio, §8.10). Setea `student_reported_paid_at`. Desde ahí **el fee no vence** (el job `expire_estured_fee_windows` excluye `pending_manual_payment`).
> - **«No pude realizar el pago»:** el estado sigue en `pending_payment_method`. `student_payment_issue_at` con `student_payment_issue_resolved_at` nulo **detiene** el vencimiento. El admin responde («Contactar al pagador» o «Reabrir el pago») y `expires_at` se reinicia a 48 horas.
> - **«No recibí el pago» (admin):** no hay estado nuevo. `admin_disputed_at` queda con fecha, el fee sigue en `pending_manual_payment` y la reserva en `pending_estured_fee`. Soporte valida (§8.10) o reabre: fee a `pending_payment_method`, `expires_at` a 48 horas, se limpian `student_reported_paid_at`, `manual_payment_file_id` y la disputa.
> - **Recordatorios (job `remindFeePayments`):** 12 horas antes de `expires_at` al pagador, si no informó ni avisó; 24 horas de «Ya pagué» o aviso sin respuesta al admin; 72 horas, alerta al admin y caso de Soporte `estured_fee_payment`. Sin transición automática.
> - **Tope de reaperturas y escalado (DR66 (a), 2026-11-25):** máximo 2 reaperturas por fee (`estured_fee_payments.reopen_count`). Cuentan la reapertura de un fee vencido, la reapertura tras «No recibí el pago» y «Reabrir el pago» como respuesta a «No pude realizar el pago»; no cuenta «Contactar al pagador». Con 2 hechas, se rechaza y solo resuelve Soporte. **Sin vencimiento a los 7 días:** un «Ya pagué» sin validar o un «No pude realizar el pago» sin responder escala a los 7 días a todos los superadmin (aviso in-app, una vez, marca `admin_escalated_at`). No vence ni cambia de estado.

## 8.9. Revocación del fee — DECISIÓN CONFIRMADA (actualizada por DR6)

Si el estudiante ejerce el derecho de revocación dentro de los **10 días corridos** posteriores al pago del fee:

- la reserva pasa a `cancelled_by_student` con `reason_code = student_revocation_right`;
- el comprobante pasa a `voided`;
- el fee **permanece `paid`** hasta que el admin resuelva — no hay transición automática a `refunded`;
- se abre automáticamente un `support_case` interno (`topic = 'fee_revocation'`, sin residencia) para la revisión y la evaluación de bypass, con posibilidad de cotejar con la residencia antes de resolver (best-effort: si falla abrirlo, la revocación igual queda registrada);
- el derecho de revocación no alcanza a montos pagados directamente a la residencia (se acuerdan con ella).

### Resolución de la revocación (DR6, `docs/00` §31)

La revocación tiene una **resolución del admin** que se guarda en el pago del fee (`estured_fee_payments.revocation_resolution`) y **no agrega estados técnicos al fee**: los de §8.2 alcanzan.

| Situación | `fee.status` | `revocation_resolution` | Quién |
|---|---|---|---|
| Revocada, a la espera del admin ("En revisión") | `paid` | `null` | Estudiante / sistema |
| Admin **reintegra** el fee completo | `refunded` (con `refunded_at`, medio y referencia) | `refunded` | Admin / Superadmin |
| Admin **deniega** la revocación | `paid` (no cambia) | `denied` | Admin / Superadmin |

Reglas de la resolución:

- Solo se resuelve una revocación **pendiente**: reserva `cancelled_by_student` con `student_revocation_right`, fee `paid` y sin resolución previa. La actualización es condicional por ese estado (evita doble resolución y carreras); una revocación resuelta no se reabre desde la plataforma.
- **Motivo interno obligatorio** (10 a 1000 caracteres), auditado; nunca se muestra al estudiante. Opcionalmente, un **mensaje para el estudiante** (hasta 1000 caracteres), que es el único texto que ve.
- **Reintegrar:** monto = fee completo (`fee_amount_ars`); el admin confirma explícitamente el monto, la fecha y registra **medio** (transferencia bancaria / billetera virtual / otro) y **referencia** de la operación. El reintegro se hace manualmente por fuera de la plataforma; la plataforma solo registra.
- **Denegar:** solo si la revocación se registró **fuera de los 10 días corridos** desde `paid_at` o hay una **causa justificada** marcada explícitamente por el admin. Denegar no restaura la reserva ni el comprobante.
- "Dentro de los 10 días" se mide entre `paid_at` y el momento en que se registró la revocación (`reservations.cancelled_at`), no al resolver.
- Al resolver se cierra el `support_case` asociado y se avisa in-app al estudiante y, si es otra persona, al pagador del fee.

## 8.10. Validación manual del fee — `pending_manual_payment` → `paid` (DR8, `docs/00` §31)

La transición `pending_manual_payment` → `paid` por validación del admin (y, solo como override, `pending_payment_method` → `paid`) es una **acción de dinero** con estas condiciones; sin ellas el servidor la rechaza y el fee no cambia:

| Condición | Regla |
|---|---|
| Estado de partida | `pending_manual_payment` **con comprobante** (`manual_payment_file_id`). Sin comprobante solo por **override explícito** ("Confirmar sin comprobante"): motivo ≥ 10 caracteres + segunda confirmación; se marca `confirmed_without_receipt`. |
| Plazo | **Enmienda DR64 (d):** un fee en `pending_manual_payment` ya fue informado dentro del plazo y **no vence**: se valida aunque `expires_at` haya pasado. En `pending_payment_method` (override sin comprobante) `expires_at` debe estar vigente. Un fee `expired` **no se puede marcar pagado**: primero se reabre el plazo (`expired` → `pending_payment_method`, 48 h, acción existente de Reservas). |
| Monto | El admin carga **monto recibido + moneda**; se compara contra el fee esperado guardado. Hasta **1 %** de diferencia = redondeo (se audita igual); más de 1 % exige checkbox **"Acepto la diferencia"** + motivo ≥ 10 caracteres. Si lo recibido es **menos del 90 %** del esperado, **solo `superadmin`** puede confirmar. Montos ambiguos (`140.500`) se rechazan. |
| Confirmación | Checkbox "Verifiqué el pago" obligatorio + paso de confirmación con las consecuencias. |
| Reserva y pago a la residencia | La reserva está `pending_estured_fee` y el pago a la residencia está `reported_received_by_residence`. |
| Atomicidad | UPDATE condicional por el estado leído, plazo vigente (o sin plazo) y el mismo comprobante (por id) con chequeo de filas afectadas: la segunda confirmación simultánea no hace nada. |

Efectos de `paid` (sin cambios): se confirma la reserva (`pending_estured_fee` → `confirmed`), se emite el comprobante verificable y `fiscal_invoice_status` pasa a `pending_issue` (Factura C).

**Fee `paid` con la reserva sin confirmar (revisión Ciclo 71):** si la confirmación de la reserva falla después de marcar `paid`, el fee **no vuelve atrás**: se audita `reservation_confirmation_failed_after_fee_paid`, se avisa a los admins y el caso aparece en `/admin/payments` con **"Reintentar confirmación"** (audita `reservation_confirmation_retried`). La confirmación es **idempotente**: requiere fee `paid`, usa un UPDATE condicional de la reserva (`pending_estured_fee` → `confirmed`) y, si la reserva ya estaba `confirmed`, no duplica comprobante, factura ni disponibilidad.

> **Pendiente de decisión del dueño:** el comprobante verificable y la Factura C se emiten por el **fee esperado completo**, no por el monto realmente recibido.

> **Resuelto en DR64 (d) (2026-11-21, supuesto del agente pendiente de ratificación del dueño):** «Ya pagué» detiene el vencimiento de 48 horas hasta que el admin valide o registre «No recibí el pago». El job `expireEsturedFeeWindows` excluye `pending_manual_payment` y la validación no revisa `expires_at` en ese estado (fila «Plazo»). DR8 no cambia para `pending_payment_method`.
>
> **«No recibí el pago» (DR64 (d)):** el admin registra un motivo de 10 a 500 caracteres. No hay estado nuevo: `admin_disputed_at` marca el caso, el fee sigue en `pending_manual_payment` y la reserva en `pending_estured_fee`. Abre un caso de Soporte `estured_fee_payment`. Con disputa abierta el fee no vence. El caso se cierra de dos formas: el admin marca pagado (DR8, limpia la disputa) o reabre el plazo (§8.8).
>
> **Dar por no pagado (DR80 (f), (g), (h), sin implementar):** enmienda DR64 (d). Sin estado nuevo. El admin o superadmin registra un motivo de 10 a 500 caracteres y queda auditado. Solo vale con «No recibí el pago» abierto hace 48 h o más, en reserva inicial. Nunca corta un plazo vigente ni un fee sin disputa. Las renovaciones quedan fuera. Se limpian las marcas de disputa; motivo y comprobante quedan guardados y el caso de Soporte sigue abierto. El aviso de «No recibí el pago» suma que la reserva puede cerrarse después de 48 horas. Si cierra el admin, el texto dice «no pudimos confirmar el pago» y remite a Soporte.
>
> **Tope de reaperturas (DR66 (a)):** la reapertura tras «No recibí el pago» suma 1 a `reopen_count`. Con 2 hechas ya no se puede reabrir: el admin valida el pago (DR8) o lo resuelve Soporte. Si el aviso queda 7 días sin respuesta, escala a todos los superadmin (§8.8).

---

# 9. Máquina de estados: Comprobante

## 9.1. Entidad

```
booking_receipt
```

Nombre visible:

```
Comprobante de Reserva Confirmada
```

Para renovaciones:

```
Comprobante de Renovación Confirmada
```

---

## 9.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `not_available` | Todavía no corresponde emitirlo. |
| `pending_generation` | La reserva está confirmada y el sistema debe generar el comprobante. |
| `issued` | Comprobante emitido. |
| `generation_failed` | Falló la generación del PDF o QR. |
| `voided` | Comprobante anulado por cancelación, error grave o intervención admin. |
| `reissued` | Comprobante reemitido por corrección o actualización autorizada. |

---

## 9.3. Contenido mínimo

El comprobante debe incluir:

- ID de reserva;
- QR o código verificable (URL pública `/verify/[codigo]`);
- fecha de emisión;
- datos del estudiante;
- datos del familiar/pagador si aplica;
- datos de residencia y responsable;
- dirección de residencia;
- tipo de habitación/plaza;
- fecha estimada de ingreso;
- duración inicial declarada;
- objetivo académico declarado (obligatorio);
- condiciones finales aceptadas (`snapshot_final`);
- monto abonado a residencia, informado por la residencia;
- fee EstuRed pagado;
- moneda y tipo de cambio usado;
- política de ajustes futuros;
- disclaimer legal;
- contacto de soporte EstuRed.

---

## 9.4. URL de verificación pública

El comprobante incluye un QR que apunta a `/verify/[codigo]`.

Esa URL pública muestra: estado de la reserva, nombre del estudiante (inicial de apellido), residencia, fecha de ingreso y duración. No debe exponer datos sensibles.

---

## 9.5. Reglas

- El objetivo académico declarado es obligatorio para emitir comprobante.
- El monto abonado a residencia se muestra como "informado por la residencia como recibido".
- El fee fiscal (Factura C) se emite a nombre de quien paga. El comprobante de reserva queda asociado al estudiante.
- Los valores de meses futuros pueden variar según la política de ajustes de la residencia.
- El comprobante no convierte a EstuRed en prestador directo del alojamiento.
- Admin puede emitir o reemitir comprobante manualmente (queda auditado).

---

# 10. Máquina de estados: Disponibilidad

## 10.1. Entidades

```
residence_availability_status
room_type_availability
bed_availability
```

---

## 10.2. Modo Perfil Verificado

Estados por residencia o tipo de habitación:

| Estado técnico | Texto visible | Descripción |
|---|---|---|
| `available_to_confirm` | Disponibilidad informada por la residencia. Requiere confirmación al enviar tu solicitud de reserva. | Hay disponibilidad declarada/semi-real. |
| `full` | Residencia completa. (Cuando aplica a **un tipo** de habitación: "{Tipo}: completa", ver `docs/08` §4.5.) | La residencia declara no tener cupos. |
| `not_updated` | Sin disponibilidad actualizada. | No hubo actualización dentro del plazo requerido. |
| `paused_by_residence` | Solicitudes pausadas por la residencia. | La residencia pausó temporalmente. |
| `paused_by_admin` | Disponibilidad pausada por EstuRed. | Admin pausó por control, reclamo o incumplimiento. |

---

## 10.3. Modo Gestión Operativa

Estados por plaza/cama:

| Estado técnico | Texto visible | Descripción |
|---|---|---|
| `available` | Disponibilidad asegurada. | Plaza disponible con gestión operativa actualizada. |
| `in_contact` | Solicitud en proceso. | Hay una solicitud avanzando. |
| `temporarily_held` | Plaza retenida temporalmente. | La residencia informó pago recibido, falta fee EstuRed. |
| `reserved` | Reservada. | Reserva confirmada en EstuRed. |
| `occupied` | Ocupada. | Hay residente alojado. |
| `blocked` | Bloqueada. | Bloqueo manual. |
| `maintenance` | Fuera de operación. | Mantenimiento. |
| `unavailable` | No disponible. | No disponible por otro motivo. |

---

## 10.4. Reglas

- Cada residencia define disponibilidad por tipo de habitación y plaza.
- La residencia debe actualizar disponibilidad al menos cada **30 días** o marcar estado `full`.
- Si no actualiza: recibe recordatorios, puede mostrarse como `not_updated`.
- Si el estado `not_updated` persiste más de **15 días**, la residencia desaparece de búsquedas activas hasta que actualice.
- El estado `full` lo selecciona la residencia cuando no tiene cupos reales.
- Con `not_updated` se reciben solicitudes, con advertencia, solo hasta que se oculta de las búsquedas (día 45).
- Desde el día 45 (`hidden_from_search_at`) no se admiten solicitudes ni propuestas nuevas para ese tipo (DR69).
- El rechazo constante por falta de disponibilidad sin actualizar penaliza visibilidad.

---

# 11. Máquina de estados: Lista de espera

## 11.1. Entidad

```
waitlist_entry
```

---

## 11.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `active` | El estudiante está en lista de espera. |
| `availability_notification_sent` | Se notificó que apareció disponibilidad. |
| `retention_check_sent` | A los 90 días se envió recordatorio para confirmar continuidad. |
| `student_activated_request` | El estudiante decidió activar una solicitud. |
| `removed_by_student` | El estudiante salió voluntariamente. |
| `removed_by_residence` | La residencia eliminó manualmente al estudiante. |
| `removed_by_admin` | Admin eliminó por control o soporte. |
| `removed_due_to_confirmed_reservation` | Se confirmó una reserva del estudiante (en cualquier residencia). Se anula la entrada y se lo notifica. |
| `closed_by_residence` | La residencia cerró la lista de espera para ese tipo/plaza. |
| `expired` | **(DR40, 2026-11-07)** Terminó el mes de ingreso que el estudiante eligió: sale sola de la lista (`removed_reason = 'month_passed'`). Se lo notifica una vez y puede sumarse de nuevo. |

---

## 11.3. Reglas

- Estar en lista de espera no cuenta como solicitud activa.
- No puede anotarse en lista de espera con fechas superpuestas a una reserva vigente o estadía en curso (§5.6bis); sí para fechas posteriores al fin de ese período.
- **Al confirmarse una reserva del estudiante (`confirmed`), el sistema anula automáticamente todas sus entradas de lista de espera** (`removed_due_to_confirmed_reservation`, `removed_reason` con el motivo), en la misma residencia o en otras. *(Decisión del dueño 2026-10-23, DR2.)*
  - **Aviso al estudiante:** se lo notifica indicando **cuáles** listas se anularon (residencia y tipo de habitación) y **por qué** (confirmó una reserva).
  - **Favoritos:** esas residencias quedan **solo en sus favoritos** (se agregan si no estaban). El estudiante decide si las mantiene o las quita de favoritos; el sistema no las vuelve a anotar ni las quita por su cuenta.
  - Las anuladas dejan de contar para la residencia (sale de su lista de espera).
- Al sumarse, el estudiante elige **un mes de ingreso** o «Cuando haya lugar» (DR40). `desired_start_date` guarda el día 1 del mes; `null` = sin mes.
- A los 90 días, el sistema envía recordatorio para que el estudiante confirme si quiere seguir.
- **Vencimiento por mes (DR40, 2026-11-07):** `active` y `retention_check_sent` con mes elegido ya terminado (fin del último día del mes, hora de Buenos Aires) pasan a `expired`. **No** vence `availability_notification_sent` (flujo en curso). Sin mes, la entrada no vence por fecha. Reemplaza la regla anterior «la lista no vence automáticamente por tiempo».
- **Orden en la residencia (DR40):** por tipo; (a) con respuesta corriendo primero, (b) mes ascendente, (c) antigüedad (FIFO), (d) «Cuando haya lugar» al final (FIFO).
- **Aviso por lote y decisión del estudiante (DR41, 2026-11-07):** la residencia puede avisar a varias entradas `active` / `retention_check_sent` a la vez (tope 50 por lote, un aviso y una auditoría por entrada); pasan a `availability_notification_sent` (`notified_at`). El estudiante decide: enviar solicitud (`student_activated_request`), seguir esperando (vuelve a `active` y, si venía de un aviso «hay lugar», guarda `waiting_confirmed_at`, «Decidió esperar»; se limpia si lo reavisan) o salir (`removed_by_student`). Un aviso sin respuesta no vence (propuesta pendiente de validar: 7 días y vuelve a `active`).
- Cuando aparece disponibilidad: los estudiantes reciben notificación especial. La residencia puede contactar. No se activa solicitud automáticamente.

---

# 12. Máquina de estados: Renovaciones

## 12.1. Entidades

```
renewal_request     (solicitud del estudiante o intención)
renewal_offer       (oferta formal emitida por la residencia)
```

Las renovaciones son Must Have del MVP. Se separan en dos entidades para evitar el solapamiento detectado en la auditoría.

---

## 12.2. Estados técnicos: renewal_request

| Estado técnico | Descripción |
|---|---|
| `created_by_student` | El estudiante expresó interés en renovar. No es oferta vinculante. |
| `notified_to_residence` | La residencia fue notificada de la solicitud del estudiante. |
| `offer_received` | La residencia emitió oferta formal. |
| `closed_no_offer` | La residencia no emitió oferta. |
| `superseded_by_offer` | La renovación continúa en el estado de la `renewal_offer`. |

---

## 12.3. Estados técnicos: renewal_offer

| Estado técnico | Descripción |
|---|---|
| `draft` | La residencia está creando la oferta. |
| `sent` | La residencia envió la oferta formal al estudiante. |
| `viewed` | El estudiante vio la oferta. |
| `accepted_by_student` | El estudiante aceptó. |
| `rejected_by_student` | El estudiante rechazó. |
| `expired` | Venció la fecha límite de aceptación. |
| `expired_no_student_payment` | El estudiante aceptó pero no pagó a la residencia dentro del plazo de 48 horas. |
| `residence_payment_pending` | El estudiante debe pagar a la residencia para renovar. Solo ofertas aceptadas antes de DR93 (e); las nuevas no pasan por acá. |
| `residence_payment_reported` | La residencia marcó Pago recibido. |
| `estured_fee_pending` | Falta pagar fee EstuRed de renovación. |
| `estured_fee_processing` | Fee de renovación en proceso. |
| `confirmed` | Renovación confirmada. Fee pagado. |
| `receipt_pending` | Comprobante de renovación pendiente. |
| `receipt_issued` | Comprobante de Renovación Confirmada emitido. |
| `cancelled_by_residence` | La residencia canceló la oferta o renovación. |
| `cancelled_by_student` | El estudiante canceló antes de confirmar. |
| `disputed` | Reclamo o mediación activo. |

---

## 12.4. Reglas

- La residencia emite la oferta formal de renovación.
- El estudiante puede expresar interés (`renewal_request`), pero eso no crea oferta vinculante.
- La oferta debe incluir: período renovado, precio, moneda, política de ajustes, monto a pagar a residencia si aplica y fecha límite de aceptación.
- Si el estudiante acepta (DR93 (e), P9, 2026-12-09): **no hay pago a la residencia por la plataforma**. El estudiante ya vive ahí y le paga en persona, por fuera. La oferta pasa de `sent`/`viewed` directo a `estured_fee_pending` (sin `residence_payment_pending` ni `residence_payment_reported`):
  - EstuRed cobra fee de renovación (el estudiante informa el pago);
  - el admin confirma el cobro → renovación confirmada;
  - Comprobante de Renovación Confirmada emitido.
- Renta y matrícula de la oferta son informativas: se pagan directo a la residencia. `residence_payment_pending` queda solo para ofertas aceptadas antes de DR93 (e), que terminan con el flujo anterior.
- **El fee de renovación usa exactamente la misma lógica que el fee de reserva inicial**, sin excepciones: 5% sobre tarifa mensual × duración del período renovado + matrícula/cargo de renovación no reembolsable si aplica, excluyendo depósito reembolsable. Decisión tomada para reducir complejidad de código.
- **Al confirmarse la renovación, el sistema extiende la estadía del residente (`resident_stays.end_date` pasa al fin del período renovado) y la plaza mantiene su estado de ocupación** (`occupied`/`reserved` según corresponda). La renovación no crea una `reservation` nueva.

---

# 12bis. Máquina de estados: Quiero cambiar (cambio de residencia de un estudiante alojado)

*Decisión del dueño, 2026-10-23 (`docs/00` §31, DR3, DR3b). Entidad nueva y separada: no es una renovación, ni una solicitud, ni una reserva. Lo marcado como supuesto es reversible y está listado en `GAPS.md`.*

## 12bis.1. Entidad

```
stay_change_intent
```

Es el aviso formal que un estudiante ya alojado le hace a su residencia actual: "estoy buscando otro lugar". Lo inicia **siempre el estudiante** (si es menor, con confirmación del familiar: §12bis.3). No cancela ni modifica la reserva o la estadía vigente, no libera la plaza y no cierra la estadía: **la salida la inicia siempre la residencia actual** (§12bis.4, "Salida anticipada").

---

## 12bis.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `pending_guardian_confirmation` | Un estudiante **menor** inició el aviso; **no se envía** a la residencia ni habilita nada hasta que el familiar vinculado lo confirma. |
| `open` | El aviso está enviado. La residencia actual fue notificada y puede responder. Rige la excepción a §5.6bis. |
| `cancelled_by_student` | El estudiante canceló el aviso (decidió quedarse o dejó de buscar). Vuelve a regir §5.6bis. Terminal. |
| `resolved_new_reservation` | Se confirmó una reserva (`confirmed`) del estudiante en **otra** residencia. Terminal. |
| `expired` | El aviso venció sin resolverse (a los 90 días sin que el estudiante confirme que sigue buscando, o al registrarse la salida real de la estadía sin reserva nueva en EstuRed). Terminal. |

---

## 12bis.3. Transiciones permitidas

| Desde | Hacia | Actor | Condición |
|---|---|---|---|
| (ninguno) | `open` | Estudiante mayor | Reserva vigente `confirmed`/`receipt_pending`/`receipt_issued` o estadía `pending_activation`/`active` sin salida real; sin otro aviso abierto o pendiente; cuenta activa; **checkbox obligatorio** de aceptación de las reglas del aviso. |
| (ninguno) | `pending_guardian_confirmation` | Estudiante menor | Mismas condiciones; requiere familiar vinculado activo. |
| `pending_guardian_confirmation` | `open` | Familiar vinculado | Confirma el aviso (`guardian_confirmed_at`). Recién ahí se notifica a la residencia. |
| `pending_guardian_confirmation` | `cancelled_by_student` | Estudiante | Retira el aviso antes de la confirmación. |
| `open` | `cancelled_by_student` | Estudiante | **Sin pago en curso** (§12bis.4, "Cancelar"). |
| `open` | `resolved_new_reservation` | Sistema | Una reserva del estudiante pasa a `confirmed` en una residencia distinta a la del aviso. |
| `open` | `expired` | Sistema | Pasaron 90 días sin confirmación del estudiante (se le avisa antes), o se registró la salida real de la estadía. |

Una vez en estado terminal, para volver a avisar el estudiante crea un aviso nuevo. Nunca más de uno `pending_guardian_confirmation`/`open` por estudiante. *(Supuesto: un aviso pendiente de confirmación vence con el mismo plazo de 90 días desde su creación.)*

---

## 12bis.4. Reglas

**Preaviso y plazos.** El preaviso **empieza al presionar "Quiero cambiar"** (`notice_started_at`; en menores, desde la confirmación del familiar). Desde el primer momento el estudiante puede enviar solicitudes y anotarse en listas de espera. **Hasta cumplirse 48 h** desde `notice_started_at` *(supuesto reversible)* no puede **avanzar al pago ni a la confirmación de una reserva nueva**: el sistema no habilita el pago a la residencia nueva (`contact_established` → `residence_payment_pending`), no se registra pago a residencia ni se cobra el fee EstuRed. El plazo de 48 h de pago a la residencia (D6) cuenta desde que el pago queda habilitado, no antes. El aviso vence a los **90 días** (recordatorio a los 80).

**Vinculación (decisión del dueño, Ciclo 59).** Toda solicitud o lista de espera creada mientras el aviso está `open` hacia una residencia distinta de la actual queda vinculada al aviso (`stay_change_intent_id`), haya o no superposición de fechas: la residencia nueva ve "en proceso de mudanza", rige el preaviso de 48 h antes de pagar y se cierra si el aviso se cancela. Un aviso con una solicitud en pago en curso no vence por tiempo.

**Qué habilita (excepción a DR1).** Mientras el aviso está `open`, el estudiante puede enviar solicitudes de reserva y anotarse en listas de espera de **otras** residencias con fechas que se superponen con su período vigente (§5.6bis). Siguen vigentes: máximo de 2 solicitudes activas (§5.6), pausa de la segunda al avanzar la primera, validaciones de cada flujo y la prohibición de prometer disponibilidad. Una lista de espera creada así avisa disponibilidad exactamente igual que una normal (§11.3). Solicitudes y listas de espera creadas bajo la excepción guardan el `stay_change_intent_id` (`docs/06` §14bis). **Quien confirma y paga una reserva nueva bajo el aviso debe mudarse**: la reserva nueva no es una opción de reserva a medias, y su cancelación se rige por las reglas vigentes (revocación del fee de 10 días, `docs/10` §15.4; condiciones de la residencia), sin reglas nuevas.

**Quién ve qué.**
- La **residencia actual** ve el aviso (estudiante, fecha estimada de salida, mensaje) y puede responderlo. **No** ve a qué residencias consulta ni en qué listas está; al confirmarse una reserva nueva ve **solo la fecha de ingreso** a la nueva, **no** su nombre.
- La **residencia nueva** (la que recibe la solicitud o la lista de espera) ve una señal **"en proceso de mudanza"** sobre esa solicitud/lista. **No** ve de qué residencia viene ni el motivo del cambio. El estudiante puede, si quiere, contarlo en un **campo opcional** de la solicitud/lista nueva (`move_context_note`); EstuRed no lo completa ni lo exige. *(Esto reemplaza el supuesto previo de interruptor y de invisibilidad total entre residencias.)*
- El **familiar vinculado** ve el aviso, la fecha estimada y la respuesta de la residencia, y recibe las notificaciones, pero **no ve el mensaje privado del estudiante** (`student_message`). Solo puede **confirmar** el aviso de un menor; no lo crea, no lo edita ni lo cancela (§15.3). Puede proponer solicitudes como siempre; la validación de §5.6bis considera el aviso abierto al crearlas y al aprobarlas.

**Editar.** Mientras el aviso está `open`, el estudiante puede editar fecha estimada y mensaje; cada versión queda auditada y la residencia actual es notificada del cambio.

**Política de salida anticipada de la residencia.** Cada residencia define **una sola vez en su perfil** el **depósito** (campo de condiciones ya existente) y las **cláusulas básicas** de sus derechos y obligaciones sobre el depósito y la salida anticipada (`early_exit_policy_text`). Esa política se **muestra en la ficha pública antes de reservar** y se **precarga** en el formulario de respuesta al aviso, que la residencia puede completar o ajustar para el caso.

**Respuesta de la residencia.** La residencia actual puede responder con: mensaje, **costos** de salida anticipada (texto y, opcionalmente, un monto de referencia en USD), **condiciones** (p. ej. depósito, estadía mínima, preaviso) y **detalles de la salida** (fecha prevista, entrega de la habitación), precargados desde su política. Puede editarla mientras el aviso esté `open`; cada versión queda auditada. La respuesta es **informativa**: EstuRed no fija, cobra, garantiza ni media esos costos (plataforma intermediaria), y no reemplaza el contrato entre las partes. Cualquier disputa va por Soporte (§17), que no se suspende ni acelera por el aviso.

**Cancelar.** El estudiante puede cancelar el aviso mientras **no haya un pago en curso** *(supuesto de alcance: una solicitud creada bajo el aviso en `residence_payment_pending` o posterior, o una reserva creada bajo el aviso en `pending_estured_fee`/`estured_fee_processing`/`estured_fee_failed`)*; con pago en curso, cancelar queda bloqueado y se resuelve con **Soporte**. Al cancelar, la UI pide confirmación y se **cierran todas las solicitudes y listas de espera creadas bajo ese aviso**: las listas quedan `removed_by_student` (`removed_reason = stay_change_cancelled`) y las solicitudes `cancelled_by_student`. **Se avisa a esas residencias** con la notificación estándar de cierre por el estudiante, sin mencionar el aviso de cambio. Vuelve a regir DR1. La residencia actual es notificada de la cancelación.

**Resolver.** Al confirmarse la reserva nueva (`reservation.confirmed` en otra residencia, con pagos hechos y fee cobrado):
- el aviso pasa a `resolved_new_reservation` y guarda `resolved_reservation_id`;
- DR2 corre igual que siempre: se anulan **todas** sus listas de espera, se lo notifica cuáles y por qué, y esas residencias quedan solo en favoritos (§11.3);
- las otras solicitudes activas se cierran como siempre (`closed_due_to_other_confirmed_reservation`);
- se notifica a la residencia actual: **"Este estudiante tiene una reserva confirmada a partir de DD/MM/AAAA en otra residencia"** (solo la fecha de ingreso, sin nombrar la residencia);
- **la estadía actual NO se cierra sola** (D11: nunca cierre automático): la residencia actual la finaliza como salida anticipada cuando el estudiante se retira (siguiente punto).

**Salida anticipada.** Cuando el estudiante se retira, **la residencia actual finaliza la estadía** con "Registrar salida" marcada como **salida anticipada**, y debe indicar el **estado del depósito**: `returned` (devuelto), `not_returned` (no devuelto) o `no_deposit` (sin depósito), con una **nota libre de la residencia** y una **nota opcional del estudiante** (`docs/06` §14bis.3). **Si no hay depósito, la residencia es responsable de cobrar lo necesario antes de que el estudiante se retire.** **EstuRed no se responsabiliza por mensualidades impagas, incobrables ni morosos, bajo ninguna circunstancia** (copy obligatorio: `docs/10` §21bis). El tramo en que el estudiante tiene dos reservas vigentes (hasta la salida real) lo gestionan las partes; EstuRed no arbitra la renta doble.

**Pagos.** No hay regla nueva de reembolso. Lo pagado a la residencia (nueva o actual) se rige por la política de cada residencia y el acuerdo con el estudiante; el fee EstuRed, por la revocación/reembolso vigente (`docs/10` §15.4). Ninguna pantalla ni copy del aviso promete devoluciones.

**Interacción con renovaciones.**
- No se puede crear el aviso si hay una `renewal_offer` del mismo período en `accepted_by_student` o posterior sin terminar (pago/fee en curso): primero se resuelve la renovación.
- Con una oferta de renovación `sent`/`viewed` o un `renewal_request` abierto el aviso sí puede crearse; la residencia ve ambos y decide. El aviso no rechaza ni cancela la oferta (el estudiante la rechaza por su flujo si corresponde).
- Si el estudiante **ya es renovante** (renovación confirmada, `expected_end_date` extendido), puede avisar igual: el período vigente que se excepciona es el extendido, y los costos que informe la residencia pueden reflejar ese compromiso.
- La confirmación de una renovación del mismo estudiante **no** resuelve ni cancela el aviso, y *(supuesto reversible)* **no debe anular** las listas de espera creadas bajo el aviso (DR2 habla de confirmar una **reserva**).

**Notificaciones.** Al enviarse el aviso (creación de un mayor o confirmación del familiar de un menor): a la residencia actual ("Un residente avisó que busca cambiar de residencia"), al estudiante y al familiar vinculado. Al pedir confirmación de un menor: al familiar. Al responder la residencia: al estudiante y al familiar. Al editar, cancelar, resolver o vencer: a la residencia actual, al estudiante y al familiar; al cancelar, además, a las residencias de las solicitudes/listas cerradas. A los 80 días: recordatorio al estudiante para confirmar que sigue buscando. WhatsApp: sin API, solo botón pre-formateado como en el resto del producto.

**Auditoría.** Cada transición, cada edición del estudiante y cada versión de la respuesta de la residencia generan registro de auditoría (entidad `stay_change_intent`, estado anterior/nuevo, actor, rol, fuente).

**Qué no hace.** No promete disponibilidad en otra residencia, no reserva lugar, no sustituye ni cancela la reserva/estadía vigente, no cierra la estadía, no genera cobros ni fee propios, no emite comprobantes y no modifica snapshots ni tarifas.

---

# 12ter. Máquina de estados: Seguimiento post-ingreso (DR14)

*Decisión del dueño, 2026-10-25 (`docs/00` §31, DR14). Entidad nueva y separada: no es un reclamo, una renovación ni una calificación pública. Lo marcado como supuesto es reversible.*

## 12ter.1. Entidad

```
stay_followup
```

Es el seguimiento automático que se dispara **a los 5 días del ingreso** de un residente (inicio efectivo en `resident_stays`): la residencia recibe un aviso para que consulte por su cuenta y EstuRed envía una encuesta corta al estudiante (y al guardián si es menor). **Una por estadía** *(supuesto)*.

## 12ter.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `scheduled` | Creado al pasar la estadía a `active` con `start_date`; `due_at` = `start_date` + 5 días. Aún no corrió. |
| `sent` | Llegó el día: se avisó a la residencia y se envió la encuesta (si hay cuenta de estudiante). Espera respuesta. |
| `answered` | El estudiante (o el guardián, si es menor) respondió. |
| `no_response` | Pasaron 14 días desde `sent` sin respuesta *(supuesto de plazo)*. Terminal. |
| `reviewed` | Admin/superadmin leyó la respuesta y registró qué decidió (comunicar algo o no). Terminal. |
| `cancelled` | La estadía se cerró (`end_date`) o se canceló antes de `due_at`. Terminal. |

## 12ter.3. Transiciones permitidas

| Desde | Hacia | Actor | Condición |
|---|---|---|---|
| (ninguno) | `scheduled` | Sistema | Estadía `active` con `start_date` definida. |
| `scheduled` | `sent` | Sistema (job) | `due_at <= now()` y la estadía sigue `active`. |
| `scheduled` | `cancelled` | Sistema | La estadía se cierra antes de `due_at`. |
| `sent` | `answered` | Estudiante / guardián | Responde la encuesta. |
| `sent` | `no_response` | Sistema | 14 días sin respuesta. |
| `answered` | `reviewed` | Admin/superadmin | Marca como revisada (con nota interna). |

## 12ter.4. Reglas

- **Privacidad:** la residencia **no ve** la respuesta, ni el estado `answered`/`no_response`, ni la nota del admin; solo recibe el aviso de recordatorio («consultale por tu cuenta cómo viene su estadía»). Ven la respuesta solo admin y superadmin.
- **Qué hace EstuRed con la respuesta:** lo decide el admin caso por caso; puede no comunicar nada. Si comunica algo a la residencia, es por Soporte y con registro de auditoría. No hay penalización automática.
- **Menores:** la encuesta también se envía al guardián vinculado; cada uno responde por separado (DR3b: el guardián no ve las respuestas del estudiante, y viceversa).
- **Sin cuenta de estudiante** (estadía cargada por la residencia, `pending_activation`): se avisa solo a la residencia; no hay encuesta.
- **Descubrimiento por fecha *(supuesto reversible, fase 3)*:** el job programa los seguimientos revisando `resident_stays` (no hay gancho en cada flujo que activa una estadía). Solo toma estadías con `start_date` en los últimos 14 días o a futuro, para no avisar por ingresos viejos al activar el job. Cuentan como vigentes `active`, `pending_activation`, `visibility_limited` y `hidden_by_user` (con `is_current` y sin `end_date` pasada). Si una estadía sin cuenta se vincula después, el seguimiento toma al estudiante y recibe la encuesta. Si la entrega falla, el seguimiento vuelve a `scheduled` y se reintenta.
- **Copy:** no promete resolución ni garantías; «Soporte», no «mediación».
- **Auditoría:** cada transición y la revisión del admin generan registro (entidad `stay_followup`).

---

# 13. Máquina de estados: Residencia

## 13.1. Entidad

```
residence
```

---

## 13.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `draft` | Residencia creada pero incompleta. |
| `pending_verification` | Perfil completo, esperando verificación. |
| `verification_scheduled` | Visita presencial programada. |
| `verified_active` | Residencia verificada y publicada. |
| `needs_changes` | Debe corregir información. |
| `paused_by_residence` | Residencia pausada voluntariamente. |
| `paused_by_admin` | EstuRed pausó la residencia. |
| `suspended` | Suspendida por incumplimientos. |
| `verification_expired` | Venció la verificación anual. |
| `archived` | Archivada. |

---

## 13.3. Reglas

- Una residencia no verificada no publica.
- La verificación presencial es obligatoria.
- La verificación vence anualmente.
- Debe existir checklist firmado por ambas partes.
- La residencia debe aceptar términos, condiciones, disclaimer y deslinde de responsabilidades.
- Un owner puede tener hasta **10 residencias**, cada una con su propio estado.
- El modo (Perfil Verificado / Gestión Operativa) se gestiona mediante feature flags por residencia.
- **`needs_changes` → `pending_verification` (DR5, `docs/00` §31):** el admin pide cambios con un mensaje visible para la residencia; la residencia corrige y reenvía a revisión (el equipo vuelve a verla como pendiente). Desde `suspended` no se reenvía.
- **`pending_verification` → `verification_scheduled` (DR7):** el admin programa la visita presencial (`scheduled_at`); no se puede aprobar sin la fecha de la visita realizada (`visited_at`). Aprobar → `verified_active`; rechazar → `suspended`; pedir cambios → `needs_changes`. Toda decisión es un update condicional por el estado actual (`pending_verification`, `verification_scheduled`, `verification_expired`; el rechazo también desde `needs_changes`).
- **Requisitos para enviar (DR59, `docs/00`):** el envío desde `draft`, el reenvío desde `needs_changes` y el de `verification_expired` exigen datos básicos, servicios y áreas comunes, una regla, reglamento publicado (o PDF), 3 preguntas esenciales listas, 2 universidades, un tipo de habitación con tarifa, 3 fotos propias y condiciones de reserva completas (depósito y salida anticipada solo si los eligió). **Requisito 10 (DR63, pendiente de implementar):** cobro de la reserva con al menos una opción completa: «Cobro con medios habilitados» con 1 medio o más y sus datos de cobro, o «Contacto directo por WhatsApp» (sin dato extra). El servidor los recalcula y rechaza el envío con la lista de lo que falta; guardar como borrador no se bloquea.
- **`verification_expired` → `pending_verification` (DR7):** el dueño reenvía la residencia a revisión con el mismo botón; la verificación interna `expired` vuelve a `documents_pending`. El admin la ve en su cola como "Vencida". Treinta días antes del vencimiento se avisa al equipo de la residencia.

---

# 14. Máquina de estados: Ediciones de perfil de residencia

## 14.1. Entidad

```
residence_profile_update
```

---

## 14.2. Estados técnicos (cambios que requieren aprobación)

| Estado técnico | Descripción |
|---|---|
| `draft_update` | Cambio iniciado. |
| `pending_admin_review` | Esperando revisión admin. |
| `approved` | Cambio aprobado y publicado. |
| `rejected` | Cambio rechazado. |
| `cancelled_by_residence` | La residencia canceló el cambio. |

---

## 14.3. Campos que requieren aprobación admin

- fotos;
- dirección;
- nombre comercial;
- servicios incluidos;
- reglas principales;
- condiciones de reserva;
- capacidad total;
- tipos de habitación;
- documentación de residencia.

---

## 14.4. Campos tarifarios

Los cambios de tarifas, matrícula, depósito y política de ajustes son gestionados por cada residencia sin aprobación previa, pero:

- quedan auditados;
- generan alerta admin si suben o bajan más del 15% en una sola edición;
- no alteran snapshots de solicitudes ya enviadas.

---

# 15. Máquina de estados: Familiar vinculado

## 15.1. Entidad

```
family_link
```

---

## 15.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `pending_student_approval` | Familiar solicitó vincularse, estudiante debe aprobar. |
| `active` | Vínculo activo. |
| `rejected_by_student` | Estudiante rechazó. |
| `revoked_by_student` | Estudiante revocó vínculo. |
| `revoked_by_family` | Familiar se desvinculó. |
| `suspended_minor_no_family` | Estudiante menor de edad sin familiar activo. Acciones sensibles bloqueadas. |

---

## 15.3. Reglas

- Un estudiante puede tener solo **1 familiar vinculado activo**.
- Un familiar puede vincularse a más de un estudiante.
- Un estudiante mayor de edad puede usar EstuRed sin familiar vinculado.
- Un estudiante menor de edad **necesita familiar vinculado** para finalizar registro y para acciones sensibles.
- Si el vínculo se revoca y el estudiante es menor sin otro familiar disponible, el sistema entra en estado `suspended_minor_no_family`. Se bloquean acciones sensibles y se notifica al admin.
- El familiar puede proponer solicitudes, cargar documentación, pagar fee EstuRed, cargar comprobantes y acceder al comprobante.
- El familiar **no decide** por el estudiante.
- Si el familiar paga, la Factura C del fee sale a nombre del familiar pagador. El comprobante de reserva queda asociado al estudiante.
- Cuando la solicitud fue iniciada por el familiar (`initiated_by = family_member`), el contacto de la residencia va al familiar (`contact_target = family_member`).

---

# 16. Máquina de estados: Residente / comunidad visible

## 16.1. Entidades

```
resident_profile
resident_stay
community_visibility_settings
```

---

## 16.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `created_by_residence` | La residencia cargó un residente con email. |
| `pending_activation` | El residente todavía no activó su cuenta. |
| `active` | El residente activó y configuró perfil. |
| `visibility_limited` | Perfil activo con visibilidad restringida. |
| `hidden_by_user` | El usuario eligió no mostrar perfil individual. |
| `inactive` | Ya no reside ahí o fue desactivado. |

---

## 16.3. Reglas

- El consentimiento de visibilidad se obtiene durante el registro, con información clara sobre qué datos se muestran y a quién.
- Si el residente no activó cuenta: aparece como "Residente pendiente de activar cuenta" o "Plaza ocupada". No se muestran datos personales.
- La residencia no puede obligar a mostrar perfil completo.
- Datos nunca visibles: apellido completo, mail, teléfono, fecha de nacimiento, universidad, documentos.
- Datos visibles según permiso: nombre + inicial, foto o avatar, edad, nacionalidad/bandera, carrera, ciudad de origen, hábitos, intereses.

## 16.4. Vinculación estudiante ↔ estadía *(DR19)*

- **Invitación personal** (`resident_stay_invitations`): `abierta → usada` (activó) · `→ rechazada` (el estudiante dijo «no soy yo») · `→ revocada` (la residencia mandó otra o corrigió el mail) · `→ vencida` (14 días). Una sola abierta por estadía. Al usarse, la estadía pasa de `pending_activation` a `active`.
- **Solicitud de vínculo** (`resident_link_requests`): `pending → approved` (la residencia une a una estadía sin cuenta o crea una `active`) · `pending → rejected`. Nunca se aprueba sola; el estudiante puede retirarla mientras está `pending`.
- **Confirmación del tutor** (`guardian_stay_confirmations`, DR32; solo estudiante menor): `pending → confirmed` (el familiar con vínculo activo confirma; recién ahí la estadía pasa a `active`) · `→ rejected` (el tutor dice «no es correcta») · `→ expired` (7 días sin respuesta) · `→ cancelled` (la estadía o la invitación cambiaron mientras tanto). Una `pending` por estudiante. Mientras está `pending` la estadía no se vincula.
- El vínculo exige prueba de identidad (enlace personal, código al mail o aprobación de la residencia), una sola estadía vigente por estudiante y, si es menor, familiar/tutor con vínculo activo.

---

# 17. Máquina de estados: Soporte / resolución de conflictos

## 17.1. Entidad

```
support_case
```

---

## 17.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `opened` | Caso abierto. |
| `terms_reminder_shown` | Se mostró recordatorio de términos y alcance. |
| `submitted` | Usuario confirmó que desea continuar. |
| `under_review` | EstuRed revisa el caso. |
| `needs_more_info` | Falta evidencia. |
| `waiting_other_party` | Se pidió respuesta a la otra parte. |
| `in_progress` | EstuRed está actuando. |
| `resolved_by_agreement` | Las partes llegaron a acuerdo. |
| `closed_no_action` | EstuRed cerró sin acción. |
| `closed_unresolved` | No hubo acuerdo. |
| `admin_action_taken` | EstuRed tomó acción (penalización, suspensión, reembolso). |

---

## 17.3. Reglas

- Antes de abrir un reclamo: mostrar recordatorio de términos, deslinde de responsabilidad y alcance de la intervención.
- EstuRed puede actuar en determinados casos. No está obligada a intervenir en todos.
- Abrir un reclamo **no suspende automáticamente** solicitud, reserva o renovación. **Excepción (DR73):** un caso `residence_payment` abierto frena el vencimiento de 48 h de esa solicitud; si se cierra con el plazo vencido y sin «Pago recibido», corre un plazo nuevo de 24 h.
- Admin puede suspender manualmente si el caso lo amerita.
- Se aceptan evidencias: fotos, videos, capturas, audios, documentos.
- **Usar el término "resolución de conflictos" o "soporte de gestión", no "mediación", en comunicación pública.**

---

# 18. Máquina de estados: Penalización / visibilidad de residencia

## 18.1. Entidad

```
residence_visibility_status
```

---

## 18.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `normal_visibility` | Sin penalización. |
| `warning` | Advertencia. |
| `reduced_visibility` | Menor visibilidad. |
| `temporarily_paused` | Pausada temporalmente. |
| `suspended` | Suspendida. |
| `removed_from_network` | Expulsada de la red. |

---

## 18.3. Factores y ponderación interna inicial

| Factor | Peso |
|---|---:|
| Respuesta y velocidad | 25% |
| Disponibilidad actualizada | 20% |
| Conversión a reserva | 20% |
| Perfil completo/verificado | 15% |
| Baja tasa de reclamos validados | 10% |
| Uso operativo de la plataforma | 10% |

Esta ponderación se usa internamente. No se muestra como ranking público en MVP.

---

# 19. Máquina de estados: Verificación de residencia

## 19.1. Entidad

```
residence_verification
```

---

## 19.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `not_started` | Todavía no inició verificación. |
| `documents_pending` | Faltan datos o documentos. |
| `visit_pending` | Falta visita presencial. |
| `visit_scheduled` | Visita presencial programada. |
| `under_review` | Admin está revisando. |
| `approved` | Verificación aprobada. |
| `rejected` | Verificación rechazada. |
| `needs_changes` | Debe corregir información. |
| `expired` | Verificación anual vencida. |
| `revoked` | Verificación revocada por incumplimiento. |

---

## 19.3. Reglas

- Residencia no verificada no publica.
- La visita presencial es obligatoria.
- La verificación vence anualmente.
- Debe guardarse checklist firmado por ambas partes.
- El sello visible es "Residencia Verificada".
- El alcance del sello aclara que EstuRed revisó identidad, ubicación y consistencia de fotos/información, no que garantiza la prestación futura del alojamiento.

---

# 20. Máquina de estados: Notificaciones

## 20.1. Entidad

```
notification_event
```

---

## 20.2. Estados técnicos

| Estado técnico | Descripción |
|---|---|
| `created` | Notificación creada. |
| `queued` | En cola de envío. |
| `sent` | Enviada. |
| `delivered` | Entregada (si el canal lo permite). |
| `failed` | Falló el envío. |
| `read` | Leída (si el canal lo permite). |
| `dismissed` | Descartada por usuario. |

---

## 20.3. Eventos mínimos que disparan notificación

- propuesta de solicitud recibida por estudiante (familiar la creó);
- propuesta de solicitud aprobada/rechazada (al familiar);
- propuesta de solicitud expirada (al familiar);
- solicitud enviada;
- solicitud recibida por residencia;
- recordatorio diario a residencia;
- contacto establecido;
- propuesta de ajuste enviada por residencia (al estudiante);
- propuesta de ajuste aceptada/rechazada (a la residencia);
- propuesta de ajuste expirada;
- 48 horas iniciadas para pago a residencia;
- 24 horas restantes para pago a residencia;
- solicitud vencida (con opción de actualizar parámetros);
- residencia marca Pago recibido;
- fee EstuRed pendiente;
- intento de cobro fallido;
- fee pagado;
- factura emitida;
- reserva confirmada;
- comprobante emitido;
- disponibilidad nueva para lista de espera;
- recordatorio de 90 días de lista de espera;
- listas de espera anuladas por reserva confirmada (al estudiante, con cuáles y por qué);
- seguimiento post-ingreso (DR14): recordatorio a la residencia al llegar el día 5; encuesta al estudiante y al guardián si es menor; respuesta recibida (solo a admin);
- aviso "Quiero cambiar" creado / respondido por la residencia / cancelado / resuelto / por vencer / vencido (a residencia actual, estudiante y familiar vinculado, según §12bis.4);
- oferta de renovación enviada;
- renovación aceptada;
- renovación confirmada;
- reclamo abierto;
- admin solicita información adicional.

Reglas:

- El usuario debe tener al menos un canal obligatorio.
- Email debe funcionar como respaldo para eventos críticos.
- WhatsApp: no hay integración API en MVP. El sistema genera mensajes pre-formateados que las partes pueden enviar manualmente.

---

# 21. Estados terminales por entidad

## 21.1. Propuesta de solicitud (family_application_proposal)

Terminales: `approved_by_student`, `rejected_by_student`, `expired`.

## 21.2. Solicitud (application_request)

Terminales: `converted_to_reservation`, `rejected`, `expired_no_residence_response`, `expired_no_student_payment`, `expired_offer_no_response`, `cancelled_by_student`, `cancelled_by_residence`, `closed_due_to_other_confirmed_reservation`.

No terminal especial: `disputed` (puede volver a otro estado mediante acción admin).

## 21.3. Reserva

Terminales o casi terminales: `receipt_issued`, `expired_fee_unpaid`, `cancelled_by_student`, `cancelled_by_residence`, `no_show`, `completed`.

No terminal especial: `disputed`.

**Salida de `disputed` (todas las entidades):** solo el admin puede sacar una entidad de `disputed`, devolviéndola al último estado previo registrado en `*_status_events` o llevándola a un estado terminal (`cancelled_*`, `closed_*`), siempre con motivo obligatorio y auditoría.

## 21.4. Fee EstuRed

Terminales: `paid`, `expired`, `refunded`, `chargeback`.

## 21.5. Lista de espera

Terminales: `student_activated_request`, `removed_by_student`, `removed_by_residence`, `removed_by_admin`, `removed_due_to_confirmed_reservation`, `closed_by_residence`, `expired`.

Transiciones nuevas (DR40): `active`/`retention_check_sent` → `expired` cuando pasa el mes de ingreso elegido. Sin mes no vence por fecha. `retention_check_sent` no es terminal.

## 21.6. Aviso "Quiero cambiar" (stay_change_intent)

Terminales: `cancelled_by_student`, `resolved_new_reservation`, `expired`. `open` no es terminal.

## 21.7. Seguimiento post-ingreso (stay_followup)

Terminales: `no_response`, `reviewed`, `cancelled`. `scheduled`, `sent` y `answered` no son terminales.

---

# 22. Casos borde obligatorios para QA

1. Familiar crea propuesta → estudiante aprueba → se convierte en solicitud con `initiated_by = family_member` y `contact_target = family_member`.
2. Familiar crea propuesta → estudiante rechaza → familiar notificado, no hay solicitud creada.
3. Familiar crea propuesta → 48h sin respuesta → propuesta expira, familiar notificado.
4. Propuesta en `pending_student_approval` no cuenta en el límite de 2 solicitudes.
5. Solicitud vence a las 48h → se muestra detalle + botón "Actualizar con mismos parámetros".
6. Residencia intenta enviar segunda propuesta de ajuste → bloqueado (proposal_count = 1 máximo).
7. Residencia envía propuesta de ajuste → timer de 48h se reinicia.
8. Estudiante acepta propuesta de ajuste → `snapshot_final` actualizado, fee recalculado sobre nuevos valores.
9. Estudiante rechaza propuesta y elige continuar con condiciones originales → `conditions_accepted` con `snapshot_original`.
10. Estudiante rechaza propuesta y cierra la solicitud → `cancelled_by_student`.
11. Propuesta de ajuste sin respuesta en 48h → `expired_offer_no_response`.
12. Estudiante intenta enviar 3ª solicitud activa → bloqueado.
13. Solicitud activa avanza → la otra pasa a `paused_due_to_other_active_request`.
14. Solicitud pausada se reactiva cuando la activa vence.
15. Plaza con 3 solicitudes visibles + 2 en cola.
16. Residencia marca pago recibido → fee activado → cobro duplicado bloqueado por idempotencia.
17. Fee falla 3 veces dentro de 48h → fee pasa a `expired` y la reserva a `expired_fee_unpaid`.
18. Fee pagado pero falla generación de comprobante → reserva `confirmed`, comprobante `generation_failed`.
19. Admin reemite comprobante → auditado.
20. Residencia cancela después de reserva confirmada → estudiante puede abrir reclamo.
21. Estudiante no se presenta en 24h → residencia puede marcar `no_show`.
22. Residencia edita tarifa con variación mayor al 15% → alerta admin.
23. Solicitud guarda snapshot → residencia edita tarifa → snapshot no cambia.
24. Disponibilidad `not_updated` por más de 15 días → residencia desaparece de búsquedas.
25. Estudiante con reserva confirmada sale automáticamente de todas las listas de espera → recibe una notificación con cuáles se anularon y por qué, y esas residencias quedan solo en sus favoritos (no se quitan ni se reanotan solas).
25bis. Estudiante con reserva `confirmed` (o estadía `pending_activation`/`active`) intenta enviar una solicitud o anotarse en lista de espera con fechas que se superponen a su período → bloqueado con mensaje explicativo; para un ingreso posterior al fin de contrato → permitido (siempre dentro del máximo de 2 solicitudes activas).
26. Estudiante menor sin familiar activo → estado `suspended_minor_no_family` → acciones sensibles bloqueadas, admin notificado.
27. Owner accede a residencia 1 y residencia 2 → contexto activo visible en header → datos de residencia 2 no visibles al operar en residencia 1.
28. Staff con acceso solo a residencia 1 intenta acceder a residencia 2 → bloqueado.
29. Fee cobrado en USD via PayU → se registra monto en ARS y USD, con tipo de cambio del snapshot.
30. Reclamo abierto → reserva no se suspende automáticamente.
31. Admin suspende residencia manualmente → auditado.
32. Rechazos reiterados por `no_availability` → alerta admin.
33. Reserva en `pending_estured_fee` sin ningún intento de pago en 48h → `expired_fee_unpaid` (no `cancelled_by_student`).
34. Estudiante menor de edad envía solicitud propia → `contact_target = family_member`; el botón de WhatsApp usa el número del familiar.
35. Fee `paid` recibe chargeback → alerta admin; reserva y comprobante sin cambios automáticos.
36. Estudiante ejerce revocación dentro de los 10 días → reserva `cancelled_by_student` (`reason_code = student_revocation_right`), comprobante `voided`, fee permanece `paid`, se abre `support_case` de revisión.
37. Estudiante alojado presiona "Quiero cambiar" → aviso `open`, la residencia actual y el familiar son notificados; puede enviar solicitud o anotarse en lista de espera de otra residencia con fechas superpuestas (siempre dentro del máximo de 2 solicitudes activas).
38. Estudiante con aviso `open` cancela → vuelve a regir §5.6bis; listas de espera superpuestas creadas bajo el aviso pasan a `removed_by_student`; si tiene una solicitud en `residence_payment_pending` o posterior, no puede cancelar hasta cerrarla.
39. Estudiante con aviso `open` confirma reserva en otra residencia → aviso `resolved_new_reservation`; DR2 anula sus listas de espera y las deja en favoritos; la residencia actual es notificada con la fecha de ingreso, sin el nombre de la nueva residencia; la estadía actual no se cierra sola.
40. Una residencia distinta a la actual consulta la solicitud de un estudiante con aviso `open` → no ve que está alojado ni el aviso (salvo que el estudiante haya activado el interruptor opcional).
41. Estudiante con oferta de renovación en `accepted_by_student` o posterior intenta crear el aviso → bloqueado hasta resolver la renovación; con oferta `sent`/`viewed` → permitido.
42. La residencia actual responde con costos y condiciones de salida → estudiante y familiar notificados; la respuesta es informativa y queda auditada; EstuRed no cobra ni media.
43. Aviso `open` sin confirmación a los 90 días, o salida real registrada sin reserva nueva en EstuRed → `expired`.

---

# 23. Flujo mínimo esperado (happy path)

```
family_application_proposal.pending_student_approval
→ family_application_proposal.approved_by_student
→ application_request.submitted (initiated_by=family_member, contact_target=family_member)
→ application_request.under_review
→ application_request.contact_established
→ application_request.offer_pending_student_acceptance [opcional — solo si hay negociación]
→ application_request.conditions_accepted [opcional — solo si hubo negociación]
→ application_request.residence_payment_pending
→ application_request.residence_payment_reported
→ application_request.converted_to_reservation
→ reservation.pending_estured_fee
→ estured_fee_payment.processing
→ estured_fee_payment.paid
→ reservation.confirmed
→ reservation.receipt_pending
→ booking_receipt.pending_generation
→ booking_receipt.issued
→ reservation.receipt_issued
```

Happy path sin propuesta del familiar:

```
application_request.submitted (initiated_by=student)
→ application_request.contact_established
→ application_request.residence_payment_pending
→ application_request.residence_payment_reported
→ application_request.converted_to_reservation
→ reservation.pending_estured_fee
→ estured_fee_payment.paid
→ reservation.confirmed
→ booking_receipt.issued
→ reservation.receipt_issued
```

---

# 24. Reglas de implementación para Claude Code

1. No fusionar solicitud, reserva y pago en una sola entidad.
2. No llamar reserva confirmada a una operación sin fee EstuRed pagado.
3. No emitir comprobante antes de reserva confirmada.
4. No cerrar solicitudes alternativas hasta que exista reserva confirmada.
5. No vencer lista de espera por tiempo salvo por el mes de ingreso elegido (DR40); sin mes no vence por fecha.
6. No permitir publicar residencias no verificadas.
7. No permitir que cambios tarifarios alteren snapshots de solicitudes existentes.
8. No mostrar datos sensibles nunca.
9. No mostrar rankings públicos de residencias.
10. No implementar Señales de Convivencia en esta etapa.
11. No implementar IA avanzada como dependencia del MVP.
12. No omitir audit logs en acciones críticas.
13. No hacer que el reclamo suspenda estados automáticamente.
14. No permitir que la residencia confirme múltiples solicitudes para la misma plaza al mismo tiempo.
15. No permitir que un estudiante tenga más de 2 solicitudes activas.
15bis. No permitir solicitudes ni listas de espera con fechas superpuestas a una reserva vigente o estadía en curso del estudiante (§5.6bis), salvo que el estudiante tenga un aviso "Quiero cambiar" en `open` (§12bis).
15ter. No fusionar el aviso "Quiero cambiar" con renovación, solicitud ni reserva; no cerrar automáticamente la estadía actual al resolverlo; no mostrar el aviso ni la condición de alojado a residencias que no sean la actual (salvo decisión del estudiante).
16. No permitir que la residencia envíe más de 1 propuesta de ajuste por solicitud.
17. No permitir que el familiar envíe solicitudes directamente a la residencia sin aprobación del estudiante.
18. No calcular el fee sobre los valores originales si hubo propuesta de ajuste aceptada. Usar siempre `snapshot_final`.
19. El cobro del fee debe ser idempotente. Un webhook recibido múltiples veces no debe generar cobro duplicado.
20. No usar strings libres para estados. Usar enums definidos en este documento.

---

# 25. Pendientes no bloqueantes

- Revisión legal de términos y condiciones.
- Revisión legal de no reembolso y derecho de arrepentimiento.
- Tratamiento de datos personales y menores de edad.
- Texto final de disclaimers.
- Criterios detallados de penalización cuando haya datos suficientes.
- Diseño final de colores, iconos y microcopy por estado.
- Precio del plan pago de Gestión Operativa.

---

## 21.8. Solicitud de alta de residencia (`residence_signup_requests`, DR22 E2)

Estados propios de la solicitud; **no** son los de `residences` (§4) ni los del ciclo de verificación DR7. Migración `0066`.

| Estado | Significado |
|---|---|
| `received` | Recibida (formulario público). |
| `in_contact` | El equipo ya contactó a la residencia (a mano, mail o WhatsApp). |
| `visit_scheduled` | Visita coordinada. Habilita «Generar invitación». |
| `account_delivered` | La residencia canjeó su enlace y creó su cuenta (solo lo alcanza el canje; el admin no lo fija a mano). |
| `discarded` | Descartada (invalida cualquier enlace pendiente). |

Transiciones manuales del admin: `received → in_contact → visit_scheduled`; cualquier estado activo `→ discarded`. `account_delivered` y `discarded` son terminales. **`email_confirmed_at`:** el email del formulario no está verificado y el canje crea la cuenta con email confirmado, así que el admin debe marcar «Confirmé el email con la residencia» (requiere admin; se resetea si edita el email) antes de generar la invitación. Invitación: token aleatorio (solo se guarda su SHA-256), 7 días, un solo uso, solo en `visit_scheduled` con `email_confirmed_at` no nulo; generar otra invalida la anterior. El sistema no envía el enlace: lo entrega el admin a mano.

