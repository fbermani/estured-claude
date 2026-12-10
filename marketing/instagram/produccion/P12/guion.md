# P12: reservar con respaldo (carrusel para familias y estudiantes)

Estado: guion v3 aprobado (2026-12-02). Storyboard aprobado con fondos alternados (ver §6). Cambia el enfoque: de «información de pagos» a «por qué reservar con EstuRed y no por fuera». Diapositivas y render listos (2026-12-02): `diapositivas.html`, `export/01–06.png`, `hoja-revision.png`. Aprobado y archivado en `publicar/18-P12-pagos/`.
Fuente de datos: `HL/costos/GUION_v2.md` («Comprobado en la app»). Todo lo que se afirma existe en la app.
Plantilla: carrusel naranja (`plantillas/carrusel/`). Etiqueta (E2): «Para estudiantes y familias».
Grilla: fila 2. Se publica antes que P5 y P4.
Capturas: K03, K08, K09, K10 con residencia `-demo` y montos difuminados.

## Idea de venta

Quien reserva por fuera paga con un chat y una transferencia. Nadie lo respalda.
Quien reserva con EstuRed tiene residencia verificada en persona, pago registrado, comprobante con QR y Soporte.
El fee de 5% es el precio de ese respaldo. Se paga solo si la reserva se confirma.
Tono: seguro y cercano. Sin atacar a las residencias ni a nadie. «Por fuera» describe, no acusa.

## Reglas heredadas de «Costos»

- «Fee EstuRed», nunca «comisión». Sin montos, plazos ni contadores.
- Sin «seña», «sin depósito» ni «con matrícula si la hay».
- «La residencia acepta tu solicitud», nunca «si te acepta».
- Sin «reserva garantizada» ni promesas de disponibilidad. «Soporte», nunca «mediación».
- «Comprobante» no va en titulares (DR15); sí en chips y apoyo.
- Sin «de tu estadía inicial» (el dueño lo sacó, 2026-12-02).
- «Creá tu cuenta y sumate ya» en la diapositiva final. «Antes de la apertura» solo en el post.

## 1. Carrusel (6 diapositivas)

| # | Titular | Apoyo y chips | Visual |
|---|---|---|---|
| 1 | Reservar por fuera o con EstuRed: ¿qué cambia? | Para estudiantes y familias · Deslizá → | Dos caminos que salen de un mismo punto: uno con signo de pregunta, otro con tilde |
| 2 | Por fuera, tu reserva es un chat y una transferencia | Sin registro del pago. Sin nadie que te respalde. Chips: Sin registro · Sin respaldo | Burbujas de chat genéricas y una transferencia, sin marcas ni nombres reales |
| 3 | Con EstuRed, la residencia está verificada en persona | Enviar tu solicitud es gratis. Chips: Verificada en persona · Solicitud gratis | K03 → K08: buscador y ficha con sello de verificada |
| 4 | Tu pago queda registrado de los dos lados | Pagás a la residencia, informás «Ya pagué» y ella marca «Pago recibido». Chips: Ya pagué · Pago recibido | Botón «Ya pagué» y el aviso de pago recibido (K09) |
| 5 | Cuando se confirma, EstuRed te respalda | Comprobante con QR verificable y Soporte. Fee EstuRed del 5%, solo si tu reserva se confirma. Chips: Comprobante con QR · Soporte · Solo si se confirma | Comprobante con QR (K10, montos difuminados) |
| 6 | Reservá con respaldo. Sumate a EstuRed | Tu familiar vinculado también puede acompañarte. Link en la bio · Creá tu cuenta y sumate ya | Logo, con dos columnas «Por fuera» y «Con EstuRed» tildadas |

## 2. Qué cambió respecto de la v2

| Cambio | Motivo |
|---|---|
| Sale «Antes de mandar una seña, mirá esto» | En EstuRed no se manda una seña; sonaba a pagar por fuera. |
| Sale «primer mes, matrícula o depósito» | El dueño pidió sacarlo. Lo define cada residencia. |
| Sale «de tu estadía inicial» | El dueño lo pidió. El fee queda como «5%». |
| Sale la diapositiva 6 de pagador y moneda | Peso bajo. Familiar vinculado pasa a la 6. Pesos quedan para la web. |
| El fee ya no es información, es el precio del respaldo | Venta: el 5% se explica por lo que recibís. |
| Entra el contraste «por fuera / con EstuRed» | Es la razón para elegir la plataforma. |

## 3. Texto del post

> Reservar por fuera es un chat y una transferencia.
> Reservar con EstuRed es otra cosa.
> La residencia está verificada en persona.
> Tu pago queda registrado de los dos lados.
> Si tu reserva se confirma, tenés comprobante con QR y Soporte.
> Enviar tu solicitud es gratis. Al fee de 5% lo pagás solo si se confirma.
> Reservá con respaldo. Sumate antes de la apertura desde el link en la bio.
>
> #EstuRed #EstudiarEnBuenosAires #MudarseABuenosAires #ResidenciaEstudiantil

Ubicación al publicar: «Buenos Aires, Argentina». UTM del link en historias: `utm_content=p12`.

## 4. Texto alternativo

1. Portada de EstuRed para estudiantes y familias: «Reservar por fuera o con EstuRed: ¿qué cambia?». Dos caminos desde un mismo punto.
2. «Por fuera, tu reserva es un chat y una transferencia». Burbujas de chat y una transferencia, sin registro ni respaldo.
3. «Con EstuRed, la residencia está verificada en persona». Buscador y ficha de una residencia con sello de verificada. Enviar la solicitud es gratis.
4. «Tu pago queda registrado de los dos lados». Botón «Ya pagué» y aviso de pago recibido.
5. «Cuando se confirma, EstuRed te respalda». Comprobante con QR verificable y Soporte. Fee EstuRed del 5%, solo si se confirma.
6. «Reservá con respaldo. Sumate a EstuRed». Dos columnas, «Por fuera» y «Con EstuRed». Creá tu cuenta y sumate ya.

## 5. Comprobado (veracidad línea por línea)

| # | Línea | Fuente |
|---|---|---|
| 2 | Por fuera no hay registro ni respaldo de EstuRed | Descripción de lo que EstuRed no cubre; sin acusar a terceros |
| 3 | Verificada en persona | Costos 3.2: habilitado desde 2026-11-01 |
| 3 | Solicitud gratis | Costos 1.2: DR25 «Enviás la solicitud (gratis)» |
| 4 | Pagás a la residencia, «Ya pagué», «Pago recibido» | Costos 2.1 y 2.3: DR63, `PaymentReportPanel.tsx`; `docs/03` §3.6 |
| 5 | Comprobante con QR verificable | Costos 3.2: QR en `/verify` |
| 5 | Soporte | Costos 3.2; nunca «mediación» |
| 5 | Fee del 5%, solo si se confirma | Costos 3.1 y 3.2: `docs/00` §12 |
| 6 | Familiar vinculado puede acompañarte | Costos 3.3: DR4 (puede pagar el fee). Verificar si «acompañar» sobrepasa lo que la app permite |

## 6. Storyboard (aprobado 2026-12-02)

Archivo: `storyboard/storyboard.png`. Se reduce el naranja: solo portada y cierre.

| # | Fondo | Captura |
|---|---|---|
| 1 | Naranja | Ilustración |
| 2 | Tinta | Ilustración |
| 3 | Crema | K05 + recorte de K08-solicitud-2 |
| 4 | Crema | `storyboard/nuevas/k09b-ya-pague-celular.png` y `k09c-pago-recibido-celular.png` (nuevas, staging) |
| 5 | Verde oscuro | Recortes de K10 completa (encabezado y QR) |
| 6 | Naranja | Tabla «Por fuera / Con EstuRed» |

Las capturas nuevas salen de una solicitud de Camila en Norte (demo) puesta en `residence_payment_pending` y restaurada después a `expired_no_student_payment`.

## 7. Pendiente

1. ~~Diapositivas y render~~ (hecho). Revisar con el dueño.
2. Sin difuminado: los recortes elegidos no muestran montos ni alias.
3. ~~Archivar~~ (hecho).
