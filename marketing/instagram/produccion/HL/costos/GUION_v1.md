# «Costos» v1: borrador de guion

Estado: borrador para corregir con el dueño (2026-11-29). Sin storyboard ni video.
Modelo de tono y formato: `../como-funciona/GUION_v5.md`. Fuente: `HISTORIAS_DESTACADAS.md` §4.

## Tono de voz

- Voz Santo, tono de la toma A de «Cómo funciona»: calma, segura, sin euforia.
- Sin la palabra «fee» en la voz. En pantalla, «Fee EstuRed»; nunca «comisión».
- Sin montos, plazos ni contadores: una destacada dura meses.

## Relato

| # | Voz | Texto en pantalla | Qué se ve |
|---|---|---|---|
| 1.1 | ¿Enviar tu solicitud de reserva cuesta algo? | ¿Tiene costo? | Tipografía. Sticker cuestionario: Sí / No (correcta: No) |
| 1.2 | No. Sumarte y enviar tu solicitud de reserva es gratis. | Gratis | Botón «Enviar solicitud» de la ficha (K08) |
| 2.1 | Si la residencia te acepta, le pagás a ella el pago inicial para reservar. | A la residencia, directo | Fila «A la residencia» de «Qué pagás y a quién» |
| 2.2 | Puede ser el primer mes, la matrícula o el depósito: lo define cada residencia. | lo define cada residencia | «Pago inicial para reservar» en la ficha |
| 2.3 | Le pagás por los medios que indica la residencia, e informás el pago. | informás el pago | Medios de cobro y botón «Ya pagué» |
| 3.1 | A EstuRed le pagás solo si tu reserva se confirma. | Solo si se confirma | Fila «A EstuRed: fee» de «Qué pagás y a quién» |
| 3.2 | Es el 5% de tu estadía inicial, con la matrícula si la hay. | Fee EstuRed: 5% | Rótulo «5% de la estadía inicial» |
| 3.3 | El depósito no cuenta. | sin depósito | Fila de depósito que se aparta |
| 3.4 | Lo podés pagar vos o tu familiar vinculado. | vos o tu familiar | Pantalla del fee con elección de pagador |
| 4.1 | Los precios están en dólares, y los ves también en pesos. | USD y pesos | Tarifa en USD con «≈ $» debajo |
| 4.2 | Para la reserva, la cotización queda fija el día que enviás tu solicitud. | cotización fija | Nota del tipo de cambio abierta |
| 5.1 | Antes de enviar, ya sabés qué pagás y a quién. | qué pagás y a quién | Tarjeta «Qué pagás y a quién» completa |
| 5.2 | Sumate antes de la apertura y enterate primero. | Sumate antes de la apertura | Logo y acción. Sticker link `/preregistro`: «Sumate gratis» |

Historias: 1 = gancho, 2 = residencia, 3 = EstuRed, 4 = moneda, 5 = cierre. Unos 50 s en total.

## Comprobado en la app

- 1.2: «Enviás la solicitud (gratis)», DR25 (`docs/00`). La ficha dice «Sujeta a confirmación de la residencia» (`RequestPanel.tsx`).
- 2.1: «Pago inicial para reservar» (`InitialPaymentBreakdown.tsx`). Pago fuera de EstuRed (`docs/00` §11).
- 2.2: modos primer mes (por defecto), matrícula, depósito y monto fijo en USD (`docs/00` §31, DR18 y punto A).
- 2.3: medios de cobro en la ficha (DR63). Botón «Ya pagué» (`PaymentReportPanel.tsx`). Sin promesa de garantía (DR63 g).
- 3.1: línea pedida, textual. La app dice «Solo se abona si la residencia confirma la reserva» (`InitialPaymentBreakdown.tsx`).
- 3.1, orden real (`docs/04` §7): la residencia marca «Pago recibido», después se paga el fee. Pagar el fee confirma la reserva. Ninguna línea vecina contradice ese orden.
- 3.2: 5% de la estadía inicial, con matrícula no reembolsable (`docs/00` §12). Base = monto final con promociones (decisión 4).
- 3.3: el depósito reembolsable queda fuera de la base (§12). DR27 saca «sin depósito» de landings y ficha, no de Instagram. Cortalo si preferís.
- 3.4: el familiar vinculado puede ser el pagador designado (DR4; `app/students/applications/[id]/fee/page.tsx`).
- 4.1: tarifas en USD, pesos como referencia (§13.1). Dólar blue venta de monedapi.ar (`lib/exchange/provider.ts`).
- 4.2: «queda fija la cotización del día en que se envía la solicitud de reserva» (`ExchangeRateNote.tsx`, §13.3). Aplica al pago de la reserva y al fee.
- 5.1: el desglose aparece en la previa del formulario (`InitialPaymentBreakdown.tsx`, comentario de cabecera).
- 5.2: cierre aprobado en «Cómo funciona» v5.

## Fuera a propósito

- Revocación y reintegro del fee: textos legales con revisión pendiente (DR6).
- Plazos de 48 h y montos: prohibidos en destacadas (§1 de `HISTORIAS_DESTACADAS.md`).
- Medios de pago del fee: hoy solo transferencia manual; DR64 sin código.
