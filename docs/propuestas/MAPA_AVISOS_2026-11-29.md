# Mapa de avisos de EstuRed (2026-11-29)

**Conclusión:** faltan avisos en momentos obligatorios de `docs/03` §24.2 y `docs/07` §29.2.
Dos de esos huecos pueden contar contra una residencia que no se enteró.
Además hay un fallo en el plazo de respuesta de 48 h (BUG-1).

## Alcance y método

- Cubre: solicitud, pago, fee, reserva, renovación, lista de espera, residencia, familia, residentes y Soporte.
- No revisa a fondo: preapertura, cuentas y acceso, cambio de habitación, aviso «Quiero cambiar», equipo y FAQ.
- Fuentes: tablas de estados de `docs/04`, jobs de `runExpirationJobs` y llamadas de aviso en `app/` y `lib/`.
- Verificado leyendo código. Sin tests ni pruebas en navegador.
- «Ya anotado» = pendiente conocido en `MEMORY.md` §5 o `GAPS.md`.

## Leyenda

| Marca | Significa |
|---|---|
| ✅ | Existe aviso en la app. El push depende de la categoría. |
| ✉ | Además sale un mail. |
| 🔷 | Cubierto por DR80, sin implementar. |
| ❌ | Hueco. |
| — | No corresponde. |

Columnas: **Est** estudiante · **Fam** familiar · **Pag** pagador del fee · **Res** residencia · **Adm** admin.

## Fallo BUG-1: plazo de 48 h (leído en el código, sin reproducir)

- La solicitud nace con `expires_at = now() + 48 h` (`db/migrations/0007`).
- Promover desde la cola no renueva ese plazo (`lib/applications/roomTypeQueue.ts`).
- Reabrir desde el admin tampoco (`lib/applications/reopenApplication.ts`).
- El job vence toda solicitud `submitted` con plazo pasado (`lib/jobs/expireApplicationRequests.ts`).
- Resultado: una solicitud promovida o reabierta tarde vence en la corrida siguiente.
- Queda como «la residencia no respondió».
- Producción: en preapertura, sin residencias el 27/11.
- Arreglo propuesto: renovar 48 h en ambos casos, como ya hace la reactivación.
- Cambia un plazo: pide OK propio y un test que falle antes del arreglo.

## 1. Solicitud

| # | Momento | Est | Fam | Res | Adm | Nota |
|---|---|---|---|---|---|---|
| S1 | Propuesta del familiar creada (48 h) | ❌ | — | — | — | Obligatorio. |
| S2 | Propuesta aprobada o rechazada | — | ✅ | ✅✉ si crea solicitud visible | — | |
| S3 | Propuesta vencida | — | ✅ | — | — | |
| S4 | Solicitud enviada | ❌ | — | ✅✉ | — | La pantalla la muestra. |
| S5 | Solicitud en cola | — | — | — | — | La residencia aún no la ve. |
| S6 | Promovida desde la cola | ❌ | ❌ | ❌ | — | `docs/04` §5.7 lo exige. Ver BUG-1. Ya anotado. |
| S7 | Falta responder (plazo de la residencia) | — | — | ❌ | — | `docs/04` §5.8 pide recordatorio diario. El aviso de 24 h ya está anotado. |
| S8 | Contacto establecido | ✅ | ✅ | — | — | |
| S9 | Otras solicitudes quedan pausadas | ❌ | ❌ | ❌ | — | |
| S10 | Pausadas reactivadas (48 h nuevas) | ❌ | ❌ | ❌ | — | Mismo riesgo que S6. |
| S11 | Rechazada | ❌ | ❌ | — | — | Obligatorio. |
| S12 | Vencida sin respuesta | ❌ | ✅ | ❌ | — | Obligatorio para el estudiante. |
| S13 | Contacto sin habilitar pago, por vencer | ❌ | ❌ | ❌ | — | Vence como «sin pago del estudiante». |
| S14 | Vencida sin pago | ❌ | ✅ | ❌ | — | Cuenta como señal en DR80 (i). |
| S15 | Propuesta de ajuste enviada | ✅ | ❌ | — | — | |
| S16 | Ajuste respondido | — | ✅ si sigue al pago | ✅ | — | |
| S17 | Ajuste por vencer | ❌ | ❌ | — | — | |
| S18 | Ajuste vencido | ❌ | ❌ | ❌ | — | Obligatorio. |
| S19 | Reabierta por el admin | ✅ | ❌ | ❌ | — | Ver BUG-1. |
| S20 | Retirada por el aviso «Quiero cambiar» | — | — | ✅ | — | |

## 2. Pago a la residencia

| # | Momento | Est | Fam | Res | Adm | Nota |
|---|---|---|---|---|---|---|
| P1 | Pago habilitado | ✅ | ✅ | — | — | |
| P2 | Plazo por vencer (DR74) | ✅✉ | ✅✉ menor | ✅✉ último aviso | — | Sin probar el cron. |
| P3 | «Ya pagué» o «No pude» | — | ✅ | ✅ | — | |
| P4 | Respuesta de la residencia o «No recibí» | ✅ | ✅ | — | ✅ caso | |
| P5 | Sin respuesta 24 h, 72 h y 7 días | — | — | ✅ | ✅ | |
| P6 | Plazo nuevo al cerrar un caso | ✅ | ✅ menor | ✅ | — | |
| P7 | «Pago recibido» | ✅ | ✅ | — | ✅ | |

## 3. Fee, reserva y comprobante

| # | Momento | Est | Fam | Pag | Res | Adm | Nota |
|---|---|---|---|---|---|---|---|
| F-1 | Fee a pagar | ✅ | ✅ | ✅ | — | ✅ | |
| F-2 | Pagador designado o cambiado | — | ✅ | ✅ | — | — | |
| F-3 | Quedan 12 h | — | — | ✅ | — | — | |
| F-4 | «Ya pagué» del fee | — | — | — | — | ✅ | |
| F-5 | «No pude» y respuesta | — | — | ✅ | — | ✅ | |
| F-6 | «No recibí el pago» | ❌ si paga otro | — | ✅ | ❌ | ✅ caso | DR80 (g3) solo cambia el texto al pagador. |
| F-7 | Reserva confirmada | 🔷✉ | 🔷✉ | 🔷✉ | 🔷✉ | — | |
| F-8 | Fee vencido o dado por no pagado | 🔷✉ | 🔷✉ | 🔷✉ | 🔷✉ | — | |
| F-9 | Plazo reabierto tras vencer | ❌ si paga otro | ✅ | ✅ | ❌ | — | Ambos habrán leído «vencida». |
| F-10 | Fee cobrado sin confirmar la reserva | ❌ | ❌ | ❌ | ❌ | ✅ | |
| F-11 | Falla el comprobante | 🔷 | 🔷 | 🔷 | 🔷 | ❌ | |
| F-12 | Comprobante reemitido | ❌ | ❌ | ❌ | ❌ | — | |
| F-13 | Factura C registrada | — | — | ❌ | — | — | Obligatorio en `docs/07`. |
| F-14 | Revocación pedida | ✉ si la pide; ✅ si la pide el familiar | ✉ si la pide | ❌ si la pide el estudiante | ❌ | ✅ | La reserva queda cancelada. Residencia y admin: ya anotado en `GAPS.md`. |
| F-15 | Revocación resuelta | ✅ | — | ✅ con vínculo activo | ❌ | — | La ejecuta el admin. |
| F-16 | Solicitudes pausadas que se cierran por otra reserva confirmada | ❌ | ❌ | — | ❌ | — | Son las otras residencias. |

## 4. Renovación

| # | Momento | Est | Fam | Res | Adm | Nota |
|---|---|---|---|---|---|---|
| R1 | Pedido de renovación | — | — | ✅✉ | — | |
| R2 | Pedido vencido o reabierto | ✅ | ❌ | ❌ | — | |
| R3 | Oferta enviada | ✅ | ❌ | — | — | |
| R4 | Oferta por vencer | ❌ | ❌ | — | — | |
| R5 | Oferta aceptada o rechazada | — | ❌ | ❌ | — | Obligatorio. |
| R6 | Oferta vencida o reabierta | ✅ | ❌ | ❌ | — | |
| R7 | Pago a la residencia recibido, fee a pagar | ❌ | ❌ | — | ✅ | El estudiante no sabe que debe pagar. |
| R8 | Fee de renovación informado | — | — | — | ❌ | El admin no sabe que debe validar. |
| R9 | Renovación confirmada | 🔷✉ | 🔷✉ | 🔷✉ | — | |
| R10 | Fee de renovación vencido | 🔷✉ | 🔷✉ | ✅✉ | — | |

## 5. Lista de espera

| # | Momento | Est | Res | Nota |
|---|---|---|---|---|
| L1 | Se anota | ❌ | ✅ | La pantalla lo muestra. |
| L2 | Hay lugar, 90 días, mes vencido | ✅ | — | |
| L3 | Sacado por el admin | ✅ | ❌ | |
| L4 | Sacado por la residencia | ❌ | — | |
| L5 | Anulada por reserva confirmada | ✅ | ❌ | |

## 6. Residencia y calidad

| # | Momento | Res | Adm | Nota |
|---|---|---|---|---|
| Q1 | Enviada a verificación | — | ✅ | |
| Q2 | Visita programada | ❌ | — | |
| Q3 | Cambios, aprobada, rechazada | ✅✉ | — | |
| Q4 | Verificación por vencer o vencida | ✅ a 30 días y al vencer | ✅ | Faltan 60 días, 7 días y el día. Ya anotado. |
| Q5 | Disponibilidad 30 días sin actualizar | ✅ app, push y mail | residencia | DR81 (l), Ola 5b. Un aviso por transición real a «sin actualizar»; sin migración (la transición es la marca). |
| Q6 | Habitación bloqueada a los 45 días | ✅ app, push y mail | residencia | DR81 (l), Ola 5b. Un aviso por transición real a oculta. |
| Q7 | Cambio de visibilidad | ✅ app, push y mail | residencia | DR81 (l), Ola 5b. App y push repiten el motivo; el mail no. |
| Q8 | Alerta de señales, DR80 (i) | — | ❌ | |
| Q9 | Pausa o reactivación por admin | ✅ | — | Estudiantes con solicitud abierta: ❌. |
| Q10 | Cambio de condiciones, DR80 (n) | ✅ app, push y mail | — | Al dueño, una vez por versión aunque tenga varias residencias (`lib/jobs/notifyResidenceTermsChange.ts`). §14 promete mail con anticipación: la versión 2026-12-03 rige para las ya registradas desde el 18-12-2026. |
| Q11 | Cambio de perfil resuelto | ✅ | ✅ al pedirlo | |
| Q12 | Acceso a Gestión Operativa dado, quitado o vencido | ❌ | — | |

**G1 (ya en `GAPS.md`, alto):** el catálogo no lee `hidden_from_search_at`.
La habitación vencida sigue en `/search`, aunque el panel dice que no.
Conviene arreglarlo con la tarea de búsqueda de DR80 (l).

## 7. Familia, residentes y Soporte

| # | Momento | Quién debe saber | Hoy |
|---|---|---|---|
| X1 | Familiar pide vincularse | Estudiante | ❌ |
| X2 | Vínculo aprobado o rechazado | Familiar | ❌ |
| X3 | Estudiante desvincula | Familiar | ❌ |
| X4 | Residencia cierra una estadía | Estudiante y familiar | ❌ |
| X5 | Encuesta de ingreso respondida | Admin | ❌ |
| X6 | Soporte pide información o a la otra parte | Quien debe responder | ❌ |
| X7 | Caso cerrado | Quien lo abrió | ✅ |
| X8 | Caso sobre una residencia | La residencia | ❌, falta decidir |

## Sin acción directa

No encontré una acción directa para estos casos:

- El estudiante cancela una solicitud enviada. Sí puede cerrarla al rechazar un ajuste.
- La residencia cancela una reserva.
- La residencia marca «No-show».

«Completada» existe: la registra la salida anticipada. «Cancelada por el estudiante» existe vía revocación.
Los avisos que falten se definen al construir cada acción.

## Canal: hueco de fondo

- `createNotification` guarda en la app y manda push. No manda mail.
- La mayoría de los avisos a estudiante y familiar no tienen mail.
- `docs/03` §24.1 y `docs/12` §18 piden mail como respaldo.
- Regla propuesta: mail si hay un plazo para actuar o un resultado final.

## Grupos propuestos

| Grupo | Momentos | Contenido | Por qué |
|---|---|---|---|
| **A. Justicia y dinero** | 16 + BUG-1 | BUG-1, S6, S7, S10, S12 (residencia), S13, S14 (residencia), S19 (residencia), Q5, Q6, Q7, Q8, F-6, F-9, F-10, F-11, F-14 | Evita contar en contra sin avisar, o perder una reserva a ciegas. |
| **B. Resultados que nadie recibe** | 13 | S1, S9, S11, S12 (estudiante), S14 (estudiante), S17, S18, S19 (familiar), F-16, R4, R5, R7, R8 | Gran parte es obligatoria en los docs. |
| **C. Resto** | 24 | S4, S15, F-12, F-13, F-15, R2, R3, R6, L1, L3, L4, L5, Q2, Q4, Q9, Q10, Q12, X1–X6, X8 | Completa el mapa antes de abrir. |

Q10 sale con la tarea de términos de DR80 (n), esté en el grupo que esté.
F-14 y X8 requieren definir el texto que ve la residencia.
