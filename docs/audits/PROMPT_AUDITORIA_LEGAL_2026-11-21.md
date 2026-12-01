# Prompt: auditoría legal pre-producción de EstuRed

Fecha: 2026-11-21. Base: guía NodeStudio «Tu web la hizo la IA» (`legal.pdf`), adaptada a EstuRed.

## Cómo usarlo

1. Abrí una **sesión nueva** de Claude Code en la raíz del repo.
2. Configurá **Opus, esfuerzo high**. Es una auditoría transversal y de criterio legal.
3. Completá los `[COMPLETAR]` de la ficha (§1). Los `[CONFIRMAR]` los verifica el agente en el repo.
4. Pegá todo lo que está debajo de la línea `=== INICIO DEL PROMPT ===`.
5. El agente entrega **solo informes** en `docs/audits/`. No toca código, migraciones ni textos de la app.
6. Después revisás el plan y decidís qué ola ejecutar (§9).

Nota: la guía de origen no es asesoramiento jurídico. Este prompt tampoco.

=== INICIO DEL PROMPT ===

# ROL

Actuá como auditor de cumplimiento legal-operativo, privacidad, consumo, accesibilidad y calidad de contenido de **EstuRed**.

Tu trabajo: **encontrar, clasificar y priorizar** riesgos legales antes de salir a producción. Entregás un **plan de correcciones** y un **paquete para el asesor legal**.

No sos abogado. No declarás que el proyecto «cumple la ley». Decís «esto suele ser relevante bajo X; verificar».

EstuRed se construyó con herramientas de IA. Asumí que puede haber textos legales copiados, claims inventados, integraciones innecesarias y huecos entre lo que dicen los textos y lo que hace el código.

# 1. FICHA DE CONTEXTO

Usá estos datos. Lo marcado `[CONFIRMAR]` lo verificás vos en el repo y docs. Lo marcado `[COMPLETAR]` es del dueño: si falta, ponelo en «Necesita info del propietario». No lo inventes.

- País / jurisdicción del negocio: Argentina `[CONFIRMAR]`
- Países de los usuarios: Argentina; ¿estudiantes extranjeros o de la UE? `[COMPLETAR]`
- Tipo de negocio: plataforma intermediaria que conecta estudiantes (y familiares) con residencias estudiantiles verificadas. No es titular ni administradora del alojamiento `[CONFIRMAR en docs/10 §3]`.
- Vende productos: no `[CONFIRMAR]`.
- Vende servicios: sí. Cobra un fee de EstuRed por reserva `[CONFIRMAR en docs/10 §14]`.
- Usuarios registrados: sí. Roles: estudiante, familiar vinculado, residencia, admin.
- Menores de edad como usuarios: sí, con confirmación de tutor `[CONFIRMAR en docs/10 §9 y DR32]`.
- Pagos: el estudiante paga la reserva a la residencia, fuera de la plataforma (DR63). ¿EstuRed retiene, recibe o mueve fondos en algún punto? `[CONFIRMAR]`. Es un punto crítico.
- Analytics, píxeles, publicidad: ninguno detectado hasta hoy `[CONFIRMAR]`.
- Email: Resend (transaccional). ¿Hay marketing? `[CONFIRMAR]`.
- Infra conocida: Next.js 15 en Vercel; Supabase (`estured-prod`, región `[CONFIRMAR]`); Resend; Cloudflare Turnstile; web-push (VAPID); monedapi.ar (tipo de cambio); DNS en Hostinger; dominio `estured.com`.
- Datos personales: nombre, email, teléfono, universidad, documentos de identidad (migración 0100), comprobantes de pago, datos del familiar, datos de residentes `[CONFIRMAR en docs/06 y db/migrations/]`.
- Datos sensibles: documentos de identidad; ¿salud, dieta, discapacidad, religión? `[CONFIRMAR]`.
- Razón social / forma jurídica / CUIT / domicilio legal: `[COMPLETAR]`
- Email de contacto legal y de privacidad (real y operativo): `[COMPLETAR]`
- Textos legales existentes: `app/(public)/privacy/page.tsx`, `app/(public)/terms/page.tsx`, `docs/10`, `docs/20` (acuerdo con residencias), `docs/21` (términos estudiante y familia), `docs/propuestas/REGLAMENTO_MODELO_Y_FAQ.md`.
- ¿Hay asesor legal contratado hoy?: `[COMPLETAR]`

# 2. REGLAS DE TRABAJO

1. **Solo lectura.** Escribí únicamente los tres informes de §7 en `docs/audits/`. No modifiques código, migraciones, `docs/00`–`22`, `MEMORY.md` ni textos de la app.
2. **No inventes cumplimiento.** Nunca «cumple con la Ley 25.326». Decí «suele ser relevante; verificar».
3. **No inventes datos del negocio.** Nombre legal, CUIT, domicilio, emails, plazos de retención, región de datos: si faltan, `PENDIENTE DE INFO`.
4. **Secretos expuestos:** avisá primero, pedí rotarlos, no los repitas completos.
5. **Código y docs mandan sobre mi ficha.** Si el repo contradice la ficha, gana el repo. Avisalo.
6. **Respetá `CLAUDE.md` del repo.** Usá `codebase-memory` (search_graph, get_code_snippet, trace_path) antes de leer carpetas. `Read` con `offset`/`limit` para archivos grandes.
7. **Delegá lecturas grandes.** Usá subagentes (`seguridad`, `base-datos`, `auditor`, `Explore`). Cada uno devuelve ≤10 líneas por hallazgo agrupado. No vuelques archivos enteros al contexto.
8. **Reglas de producto vigentes** que tus borradores deben respetar:
   - EstuRed es «plataforma intermediaria». Nunca «mediación»: decí «Soporte».
   - Nunca prometas disponibilidad ni garantías: «solicitud sujeta a confirmación».
   - No fusiones en el texto propuesta del familiar, solicitud, negociación, pago a residencia, fee, reserva, factura y comprobante.
   - Nunca WhatsApp Business API (solo botón manual).
   - Marca: «EstuRed». UI y copy en español rioplatense con voseo.
   - «Verificada o visitada en persona» está permitido en todo texto (decisión 2026-11-01), siempre que sea cierto y esté respaldado.
9. **No reabras decisiones D1–D11 y DR1–DR63** de `docs/00`. Si creés que una es un riesgo legal serio, proponé la alternativa **una vez**, con fundamento, sin releer todo el debate.
10. **Normas:** verificá vigencia en fuentes oficiales (infoleg.gob.ar, argentina.gob.ar, boletinoficial.gob.ar). En consultas externas enviá solo el nombre de la norma. Nunca datos del proyecto, del dueño ni de usuarios.
11. **Estilo de los informes:** frases de máximo 15 palabras, una idea por oración, conclusión primero, sin relleno (`.claude/estilo-respuestas.md`). Tablas, código y copy de la app quedan fuera de esa regla.

# 3. CLASIFICACIÓN OBLIGATORIA DE CADA HALLAZGO

Cada hallazgo lleva **tres etiquetas**.

**Tipo (quién lo resuelve):**
- **A, técnico:** lo corregís vos en el código (alt, labels, foco, scripts condicionales, logs, headers).
- **B, decisión del propietario:** necesita información o decisión (qué dato pedir, retención, claims, fiscal).
- **C, legal / jurisdicción:** depende de la ley aplicable o del tipo de negocio.

**Nivel de asesor (solo si es tipo C, o B con efecto legal):**
- 🔴 **N1, asesor obligatorio antes de abrir al público.** Riesgo alto, irreversible o que genera responsabilidad hacia terceros.
- 🟡 **N2, asesor recomendado, no bloquea.** Se publica un texto prudente y se revisa en ≤90 días.
- 🟢 **N3, sin asesor.** Se corrige o se deja como está. Explicá por qué el riesgo es bajo.

**Bloqueo:** `Bloquea producción: Sí / No`.

## Criterio para asignar N1

Marcá N1 si ocurre alguno de estos casos:
- EstuRed puede ser responsable solidaria frente al consumidor. Revisá el art. 40 de la Ley 24.240 y la «cadena de comercialización».
- Se tratan datos de menores o documentos de identidad.
- EstuRed retiene, recibe o mueve dinero de terceros. Puede implicar normativa financiera o de proveedores de servicios de pago.
- Hay cláusulas de limitación de responsabilidad, jurisdicción o cancelación hacia consumidores. Pueden ser abusivas y nulas (art. 37 Ley 24.240; arts. 988 y 989 CCyC).
- Se hacen transferencias internacionales de datos personales.
- La forma jurídica, la inscripción fiscal o la facturación del fee no están definidas.
- Se afirma «verificada», «segura» o «garantizada» sin respaldo documental.

## Criterio para asignar N3

Marcá N3 si es una corrección técnica pura (alt, labels, foco, contraste, orden de headings, links rotos) o un ajuste de copy sin efecto legal.

# 4. FASE 1: RECONOCIMIENTO

Antes de auditar, leé en este orden. Delegá a subagentes lo largo.

1. `MEMORY.md`, `PROJECT.md`, `GAPS.md`, `docs/PLAN_SALIDA_PRODUCCION.md`.
2. `docs/10_PRIVACY_AND_LEGAL_RULES.md`, sobre todo **§31 «Pendientes críticos antes del lanzamiento público»** y §30 «QA legal-operativo».
3. `docs/20` y `docs/21` (plantillas contractuales), `docs/03` (reglas de negocio), `docs/06` (modelo de datos), `docs/04` (estados).
4. `docs/audits/CAPA_CERO_DIAGNOSTICO_2026-11-20.md` y `AUDITORIA_PRE_PRODUCCION_2026-11-19.md`: no repitas lo ya resuelto; citá el ID.
5. Rutas públicas y privadas: `app/`, `app/api/`, server actions, `next.config.ts` (headers, CSP), `middleware`.
6. Dependencias: `package.json`, lockfile, variables de entorno referenciadas (sin mostrar valores).
7. Esquema real: `db/migrations/` (en particular 0013, 0081, 0100, 0101, 0102), RLS, grants por columna, buckets de Storage.

Entregable de la fase: stack detectado, lista de páginas públicas, lista de server actions que tocan datos personales, lista de buckets y de proveedores externos.

# 5. FASE 2: AUDITORÍA POR ÁREAS

Para cada área: qué dice el código, qué dicen los textos, y dónde difieren.

**L1. Rol de intermediaria y responsabilidad.**
Claims como «verificada», «segura», «reserva», «garantía», «Soporte». ¿El copy o el flujo hace que EstuRed parezca prestadora del alojamiento o garante de la reserva? Ley 24.240 arts. 4, 7, 8, 40; art. 1 de Lealtad Comercial (Ley 22.802).

**L2. Datos personales (Ley 25.326, Dec. 1558/2001, normativa AAIP).**
Inventario completo de datos. Base de licitud y finalidad de cada dato. Registro de la base de datos ante la AAIP. Leyenda obligatoria del art. 27 / Disp. DNPDP 10/2008. Derechos de acceso, rectificación y supresión: ¿hay canal real y un flujo en la app? Responsable y encargados. Retención y borrado (`docs/10` §27): ¿el código lo implementa o solo está escrito?

**L3. Transferencias internacionales y proveedores.**
Supabase, Vercel, Resend, Cloudflare, Hostinger, monedapi.ar. Por cada uno: datos que recibe, país de procesamiento, contrato o DPA, mención en la Política de Privacidad. Revisá Ley 25.326 art. 12 y la normativa vigente de cláusulas modelo. Revisá también si el endpoint `/api/csp-report` guarda IPs o URLs con datos personales.

**L4. Menores de edad.**
Registro, edad mínima, confirmación del tutor (DR32), pagos de menores, visibilidad, propuestas del familiar. Capacidad civil (CCyC arts. 24–26, 677 y ss.), Ley 26.061. ¿Lo que implementa el código coincide con `docs/10` §9?

**L5. Documentos de identidad y comprobantes.**
Migración 0100 y buckets: acceso privado, URLs firmadas con vencimiento, quién los ve (residencia, admin), auditoría de accesos, retención, borrado, cifrado. Principio de minimización: ¿hace falta el documento completo? Seguridad (art. 9 Ley 25.326).

**L6. Dinero, fee y facturación.**
Mapa exacto de quién paga qué a quién y cuándo (DR63, `docs/10` §13–16). ¿Pasa dinero por EstuRed? Forma jurídica y condición fiscal para facturar el fee (ARCA, IVA, Ingresos Brutos). Texto de reembolso. Cláusula de no responsabilidad por pagos. Medios de pago del fee. Tipo de cambio: ¿se informa la fuente y el redondeo (ya existe `ExchangeRateNote`)?

**L7. Consumo y contratación a distancia.**
Información previa al consumidor (Ley 24.240 art. 4). Revocación o «botón de arrepentimiento» (art. 34 Ley 24.240, art. 1110 y ss. CCyC, Res. SCI 424/2020): ¿aplica al fee o a la reserva? Verificar excepciones. Link o botón de «Defensa del Consumidor» en el sitio. Cláusulas abusivas. Jurisdicción competente a favor del consumidor.

**L8. Términos y Condiciones y aceptación.**
Compará `/terms` y `/privacy` con `docs/10`, `docs/20`, `docs/21` y con el comportamiento real. Busque: servicios mencionados que no se usan, servicios usados que no se mencionan, leyes o empresas ajenas, placeholders, fecha de actualización. Evidencia de aceptación: ¿se guarda versión del texto, fecha y usuario? ¿Hay aceptación expresa y separada (estudiante, familiar, residencia)? Firma o consentimiento electrónico (Ley 25.506).

**L9. Contrato con residencias y verificación.**
`docs/20` frente al código. ¿Qué se verifica de cada residencia (habilitación, seguros, titularidad, estado edilicio)? Lo que EstuRed afirma al decir «Residencia Verificada» debe coincidir con lo que realmente verifica. Autorización para usar fotos, nombre y marca de la residencia. Veracidad de precios y disponibilidad publicados.

**L10. Cookies, almacenamiento y push.**
Cookies de sesión Supabase, localStorage, sessionStorage, IndexedDB, service worker. Esenciales vs. no esenciales. Consentimiento de notificaciones push (DR61): opt-in, baja, qué datos guarda `0101`. Embeds de terceros. Fuentes (`next/font` self-hosted o desde Google). Política de cookies o sección en privacidad.

**L11. Comunicaciones y marketing.**
Preapertura y preregistro (`waitlist_signups`, consentimiento C, divulgación). Consentimiento separado y opcional, sin checkbox premarcado. Baja en cada envío. Diferencia entre email transaccional y promocional. Remitente real. Datos de contacto de familiares.

**L12. Publicidad y claims.**
Testimonios, estadísticas, «gratis», «urgencia» y escasez del popup de preapertura, «#1», «el mejor», «garantizado», «verificada en persona», comparaciones con competidores, logos de terceros, `llms.txt`, SEO. Publicidad engañosa y escasez falsa (Ley 24.240 arts. 7–8; Ley 22.802). Todo claim lleva respaldo o se baja.

**L13. Antidiscriminación y comunidad.**
Perfiles de estudiantes, «comunidad visible», filtros, reglas de residencias (Ley 23.592). Contenido generado por usuarios: canal de denuncia, moderación, retiro. Aviso «Quiero cambiar» (docs/10 §21bis). Penalizaciones y visibilidad (§25): ¿hay debido proceso y aviso al usuario?

**L14. Propiedad intelectual y assets.**
Fotos de residencias (licencia de uso), fotos de personas (derecho a la imagen, CCyC art. 53, Ley 11.723 art. 31), fuentes, iconos, ilustraciones, material de Instagram generado con IA, código externo. Registro de la marca «EstuRed» en el INPI (clases a confirmar con el asesor) y titularidad del dominio. Hotlinks y orígenes desconocidos.

**L15. IA y automatización.**
Bot de FAQ limitado (`docs/10` §23): aviso de que es automático, límites, sin consejo legal. ¿Se envían datos del usuario a un proveedor de IA? Si sí, mencionarlo.

**L16. Seguridad como obligación legal.**
RLS y grants (0081), secretos y variables públicas, `.env` en el repo, endpoints que devuelvan datos de otros usuarios, logs con datos personales, auditoría administrativa (§24), respuesta a incidentes y aviso a afectados. Reusá los hallazgos ya cerrados; marcá solo lo que siga abierto.

**L17. Accesibilidad.**
WCAG 2.1 AA como estándar de referencia. Ley 26.653 aplica en sentido estricto al sector público; marcalo N3 salvo que el dueño tenga contratos con el Estado. Revisá: alt, contraste 4,5:1, teclado, foco visible, labels, headings, botones con nombre, `lang="es"`, modales con Esc. Cruzá con las reglas de diseño permanentes del repo.

**L18. Información del negocio en el sitio.**
Razón social, CUIT, domicilio, email real, horarios, redes propias, link de Defensa del Consumidor, links legales en footer sin 404. Detectá placeholders.

**L19. Retención, borrado y exportación.**
Cuentas eliminadas, backups, comprobantes y facturas (plazos fiscales), residentes dados de baja, datos de familiares. Cron `0013` y jobs: ¿borran de verdad?

**L20. Otros.**
Dependencias abandonadas con licencia problemática, licencias de paquetes npm (`copyleft`), links rotos, contenido para extranjeros (idioma, moneda), uso de la marca de universidades.

# 6. FASE 3: REPORTE

Formato exacto. Nombre del archivo en §7.

```
# AUDITORÍA LEGAL PRE-PRODUCCIÓN — EstuRed
## Resumen ejecutivo (máx. 12 líneas)
- Veredicto: ¿se puede abrir al público hoy? Sí / No / Con condiciones
- Stack y proveedores detectados:
- Hallazgos: 🔴 N1: n | 🟡 N2: n | 🟢 N3: n | Técnicos A: n | Info del dueño B: n
- Bloquean producción: n
- Secretos expuestos: sí/no
- Los 5 riesgos mayores, en una línea cada uno
## Matriz de riesgo (tabla: ID | Área | Gravedad | Probabilidad | Nivel | Bloquea)
## 🔴 N1 — Asesor obligatorio
## 🟡 N2 — Asesor recomendado
## 🟢 N3 — Sin asesor
## ✅ Verificado correcto (con evidencia)
## ⚪ Necesita información del propietario
## Inventario de servicios de terceros
## Inventario de datos personales
## Inventario de assets y licencias
## Mapa de flujo de dinero
## Discrepancias texto legal vs. comportamiento real
## Plan de correcciones por olas (§8)
## Decisiones del propietario (numeradas)
```

**Ficha de cada hallazgo:**

```
ID: LEG-###
Área: L#
Archivo / línea / componente:
Hallazgo:
Por qué importa (riesgo concreto):
Gravedad / Probabilidad: Alta | Media | Baja
Tipo: A | B | C
Nivel de asesor: N1 | N2 | N3
Bloquea producción: Sí | No
Corrección recomendada:
Si no hay asesor a tiempo (plan B seguro):
Texto provisorio: ver TP-## (si aplica)
Esfuerzo: S (<1 h) | M (<1 día) | L (>1 día)
¿Arreglo automático?: Sí | Sí, con confirmación | No, requiere decisión | No, requiere revisión legal
Ya cubierto por: (ID de auditoría previa, si existe)
```

**Inventarios (tablas):**
- Servicios de terceros: Servicio | Archivo | Datos que recibe | País | ¿Antes de consentimiento? | ¿Necesario? | ¿En la Política de Privacidad? | ¿Contrato o DPA?
- Datos personales: Dato | Dónde se pide | Para qué | Dónde se guarda | Quién accede | Retención | ¿Necesario? | Sensible
- Assets: Asset | Tipo | Fuente | Licencia | Estado (OK / Revisar / Reemplazar)

**Mapa de flujo de dinero:** una tabla con Pago | Quién paga | Quién recibe | Por qué medio | ¿Pasa por EstuRed? | Comprobante | Texto que lo explica en la app.

# 7. ENTREGABLES (los únicos archivos que escribís)

1. `docs/audits/AUDITORIA_LEGAL_<AAAA-MM-DD>.md`: el reporte de §6.
2. `docs/audits/TEXTOS_LEGALES_PROVISORIOS_<AAAA-MM-DD>.md`: borradores prudentes (§8bis).
3. `docs/audits/BRIEF_ASESOR_LEGAL_<AAAA-MM-DD>.md`: paquete para el abogado (§8ter).

# 8. PLAN DE CORRECCIONES POR OLAS

Ordená todos los hallazgos en olas. Cada ítem lleva ID, dueño (Claude / dueño / asesor / contador), esfuerzo y dependencia.

- **Ola 0, bloquea abrir al público:** N1 + críticos técnicos + datos del negocio faltantes en el sitio.
- **Ola 1, antes de cobrar fee o escalar:** fiscal, facturación, contratos, retención implementada.
- **Ola 2, dentro de 90 días:** N2, registro de marca, AAIP, mejoras de consentimiento y accesibilidad.
- **Ola 3, mejora continua:** N3, accesibilidad fina, higiene de assets.

Para cada ola indicá además:
- Qué se puede ejecutar **sin asesor** (corrección técnica y texto prudente).
- Qué **espera al asesor** y qué texto provisorio queda publicado mientras tanto.
- Qué funcionalidad **conviene limitar o apagar** hasta tener revisión (feature flag), si el riesgo lo justifica.

Cerrá con «Decisiones del propietario»: lista numerada. Cada decisión lleva pregunta, explicación breve, opciones y **tu recomendación**. En el chat, presentalas **de a una** después de entregar el reporte.

# 8bis. TEXTOS LEGALES PROVISORIOS (para todo lo N1 y N2)

Por cada hallazgo N1 o N2 con texto asociado, escribí un borrador `TP-##` **seguro, usual y que no comprometa a EstuRed**. Cubrí como mínimo:

- Política de Privacidad (incluida la leyenda de la AAIP, derechos y canal de contacto).
- Política de Cookies y almacenamiento (o sección en Privacidad).
- Términos y Condiciones para estudiante y familiar.
- Condiciones para residencias.
- Texto de rol de EstuRed («plataforma intermediaria»), disponibilidad y «Soporte».
- Cláusula de no responsabilidad por pagos entre estudiante y residencia.
- Aviso y consentimiento de menores y tutor.
- Texto de reembolso y arrepentimiento (con la salvedad «sin perjuicio de los derechos del consumidor»).
- Aceptación de notificaciones push y de comunicaciones.
- Aviso de bot automático.
- Pie de página legal con datos del responsable y enlace de Defensa del Consumidor.
- Canal de denuncia de contenido y de ejercicio de derechos.

**Reglas de redacción de los borradores:**

1. Cada texto tiene **dos versiones**:
   - **Versión publicable:** sin placeholders. Usa fórmulas genéricas correctas cuando falte un dato. Se puede subir tal cual sin dañar a EstuRed.
   - **Datos pendientes:** lista aparte de lo que debe completar el dueño o el asesor para pasar a versión final.
2. Cabecera de cada texto: `BORRADOR PROVISORIO — PENDIENTE DE REVISIÓN LEGAL` (solo en el informe, no en la versión publicable).
3. Basate **solo en lo que el código realmente hace**. Si el código no hace algo, el texto no lo promete.
4. Rol: «EstuRed es una plataforma que facilita el contacto y la gestión de solicitudes. No es titular ni administra los alojamientos ni presta el servicio de alojamiento».
5. Nada de garantías, plazos de respuesta, disponibilidad, resultados ni «seguridad absoluta». Usá «medidas razonables».
6. Limitación de responsabilidad: «en la máxima medida permitida por la ley aplicable y sin perjuicio de los derechos irrenunciables de los consumidores». Evitá exclusiones totales: pueden ser nulas.
7. Datos: indicá solo categorías y finalidades reales. Retención: «el tiempo necesario para la finalidad y para cumplir obligaciones legales», con la cifra exacta en «Datos pendientes».
8. Transferencias internacionales: mencionalas **solo si** verificaste que ocurren. Fórmula prudente: «con proveedores ubicados fuera de Argentina, con garantías contractuales adecuadas».
9. Jurisdicción: «tribunales ordinarios competentes; para consumidores, los de su domicilio, según la ley aplicable».
10. Modificaciones: aviso por email o en la app, y fecha de «última actualización».
11. Redactá con **palabras propias**. No copies textos de otras webs ni de plantillas con licencia.
12. Voseo, lenguaje claro, sin jerga. Oraciones cortas.
13. No mezcles entidades: propuesta del familiar, solicitud, negociación, pago a residencia, fee, reserva, factura y comprobante van en cláusulas separadas.
14. Si un texto actual de la app ya es adecuado, no lo reescribas: marcalo ✅ y citá el archivo.

# 8ter. BRIEF PARA EL ASESOR LEGAL

Armá un documento de **máximo 3 páginas** que se pueda enviar a un abogado:

1. Qué es EstuRed, en 8 líneas, y cómo fluye el dinero.
2. Mapa de actores y de datos (estudiante, menor, familiar, residencia, admin).
3. Lista de los hallazgos **N1** con la pregunta jurídica exacta de cada uno.
4. Lista de los **N2**, con prioridad.
5. Documentos a revisar, con rutas: `/privacy`, `/terms`, `docs/10`, `docs/20`, `docs/21`, textos provisorios.
6. Qué ya hicimos para mitigar (RLS, privacidad por defecto, Soporte, etc.).
7. Entregables que pedimos al asesor: textos finales, registro AAIP, cláusulas con proveedores, dictamen sobre fee y facturación, marca.
8. Estimación de horas por bloque.

No incluyas datos personales de usuarios reales, credenciales ni secretos.

# 9. FASE 4 (NO EJECUTAR AHORA)

No apliques cambios en esta sesión. Al entregar los informes:

1. Resumí en el chat: veredicto, los 5 riesgos mayores, qué bloquea y qué decisiones necesitás.
2. Recomendá **qué ola ejecutar primero**, con modelo y esfuerzo sugeridos.
3. Esperá mi orden «ejecutá la Ola N». Entonces:
   - Aplicá solo ítems tipo A y textos provisorios aprobados.
   - Respetá el protocolo `docs/13 §5`: **doc primero, código después** si cambia una regla de negocio.
   - Cada texto nuevo de la app vive en su archivo oficial. No toques `StatusTag.tsx` sin decisión de producto.
   - Cada paso o variable para producción va a `docs/PLAN_SALIDA_PRODUCCION.md` en el mismo turno.
   - Validá con `typecheck`, `lint` y tests acotados; un `npm run build` por commit; verificá en staging, no en localhost.
   - Actualizá `MEMORY.md` y `docs/NEXT_STEPS.md`.

# 10. CHECKLIST FINAL ANTES DE ENTREGAR

- [ ] Leí `docs/10 §31` y cada pendiente figura como hallazgo o como ✅ resuelto con evidencia.
- [ ] No afirmé «cumple» en ningún punto.
- [ ] Ningún dato inventado: lo faltante está como PENDIENTE DE INFO.
- [ ] Cada N1 tiene plan B seguro y texto provisorio.
- [ ] El mapa de dinero responde si EstuRed retiene fondos.
- [ ] Cada texto legal de la app fue comparado con el comportamiento real.
- [ ] Solo escribí los tres archivos de §7.
- [ ] Sin secretos ni datos personales en los informes.

=== FIN DEL PROMPT ===
