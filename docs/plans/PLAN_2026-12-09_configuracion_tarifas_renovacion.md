# Plan 2026-12-09 — Configuración, tarifas, solicitudes y renovación

Pedido del dueño del 2026-12-09. Ejecución autónoma por etapas, de menor a mayor riesgo.
Cada etapa cierra con typecheck + lint + tests de lo tocado + un build en worktree limpio, push a `staging` y verificación en estured.vercel.app.
Nunca a `main`. Migraciones: se aplican en dev; para prod se dan los links.

## Decisiones del dueño (2026-12-09)

| # | Decisión |
|---|---|
| P1 | Renovación: se mantiene la oferta con precio (la residencia acepta con la tarifa vigente o la ajusta; el estudiante confirma). |
| P2 | Matrícula en renovación: una por año de estadía. Se cobra cuando la renovación entra en un año nuevo (mes 13, 25…). Columna B de la tabla. Siempre al 100 %: la tabla por mes de ingreso solo aplica al ingreso inicial. |
| P3 | Ajuste por índice (IPC o ICL), periodicidad y mes del próximo ajuste: solo tarifas en pesos. Redondeo a 500. |
| P4 | Tarifa: una por tipo de habitación en la configuración inicial. Cambios de tarifa, variantes, promociones, matrícula por mes de ingreso y mínimos por temporada: en un módulo nuevo «Tarifas». |
| P5 | Variantes de tarifa (ej. cama de arriba): el estudiante elige la variante al enviar su solicitud de reserva; el precio queda en la solicitud. |
| P6 | Todo lo del módulo «Tarifas» se aplica al instante, sin aprobación del admin, y se audita. |
| P7 | Logos de medios de pago: se descargan los oficiales. |
| P8 | Módulo «Tarifas»: el dueño siempre; el staff con `profile.edit`. Sin referencia visual: se diseña sobre el sistema actual. |
| P9 | Renovación: NO hay pago a la residencia por la plataforma. El estudiante ya vive ahí y le paga en persona, por fuera. Por la plataforma solo se paga el fee de EstuRed: oferta aceptada → fee → el admin confirma → se extiende la estadía y se emite el comprobante. Renta y matrícula se muestran solo como estimación informativa. |
| P10 | La ficha llama a la matrícula «matrícula anual»: se paga al ingresar y al renovar por un año más. |
| P11 | Tarifas: con «1 mes de renta», la matrícula usa el precio de la variante elegida. Un mínimo por mes de ingreso solo puede ser igual o menor al general. Si la negociación cambia la fecha de ingreso, matrícula y mínimo se recalculan con el nuevo mes. Aprobadas las propuestas de SPEC §8: base de matrícula en Configuración, promociones por tipo, camas por variante en fase 2, el descuento vigente pasa a los meses hasta su fecha de fin. |

Contradicciones con docs que hay que registrar antes del código (docs/13 §5):
- DR89 fija el índice en IPC → nuevo DR suma ICL.
- docs/09 §8 pide aprobación para la estadía mínima → el mínimo base sigue con aprobación; los mínimos por temporada no (P6). A confirmar en la etapa 5.
- La matrícula por mes de ingreso se superpone con `enrollment_discount_percent`/`until` → el nuevo esquema reemplaza al descuento (migrar los valores vigentes).

## Etapas

| Etapa | Contenido | Agente | Modelo / esfuerzo |
|---|---|---|---|
| 0 | Fix de edad mínima con «acepta menores» (hecho, `e193bbf`). | — | — |
| 1 | Configuración: orden igual a la ficha, colapsables, tarjetas flotantes. | `interfaz` | sonnet / medium |
| 2a | Ficha: medios de pago con logos en «Cómo y cuándo pagás». | `interfaz` | sonnet / medium |
| 2b | Mis solicitudes: botón «Cancelar solicitud», layout a dos columnas, medios de pago. | `constructor` | sonnet / medium |
| 3 | Ajuste de tarifa: IPC o ICL, periodicidad, mes del próximo ajuste, en la configuración. | `constructor` (+ `base-datos` si hace falta columna) | sonnet / medium |
| 4 | Renovación: modal actualizado y circuito de pago completo. | `constructor` + `tester` | opus / high |
| 5 | Módulo «Tarifas»: tarifas, variantes, promociones, matrícula por mes, mínimos por temporada. | `disenador` → `base-datos` → `constructor` + `tester` | opus / high |
| Cierre | Revisión y seguridad del diff completo. | `revisor` + `seguridad` | sonnet / medium |

Las etapas 1 y 2a tocan archivos distintos y pueden ir en paralelo. El resto va en serie.

### Etapa 1 — Configuración del perfil
Archivo principal: `app/residence/[residence_id]/profile/ResidenceProfileForm.tsx`. Un solo agente (todo toca el mismo archivo).
- Orden de secciones: datos básicos y cómo se vive → edad → servicios → áreas comunes → tipos de habitación (colapsada) → condiciones de reserva (pegada a tipos) → cobro de la reserva → reglas y políticas → FAQ → proximidad a universidades (colapsada) → documentos que pedís → galería de fotos (colapsada).
- «Fortaleza del perfil» colapsable; la vista previa y el soporte flotan junto con ella (un solo contenedor sticky).
- Promociones sobre la renta salen de la configuración (pasan al módulo de la etapa 5; hasta entonces, link a donde vivan).
- Tipos de habitación: aclarar que acá va una sola tarifa por tipo y que cambios y variantes van en «Tarifas».
- Conservar los ids `perfil-*` (anclas del checklist). Sin cambios de lógica ni de server actions.

### Etapa 2a — Ficha pública
- Tarjeta «Cómo y cuándo pagás»: medios de pago que ofrece la residencia, con logo y nombre.
- Solo la clave del medio y el logo. Nunca datos de cuenta (DR65 c).
- Logos en `public/payment-methods/*.svg`, optimizados; transferencia/efectivo con ícono propio.

### Etapa 2b — Mis solicitudes (estudiante)
- Botón «Cancelar solicitud» desde `submitted` hasta `residence_payment_pending` (docs/04, ya permitido). Server action con update condicional por estado, motivo opcional, auditoría y aviso a la residencia. `ConfirmDialog`.
- Layout: aprovechar el ancho. «Cómo viene la solicitud» en columna derecha sticky en escritorio, arriba en celular.
- Medios de pago de la residencia y el elegido, cuando corresponda.

### Etapa 3 — Ajuste de tarifa
- Ya existen `adjustment_policy` y `rate_next_adjustment_on`; falta el índice y que se vea claro dónde se carga.
- Columna nueva `rate_adjustment_index` (`ipc` | `icl`), solo con moneda ARS. Código tolerante a la migración ausente.
- En la configuración, debajo de «¿En qué moneda publicás tu tarifa?»: índice, cada cuánto y mes del próximo ajuste.
- Copy público: «Ajusta por IPC/ICL cada N meses · próximo ajuste: mes». Montos ARS redondeados a 500.

### Etapa 4 — Renovación
Primero auditar el circuito actual en staging con usuarios demo y listar solo los huecos reales.
- Modal «Iniciar renovación»: moneda de la tarifa (USD/ARS), medios de pago, total estimado, fee, matrícula si corresponde. Aclaración: «Cálculo sobre la tarifa actual; puede modificarse. Se paga directamente a la residencia.»
- Circuito: pedido del estudiante → oferta de la residencia (P1) → acepta el estudiante → se muestran los medios de pago → informa el pago → la residencia confirma → fee EstuRed → informa el pago → el admin confirma → se extiende la reserva y se emite el comprobante. Reusar los estados de `renewal_offer_status`.
- Matrícula: función pura con tabla de casos (ver abajo) y tests.

### Etapa 5 — Módulo «Tarifas»
Nueva pantalla `/residence/[residence_id]/tarifas`. Diseño primero (`disenador`), después esquema, después código.
- Tarifas por tipo de habitación y variantes (ej. doble: cama de arriba / de abajo). El estudiante elige la variante (P5); se guarda en la solicitud.
- Promociones sobre la renta (mudadas desde la configuración).
- Matrícula por mes de ingreso: tabla de 12 meses con porcentaje (ej. ene–abr 100 %, may–jul 50 %, nov 0 %).
- Estadía mínima por mes de ingreso (ej. sep–oct: 2 meses).
- Ayudas con ejemplos en pantalla para maximizar ocupación.
- Impacto: buscador («desde»), ficha, solicitud, negociación, snapshot, pago inicial, renovación. Columnas nuevas en `application_requests` con `grant select` (0081). Tolerar migración ausente en prod.

## Matrícula en renovación (P2: columna B)
Hoy la matrícula de la reserva inicial no depende de la duración. Dos lecturas posibles de P2:

| Estadía | A: cada vez que el acumulado desde la última matrícula llega a 12 | B: una matrícula por cada año de estadía (meses 1–12, 13–24…) |
|---|---|---|
| 12 inicial + 6 | No | Sí (entra al mes 13) |
| 6 + 6 | Sí | No (sigue en el año 1) |
| 6 + 7 | Sí | Sí |
| 6 + 6 + 6 | Sí en la 1.ª renovación, no en la 2.ª | Sí en la 2.ª (entra al mes 13) |
| 12 + 12 | Sí | Sí |
