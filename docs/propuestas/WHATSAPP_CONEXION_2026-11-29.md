# WhatsApp automático: cómo conectarlo (2026-11-29)

Estado: **camino A elegido por el dueño (2026-11-30): número nuevo y exclusivo.** App creada y primera prueba hecha. Código en `staging` (2026-12-04, DR86). Faltan prueba desde `staging` y número real.
Alcance: la conexión. Los mensajes (cuáles, cuándo, por qué) se deciden después.

## 1. Recomendación

Usar la **API oficial de WhatsApp (Cloud API) directa**, con un **número nuevo y exclusivo**.

| Camino | A favor | En contra | Veredicto |
|---|---|---|---|
| A. Cloud API directa, número nuevo | Pagás solo a Meta. Control total. | Programamos envío, respuestas y bajas. El número no se usa en la app. | **Recomendado** |
| B. Proveedor intermediario (BSP) | Bandeja lista. «Coexistencia» (mismo número en la app): confirmar para Argentina con el proveedor. | Suele cobrar abono o recargo. Suma un encargado de datos. | Si necesitás chatear desde el celular |
| C. Bots sobre WhatsApp Web, extensiones o envíos masivos desde la app | Rápido | No autorizado. Riesgo alto de bloqueo. | Descartado |

## 2. Estado inicial de tu cuenta de Meta (2026-11-29)

| Elemento | Estado |
|---|---|
| Portfolio `estured.residencias` (`1504579908242494`) | Creado el 2026-11-22 |
| Página «EstuRed» e Instagram | Vinculados |
| Cuenta de WhatsApp / cuenta de mensajes | No hay |
| Apps | No hay |
| Registro de desarrollador | Parece pendiente: `developers.facebook.com/apps` lleva a la portada |
| Verificación del negocio | Sin verificar. Datos legales, dirección, teléfono y web vacíos |
| Autenticación en dos pasos | Exigida a «Nadie» |
| Personas con acceso total | 2 (tu perfil y la cuenta de Instagram) |
| Cuenta publicitaria personal `10153869134495646` | **Deshabilitada** por «actividad inusual» |
| Cuenta publicitaria «EstuRed Ads» | Activa, sin medio de pago |

El conector de Meta de este chat es de **anuncios**. En WhatsApp solo lista números vinculados a una página.
No crea cuentas, no registra números, no crea plantillas y no envía mensajes.
La app de desarrollador se crea desde Chrome.

### Conector oficial de WhatsApp (visto el 2026-11-30)

Meta publica **«WhatsApp Business Tools»**, otro conector, en beta. No está conectado todavía.

- URL: `https://mcp.facebook.com/whatsapp_business_tools`
- Hace: registrar el número, manejar plantillas, configurar webhooks, enviar pruebas, guiar pago y verificación.
- Pide antes: registro de desarrollador, app con WhatsApp (sos admin de la app) y términos de la API aceptados.
- Se agrega en Claude: Configuración > Conectores > Agregar conector personalizado.
- Permiso amplio: actúa como vos y puede enviar desde tus números. Elegí solo `estured.residencias`.
- Despliegue gradual: puede no estar disponible en tu cuenta.
- Meta lo ofrece para desarrollo y pruebas. Los envíos reales salen de nuestro código.

### App creada (2026-11-30)

- «EstuRed Mensajes», ID `1133799176228435`, portfolio `estured.residencias`, sin publicar.
- Caso de uso: «Conectarte con los clientes a través de WhatsApp».
- Términos de la plataforma y de la API de la nube: aceptados por el dueño (2026-11-30).
- Número de prueba: `+1 555 185 9544`. Envía a 5 destinatarios como máximo.
- ID del número de prueba: `1505094886021388`. ID de la cuenta de mensajes: `2664813403967801`.
- Celular del dueño cargado como destinatario. Token temporal generado en la consola, sin guardar.
- Visto en la consola: un destinatario cargado como `+54 9 11 …` figura en el envío como `54 11 15 …`.

### Primera prueba (2026-11-30)

- Plantilla de ejemplo enviada desde la consola al celular del dueño: estado **`read`** en el webhook de prueba.
- El webhook devuelve `wa_id` y `recipient_id` con `549…` (13 dígitos), distinto del `to` enviado.
- El webhook trae además `user_id` y `recipient_user_id`. Guardarlos junto al `wa_id` (revisar su documentación).
- Precio informado: `billable: true`, modelo `PMP`, categoría `utility`.
- Falta: el mismo recorrido desde `staging`, con webhook propio.

## 3. El número

- Tiene que ser tuyo y recibir SMS o llamada.
- No tiene que estar activo en WhatsApp. Si lo está, hay que borrar esa cuenta.
- No uses tu número personal ni el de contacto manual con residencias (DR20).
- Línea nueva de un operador. Mantenela activa para no perderla.
- La coexistencia exige un proveedor (Solution Partner o Tech Provider).
- Ahora solo decidís. La línea física hace falta recién en el paso 11.

## 4. Reglas para que no bloqueen el número

1. Usá solo la API oficial.
2. Pedí permiso explícito: casilla aparte, sin tildar, que nombre a EstuRed y WhatsApp.
3. Separá el permiso por tipo: avisos de la cuenta y novedades.
4. Guardá fecha, texto y versión de cada permiso.
5. Ofrecé baja fácil («BAJA») y aplicala en el momento.
6. Escribí solo a quien dio permiso. Nunca listas viejas, compradas o frías.
7. Empezá con plantillas de **utilidad**. Cualquier promoción las convierte en **marketing**.
8. Enviá cuando pasa algo (alta, pago), no en tandas masivas.
9. Dá salida a una persona: respuesta automática con `hola@estured.com` y aviso al admin.
10. Revisá la calidad del número. Si baja, frená los envíos.
11. Si Meta limita un mensaje de marketing (error 131049), no reintentes en el momento.
12. Nombre visible «EstuRed», igual que la web.

Meta no entrega hoy plantillas de marketing a números de Estados Unidos.

## 5. Límites y costo

- Cuenta nueva: **250 destinatarios únicos por 24 horas**.
- Sube a 2.000 con negocio verificado, o con 2.000 mensajes de calidad en 30 días.
- La verificación no figura como obligatoria para empezar.
- Sin confirmar: que Meta verifique un monotributo. No cuentes con el tope de 2.000.
- Meta cobra por mensaje entregado. Recibir es gratis.
- Desde el 2026-10-01: 1.000 mensajes de servicio gratis por número y por mes.
- Tarifa Argentina **sin verificar en Meta** (terceros): utilidad ≈ US$ 0,030; marketing ≈ US$ 0,071.
- Según terceros, el precio depende del país de quien recibe.
- Estimación: 1.000 avisos de utilidad a números +54 ≈ US$ 30.

## 6. Pasos

`[Vos]` = solo vos. `[Yo]` = lo hago yo, con tu OK en cada alta o cambio de cuenta.

| # | Paso | Quién |
|---|---|---|
| 1 | ~~Elegir camino y tipo de número~~ (hecho: número nuevo) | [Vos] |
| 2 | ~~Registrarte como desarrollador y aceptar los términos~~ (hecho 2026-11-30) | [Vos] |
| 3 | Exigir autenticación en dos pasos en el portfolio | [Vos], o [Yo] con OK |
| 4 | ~~Crear la app con WhatsApp y aceptar los términos de la API~~ (hecho 2026-11-30) | [Yo] crea, [Vos] aceptás |
| 5 | Agregar el conector «WhatsApp Business Tools» y autorizarlo (opcional) | [Vos] |
| 6 | ~~Autorizar tu celular como destinatario de prueba~~ (hecho 2026-11-30) | [Vos] |
| 7 | Programar envío, webhook y bajas; probar con el número de prueba de Meta | [Yo] |
| 8 | Crear el usuario del sistema | [Yo] |
| 9 | Generar el token permanente y pegarlo en Vercel | [Vos] |
| 10 | Completar datos del negocio (de `lib/legal/operator.ts`) | [Yo] |
| 11 | Conseguir la línea, registrarla, ingresar el código y cargar medio de pago | [Vos] |
| 12 | Verificar el negocio con tus documentos (en paralelo) | [Vos] |

Riesgo aparte: revisar la cuenta publicitaria personal deshabilitada. No está confirmado que afecte a WhatsApp.

## 7. Lo que se programa

- `lib/whatsapp/`: envío desde el servidor. Sin configuración, degrada sin romper (DR67 (a)).
- Webhook con firma verificada: entregas, lecturas, respuestas, bajas, calidad y plantillas.
- Registro de cada mensaje y su estado.
- Interruptor para apagar todos los envíos.
- Tests con proveedor falso. `staging` usa el número de prueba.
- Variables (nunca en el repo): token, ID del número, ID de la cuenta, secreto de la app, token del webhook.
- Resolver antes: URL del webhook para `staging` y producción, y que `staging` la reciba.
- Guardar el `wa_id` que devuelve la API, para todos los países.
- Argentina: además, probar el número con y sin el 9.

**Pendiente de leer antes del diseño:** Meta anunció (2026-10-21) que retira los mensajes de marketing de la Cloud API.
Pide pasar a la Marketing Messages API antes de octubre de 2027. Solo vi el título. Afecta las «novedades» de DR67 (a).

**Fase terminada cuando:** `staging` envía una plantilla a tu celular y recibe «entregado» por webhook.

## 8. Antes de enviar a personas reales

- El preregistro no pide teléfono (DR67, bloque B).
- Pedirlo en formato internacional (E.164): hay estudiantes y familias de otros países.
- **Pendiente del dueño:** quién recibe WhatsApp si el estudiante es menor (14 a 17).
- Términos §24 dice que WhatsApp no es un canal.
- Actualizar Términos, Privacidad (Meta como encargado), `docs/21` y versión de consentimiento.
- El mail de bienvenida ya promete avisos por WhatsApp.
- A quien se registró sin teléfono, avisar por mail.
- El teléfono del alta de residencias no trae permiso para mensajes automáticos.

## Fuentes

- [Conector WhatsApp Business Tools](https://developers.facebook.com/documentation/mcp/whatsapp-business-tools-mcp)
- [Conectar un cliente](https://developers.facebook.com/documentation/mcp/connect-an-mcp-client)
- [Primeros pasos](https://developers.facebook.com/docs/whatsapp/cloud-api/get-started)
- [Límites](https://developers.facebook.com/docs/whatsapp/messaging-limits)
- [Precios](https://developers.facebook.com/docs/whatsapp/pricing)
- [Números](https://developers.facebook.com/docs/whatsapp/cloud-api/phone-numbers)
- [Coexistencia](https://developers.facebook.com/docs/whatsapp/embedded-signup/custom-flows/onboarding-business-app-users)
- [Política de mensajes](https://whatsappbusiness.com/es-la/policy/)
- [Categorías de plantillas](https://developers.facebook.com/docs/whatsapp/message-templates/guidelines)
- Tarifa Argentina (terceros): [SleekFlow](https://help.sleekflow.io/en_US/whatsapp/pricing)
