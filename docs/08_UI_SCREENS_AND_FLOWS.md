# 08_UI_SCREENS_AND_FLOWS.md
# EstuRed — Pantallas y Flujos UI del MVP

**Versión:** 0.2
**Estado:** Documento actualizado para construcción
**Última actualización:** 2026-10-23 (DR3/DR3b: §6.16, §7.12 "Quiero cambiar")
**Depende de:** `00_DECISION_LOG.md`, `01_PRODUCT_BRIEF.md`, `02_MVP_SCOPE.md`, `03_BUSINESS_RULES.md`, `04_STATE_MACHINES.md`, `05_ROLES_AND_PERMISSIONS.md`, `06_DATA_MODEL.md`, `07_API_SPEC.md`

---

## 1. Propósito del documento

Este documento define la arquitectura de pantallas, rutas, flujos principales, estados visuales, acciones disponibles y responsabilidades de interfaz para el MVP de EstuRed.

Debe usarse para construir:

- navegación general;
- rutas públicas;
- dashboard de estudiantes y familiares;
- dashboard de residencias (incluyendo multi-residencia);
- dashboard admin de EstuRed;
- pantallas de propuesta del familiar, solicitud, negociación, reserva, pago y comprobante;
- flujos de disponibilidad, lista de espera y renovación;
- pantallas de configuración, comunidad visible, FAQ y privacidad;
- estados vacíos, loading, errores y confirmaciones críticas;
- QA funcional de UI.

Este documento no es un wireframe visual ni un design system. Define qué debe existir, qué debe mostrar cada pantalla, qué acciones permite y cómo se conecta con las reglas de negocio.

---

## 2. Principios obligatorios de UI

### 2.1. El loop principal manda sobre todo

El loop central definitivo del MVP es:

**Estudiante (o familiar con aprobación del estudiante) busca residencia → envía solicitud → residencia establece contacto → [negociación opcional: la residencia propone ajustes, una vez] → estudiante acepta condiciones finales → estudiante paga a la residencia → residencia marca "Pago recibido" → EstuRed cobra el fee → reserva confirmada → comprobante emitido.**

Toda pantalla debe ayudar directa o indirectamente a este loop. Si una pantalla no fortalece búsqueda, solicitud, negociación, confirmación, cobro, comprobante, renovación, disponibilidad o gestión operativa, debe quedar fuera del MVP.

### 2.2. Tres áreas autenticadas principales

- `/students` para estudiante y familiar vinculado.
- `/residence` para owner y staff de residencias (incluye multi-residencia, hasta 10).
- `/admin` para Admin y Superadmin EstuRed.

El familiar vinculado usa el área `/students`, con permisos limitados según el vínculo aprobado por el estudiante.

### 2.3. Separar propuesta, solicitud, negociación, pago, reserva y comprobante

La UI nunca debe tratar estos conceptos como una misma cosa.

- Una propuesta del familiar no es una solicitud (necesita aprobación del estudiante).
- Una solicitud no es una reserva.
- Una propuesta de ajuste de la residencia no cambia condiciones hasta que el estudiante la acepta.
- Un pago a residencia no confirma una reserva dentro de EstuRed por sí solo.
- Una reserva no queda confirmada en EstuRed sin fee EstuRed pagado.
- Un comprobante no se emite sin reserva confirmada.

### 2.4. Mostrar advertencias antes de acciones críticas

Antes de acciones sensibles, la UI debe mostrar resumen y aceptación explícita.

Acciones críticas:

- crear propuesta de solicitud (familiar);
- aprobar propuesta de solicitud (estudiante);
- enviar solicitud;
- establecer contacto por parte de la residencia;
- enviar propuesta de ajuste de condiciones (residencia) — con advertencia de límite de 1 vez;
- responder a propuesta de ajuste (estudiante);
- marcar "Pago recibido";
- pagar fee EstuRed;
- confirmar renovación;
- emitir o reemitir comprobante;
- cancelar solicitud, reserva o renovación;
- pausar residencia;
- suspender usuario o residencia;
- abrir caso de soporte;
- cambiar visibilidad de comunidad;
- editar tarifas.

### 2.5. No exponer datos sensibles

Nunca se muestran públicamente: apellido completo, email, teléfono, fecha de nacimiento, universidad, documentos, datos de pago, documentos de identidad, comprobantes privados.

Usuarios invitados ven información limitada. Usuarios registrados pueden ver perfiles individuales y comunidad visible según permisos configurados por cada estudiante.

### 2.6. La disponibilidad debe comunicarse con precisión

Modo Perfil Verificado:

**"Disponibilidad informada por la residencia. Requiere confirmación al enviar tu solicitud de reserva."**

Modo Gestión Operativa, con disponibilidad actualizada por plaza/cama:

**"Disponibilidad asegurada."**

Nunca usar lenguaje que prometa una reserva antes de que el proceso esté confirmado.

> **Decisión D3 (2026-10-20, `docs/00` §31).** La disponibilidad que ve el estudiante (catálogo, ficha y formulario de solicitud) la manda el **tipo de habitación** (`profile_availability`), en ambos modos. El mapa de camas/plazas solo informa ocupación a la residencia y no ofrece "Elegir" una cama si su tipo de habitación no está disponible. El copy oficial de arriba no cambia.

### 2.7. La UI debe guardar contexto

Cada pantalla vinculada a solicitudes, negociación, reservas, pagos y comprobantes debe mostrar el snapshot relevante: precio USD, precio ARS referencial, tipo de cambio, fecha/hora del snapshot, duración inicial, matrícula, depósito, política de ajustes, monto base del fee, fee EstuRed, condiciones aceptadas (originales o finales si hubo negociación).

### 2.8. Modal de tipo de cambio referencial — OBLIGATORIO

Siempre que se muestren precios en ARS convertidos desde USD, debe aparecer un aviso o modal con este texto exacto:

> "El valor en pesos es referencial, con el dólar blue (valor venta) de hoy. Para el pago de la reserva y el fee EstuRed, queda fija la cotización del día en que se envía la solicitud de reserva. Los pagos posteriores se acuerdan con la residencia."

(Textos con la solicitud enviada y en renovaciones: `docs/00` §13.3.)

Debe aparecer en: ficha de residencia, resumen de solicitud, pantalla de negociación, pantalla de fee, y cualquier otra pantalla con conversión USD → ARS.

### 2.8bis. Enlace de revocación en el footer — OBLIGATORIO

El footer de toda la plataforma debe incluir un enlace visible ("Botón de arrepentimiento") que lleve a `/students/revocation` (requiere login). Es un requisito legal de contratación a distancia, no un elemento opcional de diseño.

### 2.9. WhatsApp es un botón, no un chat integrado

El contacto entre residencia y estudiante/familiar se realiza mediante un botón que abre WhatsApp con un mensaje pre-formateado. EstuRed **no** aloja conversaciones ni tiene integración con la API de WhatsApp Business.

La UI debe dejar claro que la conversación ocurre fuera de la plataforma, y que solo la propuesta formal de ajuste enviada dentro de EstuRed tiene efecto sobre las condiciones de la solicitud.

---

## 3. Arquitectura de rutas

### 3.1. Rutas públicas

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/` | Landing principal | Público |
| `/for-students` | Landing estudiantes/familias | Público |
| `/for-residences` | Landing residencias | Público |
| `/search` | Búsqueda pública | Público con datos limitados |
| `/residencias/[slug]` | Detalle público de residencia (`/r/[slug]` redirige acá; `/residencias` redirige a `/search`) | Público/registrado con visibilidad diferenciada |
| `/residencias/[slug]/comunidad` | Comunidad visible de la residencia | Público (invitados: solo nombre) / registrado según permisos del estudiante |
| `/verify` | Entrada manual del n.º de comprobante (redirige a `/verify/[código]`) | Público |
| `/verify/[verification_code]` | Verificación pública de comprobante | Público |
| `/privacy` | Política de privacidad | Público |
| `/terms` | Términos y condiciones (**borrador** desde `docs/21`, D10; enlazado en registro y footer; revisión legal antes de operar) | Público |
| `/login` | Login (enlace «¿Olvidaste tu contraseña?») | Público |
| `/forgot-password` | Pedir el enlace de recuperación de contraseña (respuesta siempre neutra) | Público |
| `/reset-password` | Fijar la contraseña nueva desde el enlace del email; al terminar redirige a `/login?reset=ok` (Ciclo 50, D10) | Público (requiere enlace válido) |
| `/register` | Selector de rol | Público |
| `/register/student` | Registro estudiante | Público |
| `/register/family` | Registro familiar | Público |
| `/register/residence` | Solicitud de alta de residencia (DR22 E1–E5): deja los datos principales, **no crea cuenta** | Público |
| `/register/residence/invitacion/[token]` | Canje de la invitación de un solo uso (7 días): la residencia crea su contraseña y queda vinculada a su ficha (DR22 E3) | Público (requiere enlace válido) |
| `/register/staff/[token]` | Aceptar la invitación al equipo de una residencia (DR10): enlace de un solo uso que llega por email al staff; el token nunca se muestra ni se guarda en claro | Público (requiere enlace válido) |
| `/waitlist` | Lista de espera pre-lanzamiento (fuera del routing oficial; no es la lista de espera de residencias) | Público |

> **Recuperar contraseña (D10):** implementado en el Ciclo 50 (`/forgot-password` → email de Supabase → `/reset-password`). Las cuentas bloqueadas no pueden aplicar el cambio.

### 3.2. Rutas estudiante/familiar

Ruta base: `/students`

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/students/dashboard` | Inicio estudiante/familiar | Estudiante/Familiar |
| `/students/favorites` | Favoritos | Estudiante/Familiar |
| `/students/family-proposals` | Propuestas del familiar pendientes | Estudiante |
| `/students/applications` | Solicitudes | Estudiante/Familiar |
| `/students/applications/[id]` | Detalle de solicitud | Estudiante/Familiar |
| `/students/applications/[id]/negotiation` | Propuesta de ajuste recibida | Estudiante |
| `/students/applications/[id]/fee` | Pago fee EstuRed | Estudiante/Familiar pagador |
| `/students/revocation` | Ejercer derecho de revocación del fee (accesible desde el enlace del footer) | Estudiante/Familiar pagador |
| `/students/receipts/[id]` | Comprobante | Estudiante/Familiar autorizado |
| `/students/waitlist` | Lista de espera | Estudiante/Familiar |
| `/students/renewals` | Renovaciones | Estudiante/Familiar |
| `/students/renewals/[id]` | Detalle de renovación | Estudiante/Familiar |
| `/students/profile` | Perfil estudiante; para el familiar (DR4), su propio perfil: nombre, teléfono, relación con el estudiante, datos de facturación del pagador y consentimientos | Estudiante / Familiar |
| `/students/residency` | Mi residencia (estadía actual, contrato hasta, renovación y botón "Quiero cambiar", ver §6.16) | Estudiante (el familiar vinculado lo ve en solo lectura) |
| `/students/followup/[id]` | Encuesta de seguimiento post-ingreso (DR14, §6.17) | Estudiante / Familiar vinculado si es menor |
| `/students/documents` | Documentos | Estudiante/Familiar con permisos |
| `/students/family-link` | Familiar vinculado | Estudiante/Familiar |
| `/students/settings` | Configuración | Estudiante/Familiar |
| `/students/support` | Soporte / resolución de conflictos | Estudiante/Familiar |

> **Routing real vs. diferido (D9, 2026-10-20).** Existen hoy: todas las rutas de la tabla **excepto** `/students/documents`, `/students/family-link` y `/students/settings`, que quedan **diferidas** (el vínculo familiar se gestiona desde `/students/dashboard`; los documentos y la configuración global no tienen pantalla propia en el MVP).

### 3.3. Rutas residencia

Ruta base: `/residence`

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/residence/dashboard` | Inicio multi-residencia (scroll vertical + filtro) | Owner/Staff |
| `/residence/[residence_id]/profile` | Perfil de residencia activa (lo edita el dueño o el staff con `profile.edit`; el resto, solo lectura, DR11) | Owner (edita) / Staff (según permiso) |
| `/residence/[residence_id]/profile/preview` | Vista previa pública | Owner/Staff |
| `/residence/[residence_id]/verification` | Verificación | Owner |
| `/residence/[residence_id]/rooms` | Habitaciones y plazas (Gestión Operativa) | Owner/Staff |
| `/residence/[residence_id]/availability` | Disponibilidad | Owner/Staff |
| `/residence/[residence_id]/applications` | Solicitudes | Owner/Staff |
| `/residence/[residence_id]/applications/[id]` | Detalle de solicitud | Owner/Staff |
| ~~`/residence/[residence_id]/applications/[id]/negotiation`~~ | Eliminada por DR87 (2026-12-06) | — |
| `/residence/[residence_id]/reservations` | Reservas | Owner/Staff |
| `/residence/[residence_id]/waitlist` | Lista de espera | Owner/Staff |
| `/residence/[residence_id]/residents` | Residentes (Gestión Operativa) | Owner/Staff |
| `/residence/[residence_id]/renewals` | Renovaciones | Owner/Staff |
| `/residence/[residence_id]/renewals/[id]` | Detalle de renovación | Owner/Staff |
| `/residence/[residence_id]/receipts` | Comprobantes | Owner/Staff |
| `/residence/[residence_id]/faq` | FAQ simple: preguntas libres de estudiantes que la residencia responde (D9) | Owner/Staff |
| `/residence/[residence_id]/team` | Equipo: miembros, permisos del staff, invitaciones y quitar acceso (§7.20, DR10/DR11) | Owner |
| `/residence/[residence_id]/collection` | Cobro de la reserva: opciones, medios aceptados y datos de cobro; estado por medio («Sin datos», «Pendiente de aprobación», «Aprobado», «Rechazado» con motivo) (§7.2, DR63) | Owner (el staff ve un aviso) |
| `/residence/[residence_id]/metrics` | Métricas básicas | Owner |
| `/residence/[residence_id]/support` | Soporte / resolución de conflictos | Owner/Staff |
| `/residence/[residence_id]/plan` | Plan freemium / Gestión Operativa | Owner |
| `/residence/settings` | Configuración global, staff y residencias | Owner |
| `/residence/settings/new` | Alta de nueva residencia (hasta 10) | Owner |

> **MVP: todo gratis (D8, 2026-10-20, `docs/00` §6.2 y §31).** Gestión Operativa no se vende en el MVP: todas las funciones de residencia (habitaciones, plazas, residentes, plan) son gratuitas. Por lo tanto: (a) las rutas marcadas "(Gestión Operativa)" no se bloquean ni se ofrecen como plan pago; (b) no se muestran pantallas de upsell ("Sin acceso", "Solicitar acceso") en `/rooms`, `/residents` ni `/plan` (§7.5, §7.18); (c) la landing `/for-residences` no vende un plan pago (§4.3). El modelo `operating_mode` y los feature flags se conservan para monetizar más adelante.
>
> **Routing real vs. diferido (D9).** Existen hoy: `/residence/dashboard`, `/residence/settings/new` y, bajo `/residence/[residence_id]/`: `profile`, `availability`, `applications` (+ `[id]` y `[id]/negotiation`), `waitlist`, `residents`, `rooms`, `renewals` (+ `[id]`), `plan`, `support` y `team` (DR10). Quedan **diferidas**: `profile/preview`, `verification`, `reservations`, `receipts`, `metrics` y `/residence/settings` (solo existe `/new`). `faq` entra al MVP en su versión simple (D9) y está implementado (Ciclo 50, H12; requiere la migración 0039).

### 3.4. Rutas admin

Ruta base: `/admin`

| Ruta | Pantalla | Acceso |
|---|---|---|
| `/admin/dashboard` | Admin dashboard | Admin/Superadmin |
| `/admin/residences` | Residencias | Admin/Superadmin |
| `/admin/residences/[id]` | Detalle admin de residencia | Admin/Superadmin |
| `/admin/residences/[id]/plan` | Gestión de feature flags freemium (diferida, D8) | Admin/Superadmin |
| `/admin/solicitudes-alta` | Cola de solicitudes de alta de residencias (DR22): estados, notas, visita, generar invitación | Admin/Superadmin |
| `/admin/verifications` | Verificaciones | Admin/Superadmin |
| `/admin/profile-edits` | Ediciones de perfil | Admin/Superadmin |
| `/admin/collection-approvals` | Cobros de reserva: cola por residencia; aprobar o rechazar (con motivo) los datos de cobro pendientes, con lo propuesto y lo vigente lado a lado (§8.4b, DR63 (j) 5) | Admin/Superadmin |
| `/admin/pricing` | Tarifas y alertas | Admin/Superadmin |
| `/admin/applications` | Solicitudes | Admin/Superadmin |
| `/admin/family-proposals` | Propuestas del familiar | Admin/Superadmin |
| `/admin/negotiations` | Negociaciones activas | Admin/Superadmin |
| `/admin/reservations` | Reservas | Admin/Superadmin |
| `/admin/followups` | Seguimiento post-ingreso (DR14, §8.18) | Admin/Superadmin |
| `/admin/payments` | Pagos fee EstuRed | Admin/Superadmin |
| `/admin/invoices` | Facturas emitidas (TusFacturas.app) (diferida, D9) | Admin/Superadmin |
| `/admin/receipts` | Comprobantes | Admin/Superadmin |
| `/admin/users` | Usuarios | Admin/Superadmin |
| `/admin/community` | Comunidad visible | Admin/Superadmin |
| `/admin/support-cases` | Soporte y resolución de conflictos | Admin/Superadmin |
| `/admin/visibility` | Penalizaciones y visibilidad | Admin/Superadmin |
| `/admin/audit-log` | Auditoría (implementada como `/admin/logs`) | Admin/Superadmin |
| `/admin/activity` | Actividad: pestañas de negociaciones, reservas, renovaciones, revocaciones, comprobantes, listas de espera y logs | Admin/Superadmin |
| `/admin/exchange-rate` | Tipo de cambio | Admin/Superadmin |
| `/admin/settings` | Configuración global (diferida, D9) | Superadmin |

> **Routing real vs. diferido (D9).** `/admin/activity` consolida en pestañas lo que este documento lista como pantallas separadas: `/admin/negotiations`, `/admin/reservations`, `/admin/receipts`, `/admin/revocations`, `/admin/renewals`, `/admin/waitlists` y `/admin/logs` (las rutas viejas redirigen a `/admin/activity?tab=…`). Existe además `/admin/documents`. Quedan **diferidas**: `/admin/invoices`, `/admin/settings` y `/admin/residences/[id]/plan` (D8: el plan no se otorga mientras todo sea gratis). La config de cobro del fee (CBU/alias/titular, D2) la edita el admin; su ruta se define al implementarla.

---

## 4. Área pública

### 4.1. Landing principal

**Ruta:** `/`

**Objetivo:** Explicar EstuRed en menos de 30 segundos y llevar al usuario a buscar residencia o sumar una residencia.

**Contenido mínimo:**
- Hero con propuesta de valor.
- Buscador inicial.
- Explicación: residencias verificadas en CABA.
- Cómo funciona el proceso (incluye mención breve de que la residencia puede proponer ajustes antes de confirmar).
- Beneficios para estudiantes, familias y residencias.
- Explicación breve de "Residencia Verificada".
- CTA principal: **Buscar residencia en CABA**.
- CTA secundario: **Sumar mi residencia**.
- FAQ generales.

**Estados:** cargando residencias destacadas; sin residencias destacadas; error al cargar contenido dinámico.

**Regla:** la landing no debe prometer disponibilidad confirmada.

**DR68 (2026-11-26):** orden, textos y frases vetadas en `docs/propuestas/TEXTOS_PUBLICOS_2026-11-26.md`. Reemplaza lo que se contradiga arriba: la home no menciona la propuesta de ajuste y no usa «Cada solicitud la confirma la residencia».

---

### 4.2. Landing estudiantes/familias

**Ruta:** `/for-students`

**Contenido mínimo:** mudarse a CABA con más confianza; residencias verificadas; solicitudes registradas; posibilidad de que un familiar proponga y acompañe; Comprobante de Reserva Confirmada; comunidad visible; disponibilidad sujeta a confirmación; pasos del proceso; FAQ.

**Bloque destacado "Quiero cambiar" (DR3, 2026-10-23; ver §6.16):** sección propia, visible sin scroll excesivo, que explica que si ya vivís en una residencia y querés mudarte, avisás con un botón, tu residencia actual lo sabe con tiempo y podés consultar y anotarte en lista de espera de otras residencias sin esperar a terminar tu contrato. Beneficios a mostrar: cambiar con transparencia (la residencia te informa de antemano costos y condiciones de salida, p. ej. el depósito), sin que tengas que ocultar que buscás; avisos cuando se libere lugar; podés cancelarlo cuando quieras. Copy: lenguaje de solicitud, sin prometer disponibilidad ("solicitud sujeta a confirmación"); "Soporte", no "mediación".

**Bloque "Para las familias" (DR4, 2026-10-23):** las familias son público clave. Se destaca que el familiar puede **seguir** cada paso (estado de solicitudes y reserva), **proponer** residencias (el estudiante decide), **pagar** el fee con sus propios datos de facturación guardados y recibir avisos de hitos y pagos; sin acceso a los mensajes privados ni a los documentos del estudiante. Copy: "solicitud sujeta a confirmación"; "Soporte", no "mediación".

**CTA principal:** Buscar residencia en CABA. **CTA secundario:** Crear cuenta de estudiante. **CTA terciario (DR4):** Crear cuenta de familiar (`/register/family`).

**DR68 (2026-11-26):** «Qué pagás y cuándo» reemplaza los pasos del proceso. La landing avisa «Enviar tu solicitud de reserva no te asegura el lugar» en lugar de «sujeta a confirmación».

---

### 4.3. Landing residencias

**Ruta:** `/for-residences`

**Contenido mínimo:** menos consultas repetidas; gestión de solicitudes; posibilidad de proponer ajustes de condiciones antes de confirmar; lista de espera; renovaciones; comunidad visible; Residencia Verificada; Modo Perfil Verificado (gratuito); Modo Gestión Operativa (plan pago, gratis por 1 año para residencias pioneras) *[MVP: todo gratis, D8 — la landing no vende un plan pago; ver nota de §3.3]*; reglas de calidad.

**CTA principal:** Quiero sumar mi residencia. **CTA secundario:** Ver cómo funciona para residencias.

**DR68 (2026-11-26):** título «Menos mensajes repetidos, mejor gestión», sin párrafo. La ficha pública va antes de «Previsibilidad». Reemplaza el «Copy recomendado» de abajo.

**Copy recomendado:** "EstuRed no reemplaza tu operación. La ordena, la hace más clara y te ayuda a convertir mejores solicitudes."

**Bloque destacado "Quiero cambiar" (DR3, 2026-10-23; ver §6.16 y §7.12):** sección propia que presenta el beneficio para la residencia: **previsibilidad**. Hoy muchos estudiantes se cambian sin avisar y eso perjudica ocupación, planificación y renovaciones; con "Quiero cambiar" el residente avisa con anticipación, la residencia puede **anticipar la salida**, planificar la plaza y **comunicar de antemano los costos** (p. ej. pérdida del depósito si no se cumplió la estadía mínima) y cualquier detalle de la salida. Aclarar que la respuesta es informativa, que no obliga ni reemplaza el contrato, y que las otras residencias no ven que el estudiante está alojado en otra salvo que él lo decida.

---

### 4.4. Búsqueda pública

**Ruta:** `/search`

**Contenido:** lista de residencias, filtros, ordenamiento, cards, estado de disponibilidad, precio USD y ARS referencial, sello "Residencia Verificada", tags de tipo de habitación, acceso a lista de espera.

**Filtros MVP:** zona/barrio, tipo de habitación/plaza, precio, disponibilidad, modo de residencia, completa/con lista de espera, servicios básicos y **edad (DR14)**.

**Filtro de edad (DR14, 2026-10-25):** con sesión de estudiante y fecha de nacimiento cargada, el catálogo muestra solo residencias cuya edad mínima/máxima incluye la edad del estudiante **a la fecha de ingreso** indicada (o a hoy si no hay fecha). Una residencia que no acepta menores no aparece para un menor. **Sin fecha de nacimiento (invitado o perfil incompleto) no se excluye ninguna** y se invita a completar el perfil; el estudiante no ve la edad como dato de la residencia salvo en la ficha. Estado vacío específico: «No hay residencias para tu edad con estos filtros» con acción de relajar filtros.

**Card de residencia:** foto principal, nombre, zona, precio desde en USD y ARS referencial (con nota "al dólar blue de hoy"), tipo de habitación disponible, estado de disponibilidad, sello de verificación, CTA "Ver residencia".

**Moneda y ajuste (DR89, 2026-12-06):** toggle «Ver en USD / Ver en pesos» cambia el número grande de las cards (la otra moneda va con «≈»). Orden y filtro de precio usan el valor en USD. Las residencias con tarifa en pesos muestran la píldora `RateInfoPill`: «Ajusta por IPC» (o «Ajuste vencido» en ámbar si `rate_next_adjustment_on` pasó), con popover en hover (escritorio) o toque (celular).

**Estados visuales:** cargando; sin resultados; error; residencia completa; sin disponibilidad actualizada; disponibilidad informada; disponibilidad asegurada.

---

### 4.5. Detalle público de residencia

> **Moneda y ajuste en la ficha (DR89, 2026-12-06).** Mismo toggle «Ver en USD / Ver en pesos» y misma píldora `RateInfoPill`. En tarifas, bloque visible «Cómo ajusta esta residencia» (IPC, periodicidad y próximo ajuste; si venció, lo aclara). Cada «≈» lleva un ⓘ con la nota de cotización. Pendiente: `FichaSummary`, `ResidencePlate`, `CostBreakdown`, `ResidenceCard` y los pins del mapa muestran el USD derivado con «≈ ARS» que puede diferir levemente del ARS nativo.

**Ruta:** `/residencias/[slug]` (`/r/[slug]` redirige acá)

**Objetivo:** convertir interés en solicitud de reserva o lista de espera.

**Contenido mínimo:**
- Galería de fotos, nombre, zona.
- Sello "Residencia Verificada" y su alcance.
- Precio en USD y ARS referencial + **modal de tipo de cambio obligatorio** (ver 2.8).
- Política de ajustes, matrícula, depósito, condiciones de reserva.
- Servicios incluidos, áreas comunes, reglas principales.
- Composición estructural de habitaciones.
- Disponibilidad **por tipo de habitación**.
- **"Qué pagás y a quién"** (pago inicial y renta a la residencia; fee a EstuRed): visible para todos, invitados incluidos.
- Comunidad visible individual y agregada según permisos (en la ficha, solo el resumen por tipo; el detalle vive en `/residencias/[slug]/comunidad`).
- Ubicación: dirección y mapa con el **pin exacto** de la residencia + universidades cercanas con distancia (ver "Bloque de ubicación").
- **FAQ de la residencia** (preguntas del catálogo único elegidas por la residencia, con su respuesta editada o la sugerida, + campo de pregunta libre; DR14).
- **Reglamento completo de la residencia** (propio, o el modelo si no tiene; enlace «Leer el reglamento completo» visible antes de solicitar; DR14).
- **Edad de residentes:** mínima y máxima de la residencia, y si admite menores (DR14).
- **«Cómo te van a cobrar la reserva» (DR63 (c)):** sección del paso 2 del formulario, antes del reglamento.
  - Con «Cobro con medios habilitados» muestra el nombre de los medios aceptados con datos de cobro aprobados por el admin. Suma «Otro» (DR66 (b), reemplaza a «Lo coordino con la residencia»).
  - Al elegir «Otro» muestra exactamente «La residencia se pondrá en contacto con vos para definir una forma de pago alternativa.» (con un menor: «…en contacto con tu familiar vinculado…»). Sin WhatsApp. Se guarda con la clave `alternative`. La residencia lo ve como «Otro: coordinar forma de pago alternativa» en el panel de cobro de la solicitud. Sin elegir nada no hay preferencia.
  - La elección es opcional y no vinculante: «Tu elección no obliga a la residencia». Se guarda en `application_requests.preferred_payment_method`.
  - Con contacto directo, sin configurar o sin medios aprobados muestra «La residencia te va a escribir para coordinar el pago de la reserva». Con un menor, el contacto es con su familiar vinculado.
  - Nunca muestra datos de cobro ni datos de contacto de la residencia.
  - Aviso fijo: «EstuRed no custodia fondos ni se responsabiliza por el pago ni por el medio elegido».
- CTA "Enviar solicitud de reserva". **Antes de enviar (DR14):** el paso final muestra el reglamento completo (propio o modelo) y un **checkbox obligatorio** «Leí el reglamento de la residencia y acepto sus términos»; sin aceptarlo no se envía. Se guarda la versión aceptada con fecha. Copy: la aceptación no garantiza plaza («solicitud sujeta a confirmación»). Si el estudiante es menor, lo acepta el familiar vinculado. Si la edad del estudiante a la fecha de ingreso queda fuera del rango de la residencia, el CTA se reemplaza por un aviso claro (sin promesas) y, para menores en residencias habilitadas, aparece el **apartado para menores** (datos del guardián).
- **Vista del familiar vinculado (DR4):** ve la misma ficha con el desglose de costos ("Qué pagás y a quién") y, en lugar de "Enviar solicitud de reserva", el CTA **"Proponer a [nombre del estudiante]"** (flujo de propuestas del familiar, §6.3). No envía solicitudes en nombre del estudiante.
- CTA "Sumarme a lista de espera" si está completa o sin disponibilidad. **El formulario (DR40) pide un mes de ingreso o «Cuando haya lugar» (obligatorio elegir uno).**
- CTA "Crear cuenta para ver más" para invitados.

**Estudiante con reserva vigente o estadía en curso (DR1, 2026-10-23, `docs/00` §31; regla en `docs/04` §5.6bis):** reemplaza la regla simple "un estudiante alojado no puede solicitar". La ficha **no oculta** los CTA: el estudiante puede elegir fechas, pero si el período deseado **se superpone** con el de su reserva/estadía (de `start_date` al fin de contrato: `expected_end_date` o `start_date` + duración) "Enviar solicitud de reserva" y "Sumarme a lista de espera" quedan bloqueados con un mensaje accionable (p. ej. "Ya tenés una reserva hasta el {fecha}. Podés solicitar para fechas posteriores."). Para fechas **posteriores** al fin de ese período, ambos CTA funcionan normalmente (siempre dentro del máximo de 2 solicitudes activas). La validación definitiva es server-side.

**Excepción "Quiero cambiar" (DR3, 2026-10-23; `docs/04` §12bis):** si el estudiante tiene un aviso `open`, el bloqueo anterior **no aplica**: puede enviar la solicitud o sumarse a la lista de espera aunque las fechas se superpongan con su período vigente. La UI lo indica en el formulario ("Estás buscando cambiar de residencia; tu residencia actual fue avisada"), sin mostrar a la residencia consultada datos de la residencia actual. Si no tiene el aviso abierto y las fechas se superponen, el mensaje bloqueante ofrece además el atajo "Quiero cambiar de residencia" que lleva a *Mi residencia* (§6.16).

**Bloque de FAQ:** el estudiante puede escribir una pregunta libre; el sistema responde solo con información cargada por la residencia (FAQ + archivos). Si no hay respuesta, se muestra: "No tenemos esa información todavía. Podés escribirle a la residencia una vez que envíes tu solicitud." La pregunta sin respuesta queda registrada para la residencia.

**Bloque de disponibilidad:**
- Perfil Verificado: "Disponibilidad informada por la residencia. Requiere confirmación al enviar tu solicitud de reserva."
- Gestión Operativa: "Disponibilidad asegurada."
- Completa (**un tipo de habitación**): etiqueta "{Tipo}: completa" (p. ej. "Doble: completa") con el tip "No hay lugar informado en este tipo. Podés sumarte a la lista de espera." No afirma que toda la residencia esté completa.
- Completa (**todos** los tipos): "Residencia completa. Podés sumarte a la lista de espera."
- Sin actualización: "Sin disponibilidad actualizada. Podés consultar o sumarte a lista de espera si está habilitada."
- **DR69:** entre los días 30 y 45 admite solicitudes con advertencia; desde el día 45 no admite solicitudes (textos en `docs/03` §9.6).

> **Decisión D3 (2026-10-20).** El estado de disponibilidad de este bloque y el selector de tipo del formulario de solicitud salen del tipo de habitación; el mapa de camas solo informa ocupación (ver §2.6).
>
> **Decisión D9 (2026-10-20).** En el MVP el bloque FAQ es simple: preguntas y respuestas cargadas por la residencia más un campo de pregunta libre; la pregunta le llega a la residencia, que la responde (§7.16). No hay respuesta automática desde archivos subidos. Los límites de `docs/00` §20.3 siguen vigentes.

> **Decisión de la ficha, DF1 (2026-10-23, `docs/00` §31).** Layout "columna de decisión": la columna lateral es **sticky durante toda la página** y contiene una tarjeta de precio y condiciones con el selector de tipo de habitación (una fila por tipo con su `StatusTag`) y el CTA según el rol; el formulario de solicitud (`ApplyForm`/`ProposeForm`/lista de espera) se abre en una **hoja lateral** (en mobile, hoja inferior casi a pantalla completa). Elegir un tipo en la tabla de tarifas, en la tarjeta o con `?room=` es el mismo estado. "Qué pagás y a quién" es visible para todos los roles. **El mapa de camas sale de la ficha y queda solo en `/residencias/[slug]/comunidad`; la ficha no muestra camas libres ni "x de y plazas"**: la disponibilidad que ve el estudiante es solo por tipo de habitación (D3). El "Desde USD X" es el mínimo entre los tipos **no completos** (si todos están completos, el mínimo de todos). Propuesta de diseño: `design-proposals/ficha-residencia/SPEC.md`.
>
> **DR63 (2026-11-20, `docs/00`): cobro de la reserva en la solicitud.** Antes de enviar, la hoja de solicitud muestra cómo se cobrará. Con medios habilitados lista los medios aceptados y ofrece elegir uno como preferencia, con la opción «Otro» (DR66 (b); antes «Lo coordino con la residencia»). Con contacto directo muestra: «La residencia te va a indicar el monto final y cómo pagar.» (DR66 (b): el copy al estudiante ya no nombra WhatsApp) La preferencia no obliga a nadie. Los datos de cobro no aparecen acá. Aviso fijo (borrador): «EstuRed no garantiza ni custodia el pago a la residencia. No transfieras fondos a datos que no llegaron por tu solicitud. EstuRed no es responsable de ningún pago ni del medio de pago elegido.»
>
> **Decisión de la ficha, DF2 (2026-10-23).** La etiqueta de disponibilidad de un tipo completo es una variante **por tipo** de `StatusTag` ("{Tipo}: completa"), distinta de "Residencia completa" (que queda para cuando todos los tipos están completos). El copy oficial es el de "Bloque de disponibilidad" arriba; el cambio en `components/ui/StatusTag.tsx` lo hace el constructor después de este doc.
>
> **Bloque de ubicación (DF5, 2026-10-23; reemplaza DF3).** La dirección y la ubicación de la residencia son **información pública**. Mapa de OpenStreetMap con el **pin exacto** de la residencia (coordenadas `latitude`/`longitude`, públicas) y, alrededor, los puntos de interés: universidades cercanas con su distancia en línea recta desde el pin. Sin zona aproximada ni redondeo. Si faltan las coordenadas, el mapa cae al centro del barrio (sin pin) y se muestra solo el barrio. Sin JS de mapas ni interacción: teselas e imagen/SVG con la atribución "© colaboradores de OpenStreetMap". Si fallan las teselas, la dirección en texto y la lista de universidades siguen visibles. Teselas: ver `docs/15` §23 (pendiente de lanzamiento).
>
> **Dirección (DF5, 2026-10-23; reemplaza DF4 en este punto).** La dirección de la residencia (`residences.address_line`) es **pública**: se muestra en la ficha a todos los roles, invitados incluidos. Ya no existe "dirección privada hasta `contact_established`". Siguen privados: teléfono, email y contacto del responsable, documentos y notas internas.

**CTA principal:** Enviar solicitud de reserva. Debe exigir login y perfil mínimo.

---

### 4.6. Verificación pública de comprobante (nuevo)

**Ruta:** `/verify/[verification_code]`

**Objetivo:** permitir que cualquier persona (residencia, familia, terceros) verifique la autenticidad de un Comprobante de Reserva o Renovación Confirmada sin necesidad de login.

**Contenido:**
- Estado del comprobante: válido / anulado.
- Tipo: Comprobante de Reserva Confirmada / Comprobante de Renovación Confirmada.
- Residencia.
- Nombre del estudiante con inicial de apellido (ej. "Martina G.").
- Tipo de habitación/plaza.
- Fecha de ingreso y duración.
- Fecha de emisión.

**Nunca debe mostrar:** documentos, montos de pago, datos de contacto, apellido completo, email, teléfono.

**Estados:** código inválido o inexistente; comprobante anulado (mostrar aviso claro); comprobante válido.

---

## 5. Autenticación y onboarding

### 5.1. Login

**Ruta:** `/login`

**Opciones:** email/password, recuperar contraseña (reset por email; entra al MVP, D10).

**Redirección:** estudiante/familiar → `/students/dashboard`; residencia → `/residence/dashboard`; admin → `/admin/dashboard`.

---

### 5.2. Selector de rol

**Ruta:** `/register`

**Opciones:** Soy estudiante / Soy padre, madre o familiar / Soy residencia.

**Regla:** el rol inicial determina el onboarding, pero no impide relaciones futuras autorizadas (ej. un estudiante luego puede vincular un familiar).

---

### 5.3. Registro estudiante

**Ruta:** `/register/student`

**Campos obligatorios:** nombre, apellido, nacionalidad, fecha de nacimiento, dónde va a estudiar, email, teléfono, contraseña, aceptación de términos, aceptación de privacidad, configuración inicial de visibilidad.

**Reglas:** apellido, fecha de nacimiento y universidad nunca son públicos. Si es menor, debe vincular familiar para finalizar registro. Los términos enlazan a `/terms` (borrador, D10). El consentimiento de visibilidad de la comunidad se pide en este paso; para menores el perfil individual queda oculto por defecto (D4, `docs/10` §7 y §9.2).

---

### 5.4. Onboarding estudiante

**Ruta sugerida:** `/students/onboarding`

**Secciones:** datos básicos, objetivo académico declarado (obligatorio para comprobante), carrera, ciudad de origen, hábitos, intereses, foto/avatar, configuración de visibilidad, documentación opcional, preferencia de proveedor de pago para el fee (MercadoPago / PayU).

**Visibilidad:** definir qué se muestra a invitados, usuarios registrados, compañeros, residencias con solicitud/reserva, o a nadie.

---

### 5.5. Registro familiar

**Ruta:** `/register/family`

**Flujo:**
1. Familiar crea cuenta.
2. Busca o invita estudiante.
3. Solicita vinculación.
4. Estudiante aprueba.
5. Vínculo queda activo.

**Puede:** ver dashboard compartido, sugerir favoritos, subir comprobantes, **crear propuestas de solicitud** (que el estudiante debe aprobar), pagar fee EstuRed (ARS o USD), ver comprobantes, recibir notificaciones (hitos y pagos, DR4), editar su propio perfil (`/students/profile`).

**No puede:** editar el perfil ni los documentos del estudiante, ver sus mensajes privados, decidir por el estudiante, enviar solicitudes directamente a la residencia, aceptar propuestas de ajuste en nombre del estudiante, vincularse sin aprobación.

---

### 5.6. Registro residencia

**Ruta:** `/register/residence` (DR22: reemplazado por la **solicitud de alta**; la descripción de campos de abajo es la histórica del alta autogestionada).

**Hoy:** obligatorios nombre de la residencia, barrio, responsable, email y teléfono/WhatsApp; opcionales Instagram o web y camas aproximadas. Éxito: «Recibimos tu solicitud. Te escribimos por mail o WhatsApp para coordinar» (sin plazos). La cuenta se entrega por enlace personal en `/register/residence/invitacion/[token]`; `/register/staff/[token]` sigue solo por invitación.

**Campos:** nombre comercial, responsable, DNI responsable, coordinador (si existe), dirección, contacto, email owner, teléfono, modo elegido (Perfil Verificado o Gestión Operativa — sujeto a disponibilidad de plan), aceptación de términos, aceptación de responsabilidad, aceptación de reglas de EstuRed.

**Nota freemium:** si la residencia es pionera de beta, se le informa que tiene acceso gratuito a Gestión Operativa durante 1 año.

**Redirección:** después del registro, ir a `/residence/[residence_id]/profile` o `/residence/[residence_id]/verification`.

---

## 6. Dashboard estudiante/familiar

Ruta base: `/students`

---

### 6.1. Inicio estudiante/familiar

**Ruta:** `/students/dashboard`

**Cards principales:**
- Propuestas del familiar pendientes de aprobación (nuevo — solo visible para estudiante).
- Solicitudes activas.
- Solicitudes pausadas.
- Propuestas de ajuste pendientes de respuesta (nuevo).
- Reserva en proceso.
- Fee pendiente.
- Comprobante disponible.
- Favoritos.
- Lista de espera.
- Renovaciones.
- Mi residencia / "Quiero cambiar" (DR3): para estudiantes alojados, tarjeta destacada con el estado del aviso (sin avisar / abierto / respondido por la residencia con costos y condiciones) y el acceso a §6.16. Para el familiar vinculado, la misma tarjeta en solo lectura.
- Documentación pendiente.
- Perfil incompleto.
- Familiar vinculado.

**Vista del familiar vinculado (DR4):** el dashboard se centra en el estudiante: nombre, estado actual (buscando / solicitud en curso / reserva / alojado), próxima acción (p. ej. fee a pagar y su plazo), comprobante y renovación, siempre con textos en **tercera persona** ("La solicitud de Lucía…", no "tu solicitud") y el mismo nombre de sección que ve el estudiante. Muestra además sus propias propuestas (estado) y los pagos a su cargo. No muestra acciones de edición del perfil ni de los documentos del estudiante.

**Acciones rápidas:** buscar residencia, completar perfil, ver solicitudes, revisar propuesta de ajuste, pagar fee, ver comprobante, ver renovación, subir documento, abrir soporte.

**Estados:** sin solicitudes; propuesta del familiar esperando aprobación; solicitud avanzada con otra residencia; propuesta de ajuste recibida; fee pendiente; reserva confirmada; renovación pendiente; lista de espera con disponibilidad nueva.

---

### 6.2. Favoritos

**Ruta:** `/students/favorites`

**Contenido:** residencias favoritas, estado de disponibilidad, precio USD/ARS referencial, CTA "Ver residencia", CTA "Enviar solicitud", indicador de completa.

**Familiar vinculado:** puede sugerir favoritos. La UI diferencia entre favorito del estudiante y sugerido por familiar.

**Residencias de listas de espera anuladas (DR2, 2026-10-23):** al confirmarse una reserva del estudiante, las residencias de las listas de espera que se anularon (§6.10) quedan **solo en favoritos**. El estudiante decide si las mantiene o las quita; el sistema no las quita ni las vuelve a anotar en lista de espera por su cuenta.

---

### 6.3. Propuestas del familiar (pantalla nueva)

**Ruta:** `/students/family-proposals`

**Objetivo:** que el estudiante revise, apruebe o rechace propuestas de solicitud creadas por su familiar vinculado.

**Contenido por propuesta:**
- Residencia sugerida (foto, nombre, zona).
- Tipo de habitación/plaza.
- Fecha de ingreso propuesta.
- Duración inicial propuesta.
- Precio USD/ARS referencial.
- Mensaje del familiar (si lo escribió).
- Tiempo restante para responder (48 horas).

**Acciones:**
- **Aprobar** — convierte la propuesta en solicitud real enviada a la residencia. El contacto de la residencia irá al familiar (no al estudiante), ya que la propuesta fue iniciada por él.
- **Rechazar** — cierra la propuesta y notifica al familiar. No permite editar los parámetros: si el estudiante quiere otra cosa, debe rechazar y pedirle al familiar una nueva propuesta, o iniciar una solicitud propia.

**Estados:** sin propuestas pendientes; propuesta por vencer (menos de 6 horas); propuesta vencida.

**Modal antes de aprobar:** debe mostrar claramente que, al aprobar, la residencia contactará al familiar (no al estudiante) y que se generará una solicitud real sujeta a las mismas reglas que cualquier otra (máx. 2 activas, snapshot congelado, etc.).

---

### 6.4. Solicitudes

**Ruta:** `/students/applications`

**Filtros:** activas; pausadas; en revisión; contacto habilitado; en negociación (nuevo); esperando pago a residencia; fee pendiente; confirmadas; rechazadas; vencidas; cerradas.

**Estados visibles para estudiante:**
- Solicitud enviada.
- En revisión.
- Contacto habilitado.
- **Propuesta de ajuste recibida — revisá los cambios** (nuevo).
- **Condiciones aceptadas** (nuevo).
- Esperando pago a residencia.
- Fee EstuRed pendiente.
- Reserva confirmada.
- Solicitud pausada.
- Solicitud rechazada.
- Solicitud vencida.
- Plaza tomada.
- En revisión por EstuRed.

**Regla:** mostrar claramente el máximo de 2 solicitudes activas (las propuestas del familiar pendientes de aprobación no cuentan).

---

### 6.5. Detalle de solicitud

**Ruta:** `/students/applications/[id]`

**Objetivo:** guiar paso a paso hasta reserva confirmada o cierre.

**Contenido:**
- **Aviso «Falta aceptar el reglamento» (DR14, docs/06 §11.5):** si la solicitud nació sin la aceptación (propuesta del familiar aprobada, lista de espera, estudiante menor o fallo al registrarla), el detalle muestra el reglamento completo y el botón «Leí y acepto» (lo acepta el estudiante, o su familiar vinculado si es menor; el resto de los viewers ve un texto explicativo). Hasta que se acepte, la residencia no puede avanzar la solicitud (sin cambiar su estado).
- Estado actual y timeline.
- Indicador de quién inició la solicitud (estudiante o familiar) y a quién contactará la residencia (si el estudiante es menor de edad, siempre al familiar vinculado).
- Residencia, tipo de habitación/plaza, fecha de ingreso, duración inicial.
- Dirección de la residencia (pública desde la ficha, DF5, `docs/00` §31); sin gate por estado de la solicitud.
- Precio USD/ARS referencial + tipo de cambio usado (con modal referencial).
- Matrícula, depósito, política de ajustes.
- Monto que debe pagarse a la residencia.
- Fee EstuRed estimado o final.
- Snapshot de condiciones **originales** y, si hubo negociación, **condiciones finales aceptadas**.
- Documentación compartida.
- Plazos (con cuenta regresiva de 48 horas cuando aplique).
- Acciones disponibles.

**Acciones:** cancelar solicitud; ver contacto habilitado; revisar propuesta de ajuste (si existe); subir comprobante de pago a residencia; pagar fee EstuRed; ver comprobante; abrir soporte; solicitar "Actualizar con mismos parámetros" si venció.

**Nota:** la pantalla de pago a residencia vive dentro de esta pantalla, no es un checkout separado porque ese pago ocurre fuera de EstuRed. **DR63:** sigue siendo cierto. Lo que cambia es que la residencia define cómo cobra y la pantalla lo muestra (ver §6.7).

---

### 6.6. Propuesta de ajuste recibida (pantalla nueva)

> **Reemplazado por DR87 (2026-12-06):** se elimina la propuesta de ajuste. Flujo vigente: solicitud, contacto establecido (48 h), habilitar el pago con las condiciones originales, pago recibido. Se conserva solo para propuestas legacy ya enviadas.

**Ruta:** `/students/applications/[id]/negotiation`

**Objetivo:** que el estudiante revise con claridad los cambios propuestos por la residencia y decida.

**Contenido — vista comparativa lado a lado:**

| Condición | Original | Propuesta de la residencia |
|---|---|---|
| Tarifa mensual | $XXX USD | $XXX USD (si cambia) |
| Matrícula | $XXX USD | $XXX USD (si cambia) |
| Depósito | $XXX USD | $XXX USD (si cambia) |
| Tipo de habitación | Individual | Doble (si cambia) |
| Fecha de ingreso | DD/MM | DD/MM (si cambia) |
| Duración | 6 meses | 6 meses (si cambia) |
| Monto a pagar para reservar | $XXX | $XXX (si cambia) |
| Fee EstuRed estimado | $XXX ARS | $XXX ARS (recalculado) |

- Condiciones especiales o descuento explicado por la residencia (texto libre).
- Aclaración: "Esta es la única propuesta de ajuste que la residencia puede enviarte para esta solicitud."
- Tiempo restante para responder (48 horas desde el envío de la propuesta).

**Acciones:**
- **Aceptar propuesta** — actualiza las condiciones finales de la solicitud y recalcula el fee sobre los nuevos valores.
- **Rechazar y continuar con condiciones originales** — la solicitud sigue con los valores originales.
- **Rechazar y cerrar solicitud** — cancela la solicitud.

**Regla:** el estudiante solo puede aceptar o rechazar. No puede editar la propuesta.

---

### 6.7. Pago a residencia dentro del detalle de solicitud

**Objetivo:** explicar que el estudiante debe pagar directamente a la residencia para avanzar.

**Contenido:** monto a pagar (según condiciones finales), concepto, plazo de 48 horas, aviso de que la residencia debe marcar "Pago recibido", subida opcional de comprobante para referencia.

**Regla:** el comprobante subido por el estudiante no confirma la reserva. Solo sirve como evidencia.

**DR63 (2026-11-20, `docs/00`): tarjeta de pago a la residencia.** Se muestra según el camino que la residencia eligió para esa solicitud.

- **Cobro con medios habilitados:** monto final (USD y ARS), medio elegido, datos de cobro congelados con botón «Copiar» por dato, concepto, plazo de 48 horas con cuenta regresiva y el aviso de seguridad.
- **Contacto directo por WhatsApp (DR72 (f)):** monto acordado (USD y ARS) con «Monto de la reserva según las condiciones de la solicitud.», plazo y el texto «La residencia te contactará para coordinar la forma de pago con vos.» (menor: «La residencia contactará a tu familiar vinculado para coordinar la forma de pago.»; el familiar pagador ve la primera) (DR66 (b): sin WhatsApp en el copy al estudiante; la residencia sigue contactándolo por WhatsApp) **Principio (DR63 (j) 2):** el estudiante nunca contacta a la residencia. La tarjeta no muestra un número ni un botón para escribirle. Para ayuda, ofrece «Hablar con Soporte» (`/students/support`).
- **Botón «Ya pagué»:** abre una confirmación con comprobante opcional, concepto, montos y medio. Al confirmar, la tarjeta pasa a «Avisaste que pagaste. Esperando que la residencia lo confirme.» y la cuenta regresiva se detiene.
- **Aviso fijo (borrador):** «EstuRed no garantiza ni custodia el pago a la residencia. No transfieras fondos a datos que no llegaron por tu solicitud. EstuRed no es responsable de ningún pago ni del medio de pago elegido, y no custodia fondos. Los pagos posteriores a la reserva los acordás con la residencia.»
- **Botón «No pude realizar el pago» (solo camino A, supuesto reversible):** abre una confirmación con motivo opcional corto (máximo 200 caracteres). Al confirmar, la tarjeta pasa a «Le avisamos a la residencia que no pudiste pagar. Te va a contactar o te va a habilitar otro medio.» (DR66 (b): sin WhatsApp en el copy al estudiante) La cuenta regresiva se detiene hasta que la residencia responda. Al responder, el plazo vuelve a 48 horas.
- **Solo la residencia confirma.** La tarjeta nunca dice «Pago confirmado» por el aviso del estudiante.
- **Implementación (Fase 5):** `app/students/applications/[id]/payment/StudentPaymentCard.tsx`. «Ya pagué» es el botón principal, con confirmación y comprobante opcional (sin concepto ni montos). «No pude realizar el pago» es secundario, con motivo opcional. Con el aviso hecho, la tarjeta muestra «Avisaste que pagaste» y no repite los datos de cobro. El familiar pagador de un menor ve la misma tarjeta. Tras una propuesta de ajuste sin camino definido: «La residencia todavía está definiendo cómo cobrar la reserva.» La tarjeta vieja de comprobante (concepto, montos, medio) se retiró.
- Los pagos posteriores a la reserva los acuerda cada residencia con cada estudiante. EstuRed no los gestiona.

---

### 6.8. Pago fee EstuRed (actualizado)

**Ruta:** `/students/applications/[id]/fee`

**Contenido:**
- Base de cálculo (sobre condiciones finales, aclarando si hubo ajuste).
- Tarifa actual, duración inicial, matrícula incluida, depósito excluido.
- Fee 5%.
- **Selector de moneda y proveedor:** pagar en ARS (MercadoPago) o pagar en USD (PayU Argentina). **Estado real (verificado en `fee/page.tsx`, 2026-11-20):** el selector todavía no existe. El cobro automático no está activado. La pantalla ofrece solo transferencia manual con los datos de `payment_settings` (una cuenta, modo manual de más abajo) y muestra el aviso «El cobro automático (MercadoPago / PayU Argentina) todavía no está activado». El monto se muestra en ARS. Este punto describe el objetivo cuando haya proveedores.
- Monto final en la moneda elegida.
- Si es USD: aclaración "El monto en USD se calculó usando la cotización del dólar blue al momento de crear la solicitud."
- Datos de facturación (nombre, CUIT/CUIL opcional, condición IVA) para la Factura C.
- Estado del pago.
- Política de no reembolso.
- Checkbox de aceptación.

**Familiar pagador (DR4):** si el `payer_user_id` es el familiar vinculado, ve esta pantalla para las reservas del estudiante (hoy no existe: `loadFeeInstructionsForPayer` ya contempla `payer_user_id`). Los datos de facturación (CUIT/DNI y condición de IVA) se precargan desde su perfil (`/students/profile`) y se pueden confirmar o corregir antes de pagar; no se piden de cero en cada pago. Ve el desglose de costos (pago inicial a la residencia, renta y fee), el plazo y el comprobante. No ve los mensajes privados del estudiante.

**Estados:** medio de pago pendiente; pago manual pendiente; cobro automático pendiente; procesando; pagado; fallido; vencido; reembolsado.

**Modo manual del fee (decisión D2, 2026-10-20, `docs/00` §14.3 y §31).** Cuando el fee se paga por transferencia (modo manual), la pantalla muestra los datos para pagar en pantalla:
- datos de cobro de EstuRed **configurables por el admin** (CBU, alias y titular de la cuenta);
- **monto exacto en ARS** (calculado con el snapshot de tipo de cambio);
- el **n.º de reserva como referencia** de la transferencia (formato `EST-` + los primeros 8 caracteres del id de la reserva, en mayúsculas; el admin ve la misma referencia en `/admin/payments` para conciliar);
- **cuenta regresiva** hasta el vencimiento de la ventana de pago (48 h);
- botón **"Tengo un problema con el pago"** (abre un caso de Soporte con el contexto de la reserva).

**DR64 (2026-11-21; paso B1 implementado, B2 pendiente; supuestos del agente pendientes de ratificación).** Reemplaza la propuesta DR63 (i). Hoy la pantalla ofrece solo transferencia manual (`payment_settings`, una cuenta). Con DR64 la tarjeta del pagador queda así:
- **Medios:** lista de los medios habilitados por el admin. Ninguno viene preseleccionado. Con un solo medio, viene preseleccionado. Se confirma con «Usar este medio» (supuesto de B1). Sin ningún medio habilitado, se usa `payment_settings` como respaldo.
- **Datos de cobro:** al elegir un medio aparecen sus datos con botón «Copiar», el monto exacto en la moneda del medio (ARS, o USD con la cotización del `snapshot_final`) y el n.º de reserva como referencia. El pagador puede cambiar de medio hasta «Ya pagué».
- **«Ya pagué»:** botón principal. Abre el formulario con el comprobante **obligatorio** (DR8) y los datos de facturación. Al enviar, la tarjeta pasa a «Pago informado. EstuRed lo está validando» y no hay cuenta regresiva.
- **«No pude pagar: pausar el plazo»** (antes «No pude realizar el pago»): botón secundario, con motivo opcional. Pasa la tarjeta a «Avisamos a EstuRed. Te vamos a responder» y frena la cuenta regresiva. En la misma fila, el enlace «Tengo otra consulta sobre el pago» (Soporte).
- **Política del fee (decisión del dueño, 2026-12-06):** sin casilla. El texto va una sola vez, bajo «Ya pagué»; tocar el botón equivale a aceptar y se guarda el consentimiento `estured_fee_terms`.
- **«No recibí el pago» del admin:** el pagador ve «EstuRed no encontró tu pago. Soporte te va a escribir» con enlace a Soporte. No se muestra el motivo.
- **Aviso fijo:** «Pagá solo a los datos de esta pantalla. EstuRed no responde por pagos hechos a otros datos.»
- Solo el pagador designado ve los datos de cobro; el resto de las reglas de arriba no cambian.
  El fee lo cobra EstuRed, no la residencia: este botón lleva a Soporte con un motivo propio **dirigido a EstuRed** (`/students/support?motivo=pago-fee&reserva=<id>`, copy "Escribile a EstuRed"), sin elegir residencia y sin el recordatorio de deslinde de los reclamos contra residencias; el caso queda con la reserva como contexto y la residencia no lo ve (`support_cases.topic = 'estured_fee_payment'`, migración 0040). Usa los mismos estados del caso.
- Solo el **pagador designado** de la reserva ve los datos de cobro; si el pagador es otra persona, el estudiante ve "El pago lo hace quien está designado como pagador" con enlace a Soporte. Con el plazo vencido no se muestran datos de transferencia ni el formulario del comprobante.
- Los datos de cobro **los edita solo un superadmin** (`/admin/payment-settings`); cada cambio se audita y avisa a todos los superadmin (in-app y email, sin datos de la cuenta). El admin común ve un resumen con el CBU enmascarado.

**Regla:** si falla el cobro, hasta 3 intentos dentro de 48 horas. Al pagar, se emite automáticamente la Factura C, que se envía por email al pagador y puede descargarse desde la pantalla del comprobante (`/students/receipts/[id]`). **No existe una pantalla separada "Mis facturas" en el MVP.**

---

### 6.9. Comprobante (actualizado)

**Ruta:** `/students/receipts/[id]`

**Nombre:** Comprobante de Reserva Confirmada

**Contenido:** ID de reserva, QR/código verificable (enlaza a `/verify/[codigo]`), fecha de emisión, datos del estudiante, familiar pagador si aplica, datos de residencia, tipo de habitación/plaza, fecha estimada de ingreso, duración inicial, objetivo académico declarado, **condiciones finales aceptadas** (originales o ajustadas), monto abonado a residencia informado por residencia, fee EstuRed y moneda usada, política de ajustes futuros, disclaimer, estado del comprobante.

**Acciones:** descargar PDF, compartir enlace de verificación, descargar Factura C, abrir soporte, ver reserva.

---

### 6.9bis. Revocación del fee (pantalla nueva — actualizada por DR6)

**Ruta:** `/students/revocation` — accesible desde el enlace "Botón de arrepentimiento" del footer.

**Objetivo:** permitir que el estudiante, o el familiar **pagador** solo si el estudiante es menor de edad (DR6 (i)), ejerza el derecho de revocación del fee dentro de los 10 días corridos desde el pago, y ver en qué quedó.

**Contenido:**
- Reserva asociada (residencia, fecha de pago del fee, días restantes del plazo de 10 días corridos).
- Consecuencias, explicadas antes de confirmar: la reserva se cancela; el comprobante se anula; **EstuRed te reintegra el fee (el 5%) después de una revisión del equipo** (no es automático); lo que pagaste directamente a la residencia **no lo reintegra EstuRed**: se acuerda con la residencia.
- Campo opcional de motivo.
- **Un solo checkbox** de entendimiento de esas consecuencias.
- Estado de cada revocación ya ejercida: **en revisión**; **reintegrada** (con la fecha del reintegro); **denegada** (con el mensaje del equipo solo si el admin lo escribió; nunca el motivo interno).
- Quien ve la reserva pero no puede revocarla (familiar vinculado que no es el pagador, o familiar pagador de un estudiante mayor de edad) no ve el botón. Al familiar no pagador se le avisa que solo el estudiante o quien pagó el fee puede ejercer el derecho; al familiar pagador de un estudiante mayor, en tercera persona: «Solo {nombre} puede revocar el fee de su reserva; si necesita ayuda, puede escribir a Soporte.»

**CTA:** "Ejercer revocación" — con confirmación explícita.

**Estados:** sin reservas revocables; dentro de plazo; fuera de plazo (mensaje claro, sin botón); revocación en revisión; reintegrada; denegada; sin permiso para revocar (solo lectura).

> **Texto legal pendiente de revisión por un asesor legal** (DR6, lista en `docs/00` §31): el copy de esta pantalla es un borrador de producto; no se rotula como "borrador" en la UI, se registra en `LEGAL_REVIEW_PENDING` (`lib/revocations/copy.ts`).

### 6.10. Lista de espera

**Ruta:** `/students/waitlist`

Sin cambios de fondo respecto al original. Contenido: residencia, tipo de habitación/plaza, fecha deseada, duración deseada, fecha de inscripción, estado, notificación de disponibilidad.

**Mes de ingreso (DR40, 2026-11-07):** al sumarse (§5) todos eligen **un mes** (mes actual → +12; con reserva vigente, solo desde el mes en que termina) o «Cuando haya lugar»; se muestra «Ingreso: noviembre 2026» en vez de fecha exacta. Si el mes termina, la entrada sale sola (estado «Venció: pasó el mes elegido») y se notifica; «Cuando haya lugar» no vence por fecha.

**Reglas:** no cuenta como solicitud activa; vence solo al terminar el mes elegido (DR40); a los 90 días se notifica; no se puede anotar con fechas superpuestas a una reserva vigente o estadía en curso (ver §4.5 y `docs/04` §5.6bis), sí para fechas posteriores al fin de ese período, **ni** con fechas superpuestas si tiene abierto un aviso "Quiero cambiar" (excepción DR3, §6.16): en ese caso las entradas se identifican con la etiqueta "Por tu cambio de residencia" y avisan disponibilidad como cualquier otra.

**Al confirmarse una reserva (DR2, 2026-10-23):** todas las listas de espera del estudiante se **anulan automáticamente** (en cualquier residencia). Se le **notifica** cuáles se anularon (residencia y tipo de habitación) y por qué ("confirmaste una reserva"), y esas residencias quedan **solo en sus favoritos** (§6.2). Las entradas anuladas se ven con estado "Anulada: confirmaste una reserva" y el CTA "Ver en favoritos"; no hay acción "quedarme en lista" sobre ellas.

**Acciones:** salir de lista, quedarme en lista, activar solicitud, ver residencia.

**Aviso «hay lugar» (DR41, 2026-11-07):** la notificación lleva a la tarjeta de la entrada, que muestra tres botones: «Enviar solicitud» (sujeta a confirmación de la residencia; con «Cualquier tipo» lleva a la ficha), «Seguir esperando» y «Salir de la lista».

---

### 6.11. Renovaciones

**Ruta:** `/students/renewals`

**Contenido:** solicitudes de renovación, ofertas recibidas, estado, fecha límite, período renovado, precio, política de ajustes, monto a residencia, fee EstuRed (misma lógica que reserva inicial), Comprobante de Renovación Confirmada.

**Acciones:** solicitar renovación, ver oferta, aceptar, rechazar, subir comprobante de pago a residencia, pagar fee EstuRed, ver comprobante.

---

### 6.12. Detalle de renovación

**Ruta:** `/students/renewals/[id]`

Contenido: oferta de residencia, período, tarifa actual, política de ajustes, monto a pagar a residencia, fee de renovación, plazos, estado, comprobante.

**Regla:** el comprobante se llama "Comprobante de Renovación Confirmada".

---

### 6.13. Perfil estudiante

**Ruta:** `/students/profile`

**Vista del familiar (DR4, 2026-10-23):** la misma ruta muestra al familiar **su propio** perfil (nombre, teléfono de contacto, relación con el estudiante: padre, madre, tutor u otro; datos de facturación del pagador: CUIT/DNI y condición de IVA; consentimiento `family_contact_disclosure`). Nunca el perfil del estudiante en modo edición. El enlace "Mi perfil" del familiar, hoy oculto por dar 404, se reactiva al implementarlo.

**Secciones:** datos personales, datos académicos, objetivo académico, carrera, ciudad de origen, hábitos, intereses, foto/avatar, visibilidad, proveedor de pago preferido, familiar vinculado.

**Datos nunca visibles:** apellido completo, email, teléfono, fecha de nacimiento, universidad, documentos.

---

### 6.14. Documentos

**Ruta:** `/students/documents`

Contenido: documentos cargados, estado, tipo, solicitudes donde fue compartido, visibilidad/autorización.

**Regla:** la residencia solo accede a documentos autorizados dentro del contexto de solicitud, reserva, residente o renovación.

---

### 6.15. Familiar vinculado

**Ruta:** `/students/family-link`

**Para estudiante:** aprobar vínculo, rechazar vínculo, revocar vínculo, ver permisos (incluyendo si puede crear propuestas), ver actividad del familiar.

**Para familiar (DR4):** seguir al estudiante vinculado (solo lectura de solicitudes y reservas), crear propuestas de solicitud, pagar fee, subir comprobantes, sugerir favoritos, ver comprobantes y editar su propio perfil. No edita el perfil ni los documentos del estudiante ni ve sus mensajes privados.

**Reglas:** un estudiante puede tener solo un familiar vinculado; un familiar puede vincular varios estudiantes; menores requieren familiar vinculado.

**Ficha del estudiante vinculado, vista del familiar (DR3, 2026-10-23):** si el estudiante está alojado, el familiar ve en la ficha una tarjeta "Mi residencia" con el contrato vigente y, destacado, el estado de "Quiero cambiar" (sin aviso / abierto / respuesta de la residencia con costos y condiciones de salida) y las notificaciones correspondientes. Explica el beneficio: avisar a tiempo y conocer los costos antes de decidir. El familiar **no** crea ni cancela el aviso (lo decide el estudiante); sí puede proponer solicitudes a otras residencias mientras el aviso esté abierto.

---

### 6.16. Mi residencia y "Quiero cambiar" (DR3, 2026-10-23)

**Ruta:** `/students/residency` (existe; se amplía). Regla en `docs/04` §12bis; entidad en `docs/06` §14bis.

**Contenido de Mi residencia:** residencia actual, tipo de habitación, ingreso, "contrato hasta" (`expected_end_date`), tarifa vigente, estado de renovación (§6.11) y, **destacado**, el bloque "Quiero cambiar". Visible solo con reserva vigente confirmada o estadía en curso.

**Bloque "Quiero cambiar" — estados:**
- **Sin aviso:** tarjeta explicativa con los beneficios ("Avisale a tu residencia con tiempo, conocé de antemano costos y condiciones de salida, y consultá otras residencias aunque tu contrato siga vigente"). Botón primario **"Quiero cambiar"**.
- **Modal al presionar** (§2.4, advertencia antes de acción crítica): qué pasa (se avisa a tu residencia actual; podés consultar y anotarte en lista de espera de otras residencias con fechas superpuestas); qué **no** pasa (no cancela tu reserva ni tu estadía actual, no libera tu lugar, no garantiza disponibilidad en otra residencia; los costos de salida los informa tu residencia y EstuRed no los fija ni los cobra); campos opcionales: fecha estimada de salida y mensaje (privado, solo lo ve tu residencia); **checkbox obligatorio** de aceptación de las reglas del aviso. Se aclara también que las residencias que consultes verán que estás "en proceso de mudanza" pero no de cuál venís, que **quien confirma y paga una reserva nueva debe mudarse**, y que hasta pasadas **48 h** del aviso podés enviar solicitudes y anotarte en listas pero no avanzar al pago de una reserva nueva. **Menores:** el aviso queda "Pendiente de confirmación de tu familiar" y no se envía hasta que el familiar vinculado lo confirma (el familiar ve el aviso sin tu mensaje privado).
- **Aviso abierto, sin respuesta:** "Tu residencia fue avisada el {fecha}. Todavía no respondió." Si faltan menos de 48 h: "Podrás avanzar al pago de una reserva nueva desde {fecha/hora}". Acciones: buscar residencias (lleva a `/search`), ver mis solicitudes y listas de espera creadas por este cambio, **Editar aviso** (fecha y mensaje; queda auditado), **Cancelar aviso**.
- **Menor, pendiente de confirmación:** "Tu familiar tiene que confirmar el aviso para que se envíe a tu residencia." Acción: retirar el aviso. Al familiar se le muestra la misma tarjeta con **Confirmar aviso** (sin el mensaje privado del estudiante).
- **Aviso abierto, con respuesta:** muestra el mensaje de la residencia, los **costos** de salida informados (texto y monto de referencia si lo hay), las **condiciones** (depósito, estadía mínima, preaviso; precargadas desde la política de salida anticipada que la residencia publica en su ficha) y los **detalles de salida**; marca como vista (`response_seen_by_student_at`). Nota: "Esta información la carga tu residencia. No modifica tu contrato; ante dudas, escribí a Soporte."
- **Cancelar aviso:** modal que lista lo que se cierra (todas las listas de espera y solicitudes creadas bajo este aviso; se avisa a esas residencias) y avisa que vuelve a regir el bloqueo por fechas superpuestas; **bloqueado** con explicación si hay un pago en curso (pago a residencia o fee de una reserva nueva): "Escribí a Soporte para resolverlo".
- **Por vencer (día 80):** "Tu aviso vence en 10 días. ¿Seguís buscando?" con acciones "Seguir buscando" / "Cancelar aviso".
- **Resuelto:** "Confirmaste una reserva en otra residencia desde el {fecha}". Se indica que tus listas de espera se anularon y quedaron en favoritos (§6.2, §6.10), que tu residencia actual fue avisada de tu fecha de ingreso (sin el nombre de la nueva) y que **ella finaliza tu estadía como salida anticipada** cuando te retires; se muestra la fecha de salida prevista si la hay. Una vez registrada la salida, ves el estado del depósito (devuelto / no devuelto / sin depósito), la nota de la residencia y podés agregar una **nota opcional** propia.
- **Cancelado / vencido:** estado histórico con opción "Volver a avisar".

**Con renovación en curso** (§6.11): si hay una oferta aceptada en pago/fee, el botón queda deshabilitado con la explicación "Primero resolvé tu renovación". Con oferta enviada o sin responder, se permite y se muestra ambas cosas.

**Estados:** cargando; sin estadía (EmptyState: "Todavía no tenés una residencia activa en EstuRed"); error al avisar (mensaje accionable, sin jerga).

**En la solicitud o lista de espera nueva** (bajo el aviso) se muestra el campo opcional "Contale a la residencia por qué te mudás" (`move_context_note`); la residencia ve la señal "en proceso de mudanza" y ese texto solo si lo completás.

**Reglas de copy:** nada de "garantizado", "mediación" ni promesas de disponibilidad ni de devoluciones; "Soporte", no "mediación"; "solicitud sujeta a confirmación" en las búsquedas posteriores. El pago a la residencia se rige por su política y el fee EstuRed por la revocación vigente (`docs/10` §15.4).

---

### 6.17. Encuesta de seguimiento post-ingreso (DR14, 2026-10-25)

**Ruta:** `/students/followup/[id]` (llega por notificación y email a los 5 días del ingreso; también en «Mi residencia», §6.16, mientras esté `sent`).

**Contenido:** encuesta corta (2 preguntas + comentario opcional): «¿Cómo va todo hasta ahora?» y «¿Era lo que esperabas?». Texto aclaratorio fijo: «Tu respuesta es privada: la residencia no la ve. Si necesitás ayuda con algo, escribile a Soporte.» Botones «Enviar» y «Ahora no» (permanece disponible hasta el plazo).

**Reglas:** una por estadía; si el estudiante es menor, el familiar vinculado recibe la suya por separado y no ve la del estudiante. Estados de UI: cargando; ya respondida (agradecimiento, sin edición); vencida (`no_response`, mensaje neutro); error. No promete resolución ni garantías.

---

## 7. Dashboard residencia (multi-residencia)

Ruta base: `/residence`

---

### 7.1. Inicio multi-residencia (rediseñado)

**Ruta:** `/residence/dashboard`

**Objetivo:** ser el cockpit operativo del owner, mostrando todas sus residencias (hasta 10) sin un dashboard agregado.

**Comportamiento:**
- Los dashboards individuales de cada residencia se muestran en **scroll vertical simultáneo**, uno debajo del otro.
- En la parte superior hay un **filtro/selector** para elegir qué residencias mostrar (todas, o un subconjunto).
- **No existe una vista agregada con métricas consolidadas.** Cada bloque de residencia es independiente y completo.
- Cada bloque de residencia muestra su nombre de forma prominente para evitar confusión.
- Al hacer clic en cualquier acción dentro del bloque de una residencia, el sistema entra al contexto de esa residencia específica (rutas `/residence/[residence_id]/...`).

**Cada bloque individual de residencia contiene (igual que el dashboard de una sola residencia):**
- Solicitudes nuevas, solicitudes por vencer, negociaciones pendientes de respuesta.
- Contactos establecidos.
- Pagos a residencia pendientes.
- Pagos recibidos pendientes de fee.
- Reservas confirmadas.
- Lista de espera.
- Renovaciones pendientes.
- Disponibilidad.
- Habitaciones/plazas (si tiene Gestión Operativa).
- Residentes (si tiene Gestión Operativa).
- Alertas de tarifas.
- Indicador de plan (Perfil Verificado / Gestión Operativa / acceso gratuito hasta fecha X).

**Si el owner tiene una sola residencia:** el filtro no se muestra, y el comportamiento es igual a un dashboard simple.

**Acción para agregar residencia:** botón visible "Agregar otra residencia" (hasta el límite de 10), que lleva a `/residence/settings/new`.

---

### 7.2. Perfil de residencia

**Ruta:** `/residence/[residence_id]/profile`

**Moneda de la tarifa (DR89, 2026-12-06):** selector «USD / Pesos» y campo «Próximo ajuste» (fecha opcional, solo con pesos). Al cambiar la moneda el formulario convierte los montos cargados y los redondea (USD a 5, ARS a 500); la residencia los revisa antes de guardar.

**Secciones:** fotos, descripción, servicios, áreas comunes, reglas, condiciones de reserva, política de ajustes, precios (recomendado en USD), matrícula, depósito, **«Cobro de la reserva» (DR63, antes «medios de pago aceptados para pagos a la residencia»)**, tipos de habitación, capacidad, FAQ, comunidad visible.

**Sección «Cobro de la reserva» (DR63, `docs/00`, 2026-11-20).** Define solo cómo se cobra la reserva. La residencia activa una o ambas opciones: «Cobro con medios habilitados» y «Contacto directo por WhatsApp». Con medios habilitados elige del catálogo y carga una vez los datos de cobro de cada medio. Solo el dueño edita esta sección y ve los datos de cobro; el staff no. **Todo cambio de datos de cobro queda pendiente de aprobación del admin** y siguen rigiendo los anteriores; la pantalla muestra «Pendiente de aprobación» junto al medio. «Contacto directo por WhatsApp» no pide ningún dato extra: la residencia escribe al estudiante, nunca al revés. La primera carga de datos de cobro la aprueba el admin al verificar la residencia, y un medio solo se ofrece al estudiante con datos aprobados. Es el requisito 10 de «Enviar para revisión» (DR59). Textos fijos (borrador del dueño):
- «Esto define solo el pago de la reserva. Los pagos siguientes los acordás con cada estudiante.»
- «Con contacto directo, la coordinación del pago queda en tu equipo. Es el trabajo que EstuRed busca ahorrarte.»
- «Con medios habilitados, EstuRed te evita ese chat hasta la confirmación final.»
Aviso fijo (versión corta de la cláusula, borrador): «EstuRed no es responsable de ningún pago ni del medio de pago elegido, y no custodia fondos.»
Cada cambio de datos de cobro se audita y avisa al dueño.

**Reglas:** tarifas, matrícula y depósito editables sin aprobación previa, auditadas, generan alerta si varían más de 15%. Campos críticos (fotos, dirección, reglas, servicios, condiciones de reserva, capacidad) requieren revisión admin.

**Dueño vs. staff (DR10):** solo el dueño edita y envía a verificación. Al staff la pantalla se le muestra **en solo lectura**: campos deshabilitados, sin los botones "Guardar cambios" ni "Enviar para revisión" y con la nota «Solo el dueño puede editar esto.» Aunque alguien fuerce el envío, el servidor lo rechaza.

**Nota de recomendación de moneda:** al configurar precios, mostrar sugerencia: "Recomendamos configurar tus tarifas en dólares. El sistema las convierte automáticamente a pesos al dólar blue del día, redondeadas para mayor comodidad."

---

### 7.3. Vista previa pública

**Ruta:** `/residence/[residence_id]/profile/preview`

Sin cambios de fondo. Acciones: volver a editar, solicitar publicación, revisar visibilidad, ver versión invitado y versión registrado.

---

### 7.4. Verificación

**Ruta:** `/residence/[residence_id]/verification`

Sin cambios de fondo. Contenido: estado de residencia, DNI responsable/coordinador, dirección, checklist, fecha de visita, vigencia anual, observaciones admin.

Estados: borrador; pendiente de verificación; visita programada; verificada activa; necesita cambios; verificación vencida.

---

### 7.5. Habitaciones y plazas

**Ruta:** `/residence/[residence_id]/rooms`

Solo visible si la residencia tiene `has_operational_management_access = true`.

Si no tiene acceso: mostrar pantalla de upsell explicando Gestión Operativa y botón "Solicitar acceso" (dirige a admin o a `/residence/[residence_id]/plan`).

Contenido y acciones sin cambios de fondo respecto al original.

---

### 7.6. Disponibilidad

**Ruta:** `/residence/[residence_id]/availability`

Sin cambios de fondo. Modo Perfil Verificado: disponibilidad por tipo, estado Completa, actualización cada 30 días. Modo Gestión Operativa: disponibilidad por plaza/cama.

**Regla (DR69):** si un tipo de habitación pasa 45 días sin actualizar, mostrar advertencia prominente: "Hay habitaciones sin actualizar hace más de 45 días. No se ven en las búsquedas ni reciben solicitudes de reserva. Actualizá tu disponibilidad."

---

### 7.7. Solicitudes

**Ruta:** `/residence/[residence_id]/applications`

**Filtros:** nuevas; en revisión; contacto establecido; **en negociación (propuesta enviada, esperando respuesta)** (nuevo); esperando pago; pago recibido; fee pendiente; confirmadas; rechazadas; vencidas; en cola.

**Acciones:** abrir solicitud, establecer contacto, **enviar propuesta de ajuste**, rechazar con motivo, marcar pago recibido, pedir información adicional, ver documentos autorizados.

---

### 7.8. Detalle de solicitud residencia

**Ruta:** `/residence/[residence_id]/applications/[id]`

**Contenido:**
- **Solicitud sin aceptación del reglamento (DR14, docs/06 §11.5):** las acciones que avanzan la solicitud (contactar, proponer ajuste, pago) se rechazan con el mensaje «El estudiante todavía no leyó y aceptó el reglamento…» hasta que exista la aceptación; rechazarla sigue permitido.
- Perfil estudiante y datos visibles.
- **Indicador de quién inició la solicitud** (estudiante o familiar) y a quién dirigirse en el contacto.
- Documentos autorizados.
- Resumen de solicitud y snapshot de condiciones.
- Monto de reserva requerido.
- Plazos (con cuenta regresiva).
- Historial de la solicitud (incluyendo negociación si existió).
- Cola asociada a la plaza.

**Acciones críticas:**
- **Contactar para avanzar** — genera el botón de WhatsApp pre-formateado con el número correcto (estudiante o familiar según quién inició la solicitud).
- **Enviar propuesta de ajuste** — ver 7.9.
- Marcar pago recibido.
- Rechazar (con motivo enum).
- Pedir información.
- Abrir soporte.
- Ver auditoría resumida.

**Modal obligatorio antes de "Pago recibido":** debe mostrar responsabilidades y aceptación específica de la residencia.

**DR63 (2026-11-20, `docs/00`): caminos al aceptar y pago informado.**
- Con ambas opciones activas, «Aceptar» pide elegir el camino para esa solicitud: «Cobro con medios habilitados» o «Contacto directo por WhatsApp». Con una sola, el camino queda fijo y no se pregunta.
- **«Otro» (DR66 (g)):** si el estudiante lo eligió, la solicitud ofrece ambos caminos, aunque la residencia cobre solo con medios. Muestra «Otro: coordinar forma de pago alternativa», el botón de WhatsApp (al familiar vinculado si es menor) y «Contacto directo por WhatsApp» preseleccionado.
- **Cobro con medios habilitados:** no aparece el botón de WhatsApp. Al habilitar el pago, la residencia confirma monto (precargado desde las condiciones finales) y medio (precargado con la preferencia del estudiante).
- **Contacto directo por WhatsApp:** igual que hoy.
- **Aviso «Ya pagué»:** la solicitud muestra «El estudiante avisó que pagó» con la fecha, y el comprobante si lo cargó, junto al botón «Pago recibido». El aviso no confirma nada: solo «Pago recibido» confirma.
- **«No pude realizar el pago»:** si el estudiante lo avisó (camino A), la solicitud muestra «El estudiante avisó que no pudo pagar» con su motivo, si lo dejó. La residencia elige por solicitud: «Contactar por WhatsApp» (botón al número de `contact_target`, como en el camino B) o «Cambiar medio / volver a habilitar el pago». Al elegir, el plazo de 48 horas se reinicia. Sin respuesta: aviso a las 24 horas y alerta al admin a las 72 horas. **DR66 (a):** «Volver a habilitar el pago» se puede usar como máximo 2 veces por pago; después el botón se deshabilita con «Este pago ya se volvió a habilitar 2 veces. Ahora solo lo resuelve Soporte de EstuRed. Podés contactar al estudiante por WhatsApp.». A los 7 días sin respuesta escala a todos los superadmin (aviso in-app, sin vencer nada).
- **«No recibí el pago»:** botón secundario junto a «Pago recibido». Pide un motivo de al menos 10 caracteres. Marca el pago como en disputa, avisa al estudiante y abre un caso de Soporte. A las 72 horas sin confirmar, el admin recibe una alerta (`docs/00` DR63 (j)).
- Las acciones nuevas están en `docs/07` §16.3 a §16.10.
- **Implementación (Fase 5):** `PaymentReportPanel.tsx` arriba de «Marcar pago recibido» (la acción principal sigue siendo esa). «Ya pagué»: fecha, comprobante («Ver comprobante», solo con `payments.residence`) y «No recibí el pago» con motivo y casilla de alcance de Soporte. «No pude realizar el pago»: motivo, «Contactar por WhatsApp» y «Volver a habilitar el pago» (solo el dueño). Con la disputa registrada, la pantalla lo indica y «Pago recibido» sigue disponible.
- **DR88 (2026-12-06) — Reemplaza parte de DR63 (e)/DR70.**
  - **Panel de acción arriba:** bajo el encabezado, estado, próxima acción y plazo con un botón primario grande. Perfil, documentación, datos e historial van abajo, plegables. Vale desde `contact_established` y para «Nueva» y «En revisión» (Establecer contacto y Rechazar arriba).
  - **«Marcar pago recibido» en un clic:** sin casilla, moneda ni medio. El servidor toma moneda y medio de `chosen_method` y el monto de lo congelado. Nota fija bajo el botón con las consecuencias y el texto legal. Enlace secundario: «¿Recibiste otro monto o moneda? Abrí un caso en Soporte».
  - **«Pagó: confirmá el pago»:** etiqueta de atención en la bandeja, en la lista lateral, en el contador del menú y en «Para hacer hoy». El estudiante ve «Esperando que la residencia confirme tu pago».
  - **Comprobante:** «Te recomendamos adjuntar siempre una prueba de pago» en el aviso y en la tarjeta del estudiante. Sin comprobante, la residencia ve «Pedir comprobante» (tope: 1 cada 12 h). «Ver comprobante» abre una ventana con la imagen o el PDF y un botón «Descargar».

---

### 7.9. Enviar propuesta de ajuste (pantalla nueva)

> **Reemplazado por DR87 (2026-12-06):** se elimina la propuesta de ajuste. Flujo vigente: solicitud, contacto establecido (48 h), habilitar el pago con las condiciones originales, pago recibido. La pantalla `/negotiation` de la residencia se elimina.

**Ruta:** `/residence/[residence_id]/applications/[id]/negotiation`

**Objetivo:** permitir que la residencia formalice cambios acordados por WhatsApp dentro de la plataforma.

**Advertencia obligatoria al ingresar (bloqueante, requiere click en "Entiendo"):**

> "Solo podés enviar una propuesta de ajuste por solicitud. Una vez enviada, no podés modificarla. Asegurate de haber acordado todos los detalles con el estudiante antes de continuar."

**Formulario editable (todo modificable excepto datos del estudiante):**
- Tarifa mensual (USD/ARS).
- Matrícula.
- Depósito.
- Tipo de habitación / plaza.
- Fecha de ingreso.
- Duración inicial.
- Política de ajustes.
- Monto requerido para reservar.
- Condiciones especiales / descuento (texto libre).
- Notas internas (no visibles para el estudiante).

**Vista previa antes de enviar:** comparación lado a lado condiciones originales vs. nueva propuesta, igual que la pantalla 6.6 del estudiante, para que la residencia vea exactamente lo que verá el estudiante.

**CTA final:** "Enviar propuesta definitiva" — con segunda confirmación ("¿Confirmás que esta es tu única propuesta de ajuste para esta solicitud?").

**Tras el envío:** la pantalla pasa a modo solo lectura, mostrando "Propuesta enviada — esperando respuesta del estudiante" con cuenta regresiva de 48 horas.

---

### 7.10. Reservas

**Ruta:** `/residence/[residence_id]/reservations`

Sin cambios de fondo. Contenido: estudiante, plaza, fecha de ingreso, duración inicial, estado, fee EstuRed, comprobante, no-show, cancelación, renovación.

---

### 7.11. Lista de espera

**Ruta:** `/residence/[residence_id]/waitlist`

**DR40 (2026-11-07):** resumen arriba (total, urgentes este mes, esperando respuesta); agrupada por tipo de habitación y ordenada: (a) con respuesta corriendo, (b) mes elegido ascendente (el mes en curso lleva la marca «Este mes»), (c) antigüedad (FIFO), (d) «Cuando haya lugar» al final. Cada fila muestra «Ingreso: noviembre 2026» / «Cuando haya lugar» y «Vence a fin de mes»; las entradas con mes ya terminado no se listan.

**DR41 (2026-11-07):** tablero de columnas por tipo de habitación («Cualquier tipo» al final) con contador y scroll interno por columna; dentro de cada una, sección «Avisados · esperando respuesta» (con la fecha del aviso) y sección «En espera». Casilla por fila + «seleccionar todos» del tipo + barra «Avisar a N» (tope 50, resultado parcial). Marca «Decidió esperar · fecha» si el estudiante eligió seguir esperando. Filtros por mes / «Este mes» / «Cuando haya lugar» / estado y búsqueda por nombre. En móvil: columnas con scroll horizontal con snap y barra de acción fija abajo.

---

### 7.12. Residentes

**Ruta:** `/residence/[residence_id]/residents`

Visible para toda residencia (MVP: todo gratis, D8). Sin cambios de fondo respecto al original.

**Layout (2026-11-08, solo presentación).** La lista tiene que verse sin scrollear en desktop. (1) El encabezado es una franja baja: «Agregar residente» destacado y, al lado, un botón que despliega «Invitá a tus residentes» y «Código de casa» (plegados por defecto). Los avisos que piden decisión (vínculos por revisar, plazas liberadas, residentes que buscan cambiar o avisos cerrados) van en una sola barra plegable «Pendientes de gestión» con sus conteos. (2) Las métricas y los filtros de estado son un solo control: cada tarjeta es un filtro con su número (el mismo que muestra la lista); «Renovación» no filtra, lleva a `/renewals`. (3) Cada título de columna ordena (ascendente → descendente → orden original); los valores vacíos van siempre al final. En el celular el orden se elige en un selector.

**Lista de espera (`/waitlist`, mismo criterio, 2026-11-08).** Es una tabla como la de Residentes, no un tablero por columnas: Persona, Tipo de habitación, Ingreso, En lista, Estado y acciones, con casilla por fila y una en el encabezado para elegir todas las avisables de la vista. Las métricas son los filtros de estado (Todos / En espera / Avisados / Decidieron esperar / Entran este mes) con su número; la búsqueda y el mes viajan en la URL. Cada título ordena (`?orden=` y `dir=`); sin orden: por tipo y, dentro, el orden de prioridad de DR40. Las reglas de DR40/DR41 no cambian.

**Estadías vencidas (decisión D11, 2026-10-20).** El sistema **alerta, nunca cierra solo**: avisa a la residencia (y al estudiante) **30 días antes** del fin del contrato (`expected_end_date`) y **al vencer**, con las acciones "Renovar" y "Registrar salida". Una estadía vencida sin acción queda visible con la alerta; no pasa sola a `inactive` ni libera la plaza.

**Residentes que quieren cambiar ("Quiero cambiar", DR3, 2026-10-23; `docs/04` §12bis).**
- En la lista de residentes, los que tienen un aviso abierto muestran una etiqueta destacada "Busca cambiar de residencia" con la fecha del aviso y la fecha estimada de salida (si la informó). Un filtro "Buscan cambiar" y un contador en la cabecera ("N residentes buscan cambiar") permiten anticipar la ocupación; la misma señal aparece en la tarjeta de la residencia del dashboard (§7.1) y en el detalle de renovaciones del residente (§7.13).
- **Política de salida anticipada (perfil de la residencia):** la residencia define **una sola vez** en su perfil el depósito y las cláusulas básicas de sus derechos y obligaciones sobre el depósito y la salida anticipada. Se muestra en la ficha pública antes de reservar y se precarga en el formulario "Responder".
- Al abrir el aviso, la residencia ve el mensaje del estudiante y un formulario **"Responder"** (precargado con su política): mensaje, **costos** de salida anticipada (texto y monto de referencia opcional en USD), **condiciones** (p. ej. depósito, estadía mínima, preaviso), **detalles de la salida** (fecha prevista, entrega de habitación). Se puede editar mientras el aviso esté abierto; el estudiante y su familiar son notificados. Texto fijo debajo del formulario: "Tu respuesta es informativa: EstuRed no fija ni cobra estos costos y no reemplaza el contrato con tu residente. Podés editarla mientras el aviso siga abierto." Más el texto obligatorio sobre impagos (ver `lib/stayChange/copy.ts`, `UNPAID_DISCLAIMER`): "EstuRed no se responsabiliza por mensualidades impagas, incobrables o morosos, bajo ninguna circunstancia; la residencia es responsable de cobrar lo que corresponda antes de que el estudiante se retire."
- **La salida siempre la inicia la residencia actual:** acción "Registrar salida" con fecha sugerida a partir del aviso; **no** hay cierre automático de la estadía. Al resolverse el aviso (reserva nueva confirmada), la residencia recibe "Este estudiante tiene una reserva confirmada a partir de DD/MM/AAAA en otra residencia" y registra la **salida anticipada** con: estado del depósito (**devuelto / no devuelto / sin depósito**, obligatorio), nota libre de la residencia y, si el estudiante la cargó, su nota opcional. Si no hay depósito, la residencia es responsable de cobrar lo necesario antes de que el estudiante se retire. Texto fijo: "EstuRed no se responsabiliza por mensualidades impagas, incobrables ni morosos bajo ninguna circunstancia."
- La residencia **no** ve a qué residencias consulta el estudiante ni en qué listas está. Cuando el aviso se resuelve, ve la fecha de ingreso a la nueva residencia pero no su nombre. Las residencias que **reciben** una solicitud o lista de espera de un residente en proceso de cambio ven la etiqueta "En proceso de mudanza" (sin residencia de origen ni motivo; solo el texto opcional que el estudiante escriba).
- Beneficio explicado en un bloque de ayuda: previsibilidad de ocupación, planificación de la plaza y de renovaciones.

---

**Aviso «Función Premium, hoy bonificada» y Habitaciones (2026-11-08):** el aviso (Habitaciones, Renovaciones y Residentes) es de una sola línea y se puede cerrar con una ✕; al cerrarlo no vuelve a mostrarse en ninguna de las tres pantallas (queda en el navegador). En Habitaciones el encabezado es bajo, el resumen (plazas, ocupación, vacantes, movimientos) es una sola franja compacta, las tarjetas de habitación son más chicas y cada tipo de habitación se pliega/despliega (más «Plegar todos»).

### 7.13. Renovaciones

**Ruta:** `/residence/[residence_id]/renewals`

Sin cambios de fondo, salvo aclaración de que el fee de renovación usa exactamente la misma lógica que la reserva inicial (5% simple, sin variantes).

---

### 7.14. Detalle de renovación

**Ruta:** `/residence/[residence_id]/renewals/[id]`

Sin cambios de fondo.

---

### 7.15. Comprobantes

**Ruta:** `/residence/[residence_id]/receipts`

Sin cambios de fondo. Incluye Factura C asociada visible/descargable si es relevante para la residencia (referencia, no el documento fiscal del pagador).

---

### 7.16. FAQ asistida y reglamento (actualizado — DR14, 2026-10-25)

**Ruta:** `/residence/[residence_id]/faq` (el reglamento se edita en una pestaña de esta misma pantalla; permiso `profile.edit`, `docs/05` §16bis).

**Objetivo:** reducir consultas repetidas con respuestas configuradas por la residencia y que el estudiante conozca las reglas antes de solicitar.

**Pestaña FAQ:**
- **Catálogo único de preguntas de EstuRed**, por categoría (precios, reglas, disponibilidad, convivencia, servicios, documentación, otros), con interruptor «Mostrar en mi ficha». Reemplaza la nota anterior de «catálogo fuera de alcance» (D9 se mantiene para la pregunta libre).
- Cada pregunta elegida trae la **respuesta sugerida** del catálogo; la residencia la **edita** (override) o la deja como está.
- Posibilidad de agregar preguntas personalizadas no incluidas en el catálogo.
- Listado de preguntas libres hechas por estudiantes que no obtuvieron respuesta (se moderan con `faq.manage`).

**Pestaña Reglamento:**
- Elegir **reglamento propio** (texto o archivo) o **adaptar el modelo** de EstuRed (artículos activos/inactivos y opciones multiple choice, `docs/propuestas/REGLAMENTO_MODELO_Y_FAQ.md` Parte A). Sin reglamento propio, la ficha muestra el modelo. *(DR62)* El archivo es un PDF de hasta 5 MB que se publica como versión y se descarga desde la ficha; el asistente completa los campos de cada artículo con opciones; el familiar de un menor recibe aviso para aceptar y ve la aceptación guardada.
- Vista previa de lo que verá el estudiante al solicitar.
- **Versiones:** cada publicación crea una versión nueva (con revisión del admin, supuesto); historial visible. Aviso fijo: «Los cambios rigen para solicitudes nuevas; las solicitudes que ya aceptaron una versión anterior conservan esa versión.»
- Aviso legal fijo: el modelo es orientativo, no asesoramiento legal; la residencia lo adapta a su realidad.

**Edad de residentes:** en el perfil de la residencia (`/residence/[residence_id]/profile`) se cargan edad mínima, edad máxima y el interruptor «Admitimos menores de 18 años» (con aclaración de que se pedirá el apartado para guardián); las edades alimentan el filtro de §4.4.

**Restricciones (mostradas como nota fija en la pantalla):** el sistema no inventa respuestas, no confirma disponibilidad ni precios que no estén cargados explícitamente, y no reemplaza la comunicación directa por WhatsApp.

---

### 7.17. Métricas básicas

**Ruta:** `/residence/[residence_id]/metrics`

**Métricas:** tasa de respuesta, velocidad de respuesta, solicitudes vencidas, contactos establecidos, reservas confirmadas, rechazos por falta de disponibilidad, actualización de disponibilidad, reclamos validados, **propuestas de ajuste enviadas / aceptadas** (nuevo).

**Regla:** no mostrar ranking público en MVP.

---

### 7.18. Plan freemium / Gestión Operativa (pantalla nueva)

**Ruta:** `/residence/[residence_id]/plan`

**Objetivo:** que la residencia entienda y gestione su acceso a Gestión Operativa.

**Contenido:**
- Plan actual: Perfil Verificado (gratuito) o Gestión Operativa (pago).
- Si es residencia pionera: "Acceso gratuito a Gestión Operativa hasta [fecha]."
- Comparación de funcionalidades entre ambos planes.
- Si no tiene acceso: CTA "Solicitar acceso a Gestión Operativa" (genera solicitud a admin).
- Si tiene acceso pago próximo a vencer (residencias pioneras): aviso con anticipación.

**Nota:** el precio del plan pago se define antes del lanzamiento público; en el MVP, este flujo puede mostrar "Contactanos para más información" en vez de un checkout de suscripción.

---

### 7.19. Configuración global, staff y residencias (rediseñado)

**Ruta:** `/residence/settings`

**Objetivo:** gestionar todas las residencias del owner, usuarios internos y preferencias generales.

**Secciones:**
- **Mis residencias:** listado de hasta 10 residencias con estado de cada una. Botón "Agregar residencia" si no llegó al límite.
- **Staff:** invitar staff por email, elegir sus permisos y quitar acceso, **por residencia** (§7.20, DR10/DR11). Sin selector múltiple de residencias por ahora: cada residencia tiene su propio equipo.
- Editar datos de contacto del owner.
- Configurar notificaciones.
- Configurar medios de contacto.

**Alta de nueva residencia:** `/residence/settings/new` — mismo formulario que `/register/residence`, pero accedido desde una cuenta owner ya existente.

> **Staff (DR10):** hoy el equipo se gestiona **por residencia** desde §7.20 (no existe todavía `/residence/settings` global). Un dueño de varias residencias gestiona el equipo de cada una por separado.

---

### 7.20. Equipo *(nueva, DR10)*

**Ruta:** `/residence/[residence_id]/team` — **solo dueño** (ítem "Equipo" en el menú lateral del dueño; el staff no lo ve y, si entra por la URL, ve un aviso «Esta sección es solo para el dueño de la residencia.»).

**Objetivo:** que el dueño invite a su staff por email, **elija qué puede hacer cada persona**, vea quién tiene acceso y se lo quite cuando haga falta (`docs/05` §4.7, DR11).

**Secciones:**
- **Cómo funcionan los permisos** (nota breve y fija): el dueño elige, staff por staff, qué puede hacer; todo staff activo puede ver el panel y las pantallas en solo lectura, abrir Soporte y recibir avisos; gestionar el equipo y los permisos, enviar el perfil a verificación, sumar otra residencia y el PDF son solo del dueño.
- **Miembros:** email, rol (Dueño / Staff), estado (Activo) y "desde" (fecha de alta). "Vos" marca tu fila. El dueño no tiene acciones sobre su propia fila ni sobre otro dueño. Cada **staff** tiene:
  - un panel desplegable **«Permisos (N de 9 activos)»** con los 9 casilleros agrupados («Solicitudes y pagos», «Operación del día a día», «Perfil de la residencia»), cada uno con su etiqueta y una descripción corta; **tres atajos** («Solo lectura», «Atención de solicitudes», «Operación completa») que solo rellenan los casilleros sin enviar; y el botón **«Guardar permisos»** (submit nativo, deshabilitado mientras guarda). Lo tildado se conserva ante un error; el cambio rige de inmediato y le llega al staff un aviso genérico;
  - **"Quitar acceso"** con confirmación («Va a perder el acceso a esta residencia ahora. Podés invitarlo de nuevo cuando quieras.»).
- **Invitar:** campo de email + panel desplegable **«Permisos iniciales (N de 10 activos)»** (los casilleros con los valores por defecto y los mismos atajos) + botón "Enviar invitación". Siempre rol staff; los permisos elegidos se guardan en la invitación y se aplican al aceptar. Validaciones: email válido; no invitar a quien ya es miembro activo; no duplicar una invitación pendiente; tope de 10 staff (activos + pendientes); espera de 10 minutos y tope de 5 envíos por invitación; tope de 5 envíos por hora y por residencia; no se invita si la residencia está en borrador, rechazada, suspendida o archivada. Respuesta neutra: «Le enviamos la invitación a {email}.» exista o no una cuenta con ese email; si el email no sale: «Creamos la invitación pero no pudimos enviar el email. Podés reenviarla.»
- **Invitaciones pendientes:** email, "enviada el", "vence el" (o chip "Vencida"), acciones **"Reenviar"** (token nuevo, 7 días más; si el email no sale no se cambia nada) y **"Cancelar"**.
- **Estados:** vacío ("Todavía no invitaste a nadie"), cargando, error accionable; si la actualización de base de datos de invitaciones no está aplicada, aviso claro y el formulario de invitar deshabilitado (la lista de miembros, los permisos y quitar acceso siguen funcionando); si falta solo la columna de permisos iniciales, solo se puede invitar con los permisos por defecto.

**Interfaz del staff (DR11).** El staff **no ve** la pantalla de gestión del equipo (ni el ítem del menú; si entra por la URL, un aviso). Lo que su dueño no le permite **se ve deshabilitado con la nota «Pedile este permiso al dueño.»** (botones y formularios de solicitudes, pago a la residencia, habitaciones y camas, disponibilidad, residentes, renovaciones, lista de espera, preguntas y perfil) en lugar de ocultarse; lo no delegable (Equipo, Sumar residencia, reporte PDF, enviar el perfil a verificación) sigue oculto. En el **Panel** el staff tiene un resumen discreto, colapsado, **«Tus permisos (N de 10 activos)»** con lo que puede y no puede hacer. Los controles deshabilitados son solo presentación: el servidor valida cada acción.

**Aceptar la invitación:** `/register/staff/[token]` (público). Muestra la residencia y el email invitado. Si ya hay una sesión con ese email, un botón "Aceptar y entrar al equipo"; si no, un formulario de contraseña (cuenta existente: la de siempre; cuenta nueva: elegirla y repetirla) con aceptación de términos. Enlace inválido, vencido, ya usado o cancelado: un único mensaje neutro con la indicación de pedirle al dueño una invitación nueva. Al aceptar se entra al panel de esa residencia.

**Mobile (375 px):** tarjetas apiladas en lugar de tabla, botones de ancho completo, sin desborde horizontal.

---

## 8. Admin EstuRed

Ruta base: `/admin`

---

### 8.1. Admin dashboard

**Ruta:** `/admin/dashboard`

**Cards:** residencias pendientes, solicitudes activas, **propuestas del familiar pendientes** (nuevo), **negociaciones activas/vencidas** (nuevo), reservas en proceso, fees pendientes, comprobantes fallidos, **facturas fiscales fallidas** (nuevo), casos de soporte abiertos, alertas de tarifas, disponibilidad vencida, residencias con baja respuesta, lista de espera activa, renovaciones pendientes.

---

### 8.2. Residencias

**Ruta:** `/admin/residences`

Sin cambios de fondo. Filtros: borrador, pendiente verificación, verificada, pausada, suspendida, verificación vencida.

Acciones: ver detalle, pausar, suspender, editar, ver auditoría, ver métricas, **gestionar plan freemium** (nuevo, enlaza a 8.2bis).

---

### 8.2bis. Gestión de plan freemium por residencia (pantalla nueva)

**Ruta:** `/admin/residences/[id]/plan`

**Contenido:**
- Estado actual del feature flag `has_operational_management_access`.
- Si es pionera: fecha de fin de acceso gratuito.
- Historial de cambios (otorgado por quién, cuándo, motivo).

**Acciones:**
- Otorgar acceso (con motivo: pionera_beta / compra / extensión / cortesía, y fecha límite opcional).
- Revocar acceso (con motivo obligatorio).

Toda acción queda auditada.

---

### 8.3. Verificaciones

**Ruta:** `/admin/verifications`

Sin cambios de fondo.

---

### 8.4. Ediciones de perfil

**Ruta:** `/admin/profile-edits`

Sin cambios de fondo.

---

### 8.4b. Cobros de reserva *(DR63 fase 2b)*

**Ruta:** `/admin/collection-approvals` (entrada «Cobros de reserva» en la sección Residencias del menú; tarjeta «Datos de cobro de reserva por aprobar» en el dashboard; enlace «Revisar datos de cobro» en la verificación de la residencia).

Cola de residencias con medios de cobro pendientes (`pending_details` / `pending_method_label`), la más antigua primero. El detalle muestra, por medio, lo **propuesto** y lo **vigente** lado a lado, con el CBU o alias completo (los ven solo admin, superadmin y el dueño). Acciones por medio: «Aprobar» (copia lo pendiente a lo vigente) y «Rechazar» (motivo de 10 a 300 caracteres; rigen los datos anteriores, o el medio queda «Sin datos» si nunca hubo aprobados). Ambas son condicionales por la versión que el admin vio: si el dueño editó mientras tanto, piden recargar. Se auditan con el dato enmascarado y avisan al dueño in-app, sin el dato. La verificación de la residencia no queda bloqueada por esta cola.

---

### 8.5. Tarifas y alertas

**Ruta:** `/admin/pricing`

Sin cambios de fondo.

---

### 8.6. Solicitudes

**Ruta:** `/admin/applications`

Sin cambios de fondo, salvo agregar filtro por `initiated_by` (estudiante / familiar) y estado de negociación.

---

### 8.7. Propuestas del familiar (pantalla nueva)

**Ruta:** `/admin/family-proposals`

**Objetivo:** monitorear el uso del flujo de propuestas del familiar y detectar problemas (ej. familiares que crean muchas propuestas rechazadas).

**Contenido:** listado con estado, familiar, estudiante, residencia, fecha, tiempo de respuesta del estudiante.

**Acciones:** ver detalle, intervenir en caso de disputa entre familiar y estudiante (derivar a soporte).

---

### 8.8. Negociaciones activas (pantalla nueva)

> **Reemplazado por DR87 (2026-12-06):** se elimina la propuesta de ajuste. Flujo vigente: solicitud, contacto establecido (48 h), habilitar el pago con las condiciones originales, pago recibido. Vista de solo lectura, marcada legacy.

**Ruta:** `/admin/negotiations`

**Objetivo:** detectar negociaciones trabadas o vencidas sin respuesta, y monitorear el uso general del flujo.

**Contenido:** listado con estado, residencia, solicitud, campos modificados, fecha de envío, fecha de expiración, respuesta del estudiante si existe.

**Acciones:** ver detalle completo, intervenir en solicitud asociada.

---

### 8.9. Reservas

**Ruta:** `/admin/reservations`

Sin cambios de fondo.

---

### 8.10. Pagos fee EstuRed

**Ruta:** `/admin/payments`

**Contenido:** pendientes, procesando, fallidos, vencidos, pagados, reembolsados, chargebacks. Agregar columna de **proveedor** (MercadoPago / PayU / manual) y **moneda** (ARS / USD).

**Acciones:** validar pago manual, reintentar, reembolsar, marcar chargeback, ver evidencia.

**Validar pago manual (DR8, `docs/00` §31):** el detalle muestra el **plazo** de la ventana de pago (vence en / vencido), el **pagador** (estudiante o familiar), el **cálculo del fee** (base USD × porcentaje × tipo de cambio del snapshot, en ARS y USD) y el comprobante con su acceso auditado. El botón "Marcar pagado y confirmar reserva" **solo aparece con comprobante cargado y plazo vigente**; sin comprobante hay una acción separada y excepcional, "Confirmar sin comprobante", con motivo ≥ 10 caracteres. Se carga **monto recibido + moneda** (se muestra la diferencia contra el fee esperado) y, antes de ejecutar, un paso de confirmación con las consecuencias ("Se confirma la reserva, se emite el comprobante verificable y se dispara la factura") y el checkbox "Verifiqué el pago". Si el plazo venció, la pantalla indica reabrirlo desde Actividad → Reservas.

**DR64 (2026-11-21, supuestos del agente):** el detalle suma el medio elegido y la moneda del medio. Acciones nuevas: **«No recibí el pago»** (motivo de 10 a 500 caracteres; abre un caso de Soporte `estured_fee_payment`), y para el aviso «No pude realizar el pago» **«Contactar al pagador»** y **«Reabrir el pago»**. Un fee en `pending_manual_payment` se muestra sin plazo: no vence (`docs/00` DR64 (d)). Con disputa abierta, los botones son «Marcar pagado» y «Reabrir el plazo».

**DR91 (2026-12-07, enmienda DR8):** con comprobante y sin disputa, el detalle ofrece «Recibí $X: aprobar» con confirmación. «El monto no coincide» abre el formulario completo, con el monto precargado y motivos predefinidos. El comprobante abre con un clic. `/admin/dashboard` lista primero los fees por resolver, con selección múltiple (hasta 20) y «Aprobar N pagos».

**DR80 (f), (g) (sin implementar):** con «No recibí el pago» abierto hace 48 h o más, aparece **«Dar por no pagado»**: motivo de 10 a 500 caracteres y confirmación con las consecuencias. No aparece en renovaciones, sin disputa ni con plazo vigente. **DR81 (i):** el admin recibe aviso si falla el comprobante (F-11) o si se cobra el fee sin confirmar la reserva (F-10).

---

### 8.10b. Medios de cobro del fee *(DR64 (a), supuesto del agente, implementado en B1)*

**Ruta:** `/admin/payment-settings` (existente; hoy una sola cuenta).

**Contenido:** lista del catálogo de medios (`lib/payments/paymentMethods.ts`). Por medio: interruptor «Habilitado», moneda (ARS o USD) y datos de cobro enmascarados (`maskPaymentDetails`) con «Mostrar». Botón «Importar la cuenta actual» para crear `transfer_ars` desde `payment_settings`.

**Quién edita:** solo un `superadmin`. El admin común ve la lista enmascarada. Cada cambio se audita y avisa a todos los superadmin, sin datos de cobro.

**Estados:** vacío («Todavía no hay medios habilitados. Se usa la cuenta de transferencia anterior»), guardado y error en español.

---

### 8.10bis. Revocaciones del fee — "Resolver revocación" (admin, DR6)

**Ruta:** `/admin/activity?tab=revocations` (`/admin/revocations` redirige). Contador "Revocaciones sin resolver" en el dashboard admin (con la antigüedad de la más vieja), que enlaza acá.

**Lista:** estudiante (nombre corto y quién la pidió: estudiante o familiar), residencia, monto del fee (ARS, con referencia en USD), fecha de pago, fecha de revocación, **plazo de 10 días corridos** (día N de 10, dentro o fuera de plazo, hasta qué fecha corría), antigüedad sin resolver y estado: **Pendiente / Reintegrada / Denegada**.

**Resolver (solo pendientes):** formulario con el cálculo de los 10 días a la vista, y dos acciones.
- **Reintegrar fee:** motivo obligatorio, mensaje opcional para el estudiante, medio, referencia, fecha y una **confirmación explícita** ("Confirmo que reintegré ARS X"). Aclara que el reintegro se hace por fuera de EstuRed y acá solo se registra.
- **Denegar revocación:** motivo obligatorio; si está dentro de los 10 días, además exige marcar "hay una causa justificada". Aclara que la reserva no se restaura.
- Un error de validación no borra lo escrito. Ante doble clic o resolución simultánea, la segunda falla con un mensaje claro y no cambia nada.
- Si la migración 0049 no está aplicada, la lista se ve en modo lectura con un aviso y sin formulario.

**Estados:** sin revocaciones; pendiente; reintegrada; denegada; migración pendiente.

### 8.11. Facturas fiscales (pantalla nueva)

**Ruta:** `/admin/invoices`

**Objetivo:** monitorear la emisión automática de Facturas C vía TusFacturas.app.

**Contenido:** listado de facturas emitidas, pendientes y fallidas, vinculadas al pago del fee correspondiente.

**Acciones:** reintentar emisión fallida, reemitir con motivo, descargar PDF, ver detalle del pago asociado.

---

### 8.12. Comprobantes

**Ruta:** `/admin/receipts`

Sin cambios de fondo. Acciones: generar, reemitir, anular, descargar, ver QR/código de verificación.

---

### 8.13. Usuarios

**Ruta:** `/admin/users`

Sin cambios de fondo respecto al original.

---

### 8.14. Comunidad visible

**Ruta:** `/admin/community`

Sin cambios de fondo.

---

### 8.15. Soporte y resolución de conflictos (renombrado)

**Ruta:** `/admin/support-cases`

*(Antes "Mediaciones". Renombrado para evitar implicancias legales del término "mediación" en Argentina.)*

Sin cambios de fondo en el contenido y acciones (emitir advertencia, reducir visibilidad, pausar, suspender, restaurar).

---

### 8.16. Auditoría

**Ruta:** `/admin/audit-log`

Sin cambios de fondo. Debe auditar además: propuestas del familiar, propuestas de ajuste de negociación, cambios de feature flag freemium, override de tipo de cambio.

---

### 8.17. Tipo de cambio

**Ruta:** `/admin/exchange-rate`

**Contenido:** tipo de cambio diario, **fuente: monedapi.ar (dólar blue, valor venta)**, última actualización, fallos, override manual (con motivo obligatorio), historial.

**Reglas:** actualización diaria automática; snapshot por solicitud; admin puede corregir si falla la fuente; no se recalculan solicitudes ya enviadas.

---

### 8.18. Seguimiento post-ingreso (pantalla nueva, DR14)

**Ruta:** `/admin/followups`

**Contenido:** lista de `stay_followups` con filtros (programados, enviados, respondidos, sin respuesta, revisados, cancelados), residencia, fecha de ingreso. Detalle: respuestas del estudiante (y del guardián si es menor), nota interna del admin, botón «Marcar como revisada» y casilla «Comuniqué algo a la residencia» (por Soporte).

**Reglas:** solo admin y superadmin; la residencia **no ve** esta pantalla ni sus datos (`docs/05` §16bis). Todo acceso y revisión queda auditado. EstuRed decide caso por caso si comunica algo; no hay penalización automática.

---

## 9. Pantallas transversales y modales críticos

### 9.1. Modal antes de enviar solicitud

Debe mostrar: residencia, tipo de habitación/plaza, fecha de ingreso, duración inicial, precio USD/ARS con modal de tipo de cambio referencial, matrícula, depósito, política de ajustes, fee estimado, pasos siguientes, aceptación de condiciones.

**CTA:** Enviar solicitud de reserva.

---

### 9.2. Modal antes de crear propuesta de solicitud (familiar) (nuevo)

Debe mostrar: residencia elegida, condiciones básicas, mensaje opcional para el estudiante, aclaración de que el estudiante debe aprobar antes de que la solicitud se active, y que si el familiar la inició, el contacto de la residencia será con él (no con el estudiante).

**CTA:** Enviar propuesta al estudiante.

---

### 9.3. Modal de contacto establecido para residencia

Debe mostrar: responsabilidad de la residencia, datos de solicitud, condiciones congeladas, plazo de 48 horas, aviso de que solo puede avanzar una solicitud por plaza, y a quién se dirigirá el botón de WhatsApp (estudiante o familiar).

**CTA:** Contactar para avanzar.

---

### 9.4. Modal de advertencia antes de propuesta de ajuste (nuevo)

> **Reemplazado por DR87 (2026-12-06):** se elimina la propuesta de ajuste. Flujo vigente: solicitud, contacto establecido (48 h), habilitar el pago con las condiciones originales, pago recibido. El modal se elimina.

Ver sección 7.9. Bloqueante, requiere confirmación explícita antes de habilitar el formulario.

---

### 9.5. Modal "Pago recibido"

Debe mostrar: estudiante, plaza, monto acordado sin editar y «¿En qué moneda te pagaron?» (Pesos o Dólares) (DR70 (a), solo solicitudes), la ayuda «¿Recibiste otro monto? No confirmes el pago y abrí un caso en Soporte.» con enlace que abre el caso de pago de esa solicitud en la misma pantalla (DR73; es el que frena el plazo; con un caso abierto se muestra sin la invitación a abrirlo), confirmación de que la plaza queda retenida, aviso de que falta fee EstuRed para comprobante, aceptación de responsabilidad.

**CTA:** Confirmar pago recibido.

---

### 9.6. Modal antes de pagar fee

Debe mostrar: base de cálculo (sobre condiciones finales), fee 5%, depósito excluido, matrícula incluida, selector de moneda/proveedor, monto final, no reembolso salvo excepciones, alcance de EstuRed.

**CTA:** Pagar fee y confirmar reserva.

---

### 9.7. Modal de cancelación

Debe mostrar consecuencias según estado: cancelar antes de contacto; con contacto establecido; con negociación pendiente; después de pagar a residencia; después de fee; cancelar renovación.

---

### 9.8. Modal de soporte / resolución de conflictos (renombrado)

Debe mostrar: recordatorio de términos, alcance de la intervención de EstuRed, deslinde de responsabilidad, pedido de evidencia, aviso de que EstuRed puede no intervenir si no corresponde.

---

### 9.9. Modal de tipo de cambio referencial (nuevo — reutilizable)

Aparece como tooltip o modal breve en cualquier punto donde se muestre una conversión USD → ARS.

Texto exacto (ver sección 2.8).

---

### 9.10. Modal de revocación del fee (nuevo)

Ver sección 6.9bis. Debe mostrar: consecuencias (cancelación de reserva, anulación de comprobante, reintegro del fee previa revisión del equipo — nunca automático), plazo restante, alcance limitado al fee EstuRed (lo pagado a la residencia se acuerda con ella), un único checkbox de entendimiento y confirmación explícita final.

---

## 10. Flujos principales

### Flujo A — Búsqueda y solicitud directa (estudiante)

1. Invitado entra a landing.
2. Busca residencia.
3. Abre detalle, ve información limitada, consulta FAQ.
4. Se registra para solicitar.
5. Completa perfil mínimo.
6. Revisa snapshot con modal de tipo de cambio.
7. Acepta condiciones.
8. Envía solicitud.
9. Solicitud entra en dashboard de la residencia correspondiente.

### Flujo A2 — Propuesta del familiar (nuevo)

1. Familiar vinculado explora residencias.
2. Encuentra una que le interesa para el estudiante.
3. Crea propuesta de solicitud con parámetros básicos.
4. Estudiante recibe notificación.
5. Estudiante revisa en `/students/family-proposals`.
6. Estudiante aprueba → se crea la solicitud real, con contacto dirigido al familiar.
   - O estudiante rechaza → familiar notificado, sin solicitud creada.
7. Si no responde en 48 horas → propuesta expira, familiar notificado.

### Flujo B — Solicitud a reserva confirmada (sin negociación)

1. Residencia recibe solicitud.
2. Revisa perfil/documentos autorizados.
3. Decide avanzar → "Contactar para avanzar".
4. Se genera botón de WhatsApp (al estudiante o familiar según quién inició).
5. Estado: contacto establecido, timer de 48 horas.
6. Estudiante paga a la residencia.
7. Residencia marca "Pago recibido".
8. EstuRed cobra fee (ARS o USD).
9. Se emite Factura C automáticamente.
10. Reserva confirmada, comprobante generado con QR.
11. Otras solicitudes del estudiante se cierran.

### Flujo B2 — Solicitud a reserva confirmada (con negociación) (nuevo)

> **Reemplazado por DR87 (2026-12-06):** se elimina la propuesta de ajuste. Flujo vigente: solicitud, contacto establecido (48 h), habilitar el pago con las condiciones originales, pago recibido. El flujo ya no se crea; vale el Flujo B.

1-5. Igual que Flujo B hasta "contacto establecido".
6. Residencia y estudiante/familiar conversan por WhatsApp (fuera de la plataforma) y acuerdan cambios.
7. Residencia entra a "Enviar propuesta de ajuste", ve advertencia de 1 sola vez, completa formulario, confirma.
8. Timer se reinicia a 48 horas.
9. Estudiante recibe notificación, revisa comparación en `/students/applications/[id]/negotiation`.
10. Estudiante acepta → condiciones finales actualizadas, fee recalculado sobre nuevos valores.
    - O estudiante rechaza y elige condiciones originales → continúa con snapshot original.
    - O estudiante rechaza y cierra → solicitud cancelada.
11. Si aceptó o eligió continuar: estudiante paga a la residencia según condiciones finales.
12. Continúa igual que Flujo B desde el paso 7.

### Flujo C — Segunda solicitud pausada

Sin cambios de fondo respecto al original.

### Flujo D — Plaza con múltiples interesados

Sin cambios de fondo.

### Flujo E — Lista de espera

Sin cambios de fondo.

### Flujo F — Renovación

1. Estudiante solicita renovación o residencia crea oferta directamente.
2. Residencia emite oferta formal (misma lógica de fee que reserva inicial).
3. Estudiante acepta.
4. Paga a residencia si corresponde.
5. Residencia marca "Pago recibido".
6. EstuRed cobra fee de renovación, factura emitida automáticamente.
7. Se confirma renovación.
8. Se emite Comprobante de Renovación Confirmada.

### Flujo G — Onboarding residencia

1. Residencia se registra.
2. Elige modo inicial: Perfil Verificado (o solicita Gestión Operativa, sujeto a aprobación/plan).
3. Carga perfil completo (recomendación de tarifas en USD).
4. Acepta términos.
5. Carga DNI responsable/coordinador.
6. EstuRed programa visita.
7. Se completa checklist firmado.
8. Admin aprueba.
9. Residencia queda verificada y publicada.

### Flujo H — Gestión Operativa

Sin cambios de fondo, salvo que requiere `has_operational_management_access = true`.

### Flujo I — Comunidad visible

Sin cambios de fondo.

### Flujo J — Soporte / resolución de conflictos (renombrado)

1. Usuario abre caso desde soporte.
2. Se muestra reminder de términos y alcance.
3. Usuario confirma que quiere proceder.
4. Sube evidencia.
5. Admin revisa, puede pedir más información o contactar a la otra parte.
6. Admin cierra sin acción, aplica penalización, suspende o reembolsa fee si corresponde.

### Flujo K — Multi-residencia (nuevo)

1. Owner con varias residencias entra a `/residence/dashboard`.
2. Ve todas sus residencias en scroll vertical.
3. Usa el filtro para enfocarse en una o varias.
4. Hace clic en una acción de una residencia específica → entra al contexto de esa residencia.
5. Vuelve al dashboard general con el botón de navegación.
6. Puede agregar una nueva residencia (hasta 10) desde `/residence/settings/new`.

### Flujo L — Solicitud vencida y actualización de parámetros (nuevo)

1. Solicitud no avanzó dentro de las 48 horas y vence.
2. Estudiante ve el detalle completo de la solicitud vencida.
3. Sistema muestra botón "Actualizar con mismos parámetros".
4. Al presionar, el sistema verifica disponibilidad actual y tarifa/tipo de cambio actualizados.
5. Se muestra al estudiante la comparación (tarifa anterior vs. actual) con el modal de tipo de cambio.
6. Si hay disponibilidad y el estudiante confirma: se crea una nueva solicitud con parámetros actualizados.
7. Si no hay disponibilidad: se ofrece la opción de entrar en lista de espera.

### Flujo M — "Quiero cambiar" (cambio de residencia de un estudiante alojado) (nuevo, DR3)

1. Estudiante alojado entra a *Mi residencia* (§6.16) y presiona "Quiero cambiar" (fecha estimada y mensaje opcionales).
2. Se crea el aviso `open`; la residencia actual y el familiar vinculado son notificados.
3. La residencia actual responde con costos, condiciones y detalles de salida (informativo); el estudiante y su familiar son notificados.
4. Con el aviso abierto, el estudiante busca y envía solicitudes o se anota en listas de espera de otras residencias aunque las fechas se superpongan (Flujos A y E, con el máximo de 2 solicitudes activas).
5a. Se confirma una reserva en otra residencia (Flujo B/B2): el aviso pasa a `resolved_new_reservation`, se anulan sus listas de espera (DR2) y la residencia actual registra la salida ("Registrar salida"); no hay cierre automático.
5b. El estudiante cancela el aviso, o vence a los 90 días sin confirmación: vuelve a regir DR1.

---

## 11. Estados vacíos obligatorios

### Estudiante/familiar

- Sin solicitudes.
- **Sin propuestas del familiar pendientes** (nuevo).
- Sin favoritos.
- Sin documentos.
- Sin comprobantes.
- Sin lista de espera.
- Sin renovaciones.
- Sin familiar vinculado.
- Perfil incompleto.

### Residencia

- Sin solicitudes.
- **Sin negociaciones activas** (nuevo).
- Sin habitaciones.
- Sin plazas.
- Sin residentes.
- Sin disponibilidad.
- Residencia completa.
- Sin lista de espera.
- Sin renovaciones.
- Sin comprobantes.
- Sin métricas suficientes.
- Verificación pendiente.
- **Sin FAQ configuradas** (nuevo).
- **Solo una residencia (sin mostrar filtro multi-residencia)** (nuevo).

### Admin

- Sin casos de soporte.
- Sin alertas.
- Sin verificaciones pendientes.
- Sin pagos pendientes.
- Sin comprobantes fallidos.
- **Sin propuestas del familiar** (nuevo).
- **Sin negociaciones activas** (nuevo).
- **Sin facturas fallidas** (nuevo).

---

## 12. Estados de error obligatorios

- Error al cargar residencia.
- Error al enviar solicitud.
- Error al crear propuesta del familiar (nuevo).
- Propuesta del familiar vencida (nuevo).
- Solicitud vencida.
- Solicitud pausada por otra solicitud.
- Error al enviar propuesta de ajuste — ya existe una propuesta (nuevo).
- Propuesta de ajuste vencida (nuevo).
- Plaza tomada.
- Error al cargar comprobante.
- Error al pagar fee.
- Pago rechazado.
- Fee vencido.
- Comprobante no generado.
- QR no disponible.
- **Error al emitir factura fiscal** (nuevo).
- **Revocación fuera de plazo** (nuevo).
- **Teléfono de contacto faltante al enviar solicitud** (nuevo).
- Permiso denegado.
- Documento no accesible.
- Residencia suspendida.
- Verificación vencida.
- Disponibilidad vencida.
- Tipo de cambio no disponible.
- Error de notificación.
- **Acceso a Gestión Operativa no habilitado** (nuevo).
- **Código de verificación de comprobante inválido** (nuevo).

---

## 13. Loading states obligatorios

Búsqueda; detalle de residencia; registro/login; envío de solicitud; envío de propuesta del familiar; envío de propuesta de ajuste; carga de dashboard; carga de dashboard multi-residencia; pago fee; generación de comprobante; emisión de factura fiscal; carga de documentos; actualización de disponibilidad; creación de renovación; admin tables; auditoría.

---

## 14. Responsive y mobile-first

La webapp debe ser responsive desde el MVP.

Prioridad mobile: búsqueda, detalle de residencia, solicitud, negociación (comparación de condiciones debe ser legible en mobile, apiladas verticalmente si es necesario), pago fee, comprobante, dashboard estudiante, dashboard residencia (los bloques multi-residencia se apilan verticalmente, que es el comportamiento nativo del diseño).

En mobile, los dashboards complejos deben priorizar cards y acciones principales. Tablas grandes deben convertirse en listas filtrables.

---

## 15. Reglas para Claude Code

1. No crear pantallas fuera de este documento sin justificarlo.
2. No cambiar rutas base `/students`, `/residence`, `/admin`.
3. No fusionar propuesta, solicitud, negociación, reserva, pago y comprobante.
4. No implementar Señales de Convivencia en MVP.
5. No implementar reviews funcionales en MVP.
6. No implementar app móvil nativa.
7. No crear ranking público de residencias.
8. No exponer datos sensibles.
9. No permitir acciones críticas sin confirmación y auditoría.
10. No permitir que el frontend cambie estados críticos directamente.
11. Usar server actions o endpoints seguros para toda transición.
12. Respetar estados definidos en `04_STATE_MACHINES.md`.
13. Respetar permisos definidos en `05_ROLES_AND_PERMISSIONS.md`.
14. Respetar entidades definidas en `06_DATA_MODEL.md`.
15. Respetar operaciones definidas en `07_API_SPEC.md`.
16. No permitir que la residencia envíe más de una propuesta de ajuste por solicitud (la UI debe bloquear el formulario tras el envío).
17. No permitir que el familiar envíe solicitudes directamente; siempre pasan por aprobación del estudiante.
18. Siempre mostrar el modal de tipo de cambio referencial junto a cualquier precio convertido de USD a ARS.
19. El dashboard multi-residencia nunca debe mostrar una vista agregada consolidada; solo bloques individuales en scroll.
20. No construir el chat de WhatsApp dentro de la plataforma; solo el botón con mensaje pre-formateado.
21. El enlace de revocación del fee debe estar visible en el footer de toda la plataforma (ver 2.8bis y 6.9bis).
22. Si el estudiante es menor de edad, toda la UI de contacto debe reflejar que el destinatario es el familiar vinculado.

---

## 16. Pantallas fuera del MVP

No construir todavía: Señales de Convivencia, reviews funcionales, evaluaciones estudiante↔residencia, evaluaciones entre estudiantes, tickets de mantenimiento, inventario, check-in/check-out avanzado, marketplace de servicios, ranking público, badges públicos complejos, IA avanzada/bot libre, app móvil nativa, dashboard agregado multi-residencia con métricas consolidadas.

---

## 17. Criterio de finalización UI del MVP

La UI del MVP se considera lista cuando:

- un estudiante puede buscar residencias y consultar FAQ;
- puede registrarse y completar su perfil;
- un familiar puede vincularse, crear propuestas de solicitud y el estudiante puede aprobarlas/rechazarlas;
- puede enviar solicitud directamente o vía propuesta aprobada;
- la residencia puede revisar la solicitud y establecer contacto (botón WhatsApp);
- la residencia puede enviar una propuesta de ajuste (única) y el estudiante puede aceptarla o rechazarla con comparación clara;
- el estudiante puede ver instrucciones de pago a residencia;
- la residencia puede marcar "Pago recibido";
- EstuRed puede cobrar/validar fee en ARS o USD (MercadoPago/PayU);
- se emite Factura C automáticamente;
- se puede emitir comprobante con QR verificable en `/verify/[codigo]`;
- se pueden gestionar renovaciones con la misma lógica de fee que la reserva inicial;
- se puede usar lista de espera;
- una residencia puede operar perfil, disponibilidad, habitaciones/plazas y residentes si tiene Gestión Operativa habilitada;
- un owner puede gestionar hasta 10 residencias desde un dashboard en scroll vertical con filtro, sin vista agregada;
- admin puede verificar, auditar, intervenir, gestionar feature flags freemium y gestionar casos críticos;
- no hay exposición de datos sensibles;
- todos los estados vacíos, errores y loading están contemplados.
