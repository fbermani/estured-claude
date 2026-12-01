# «Costos» v2: borrador de guion

Estado: guion corregido por el dueño (2026-11-29). Storyboard v2 aprobado por el dueño (2026-11-29), con la voz nueva de 3.2. Video aprobado por el dueño (2026-11-29, muestra 1) y archivado en `publicar/05-HL-costos/`. Portada (signo $) aprobada el mismo día.
Modelo de tono y formato: `../como-funciona/GUION_v5.md`. Fuente: `HISTORIAS_DESTACADAS.md` §4.

## Tono de voz

- Voz Santo, tono de la toma A de «Cómo funciona»: calma, segura, sin euforia.
- Sin la palabra «fee» en la voz. En pantalla, «Fee EstuRed»; nunca «comisión».
- Sin montos, plazos ni contadores: una destacada dura meses.
- Sin «si la residencia te acepta»: la residencia acepta la solicitud, no a la persona.

## Relato

| # | Voz | Texto en pantalla | Qué se ve |
|---|---|---|---|
| 1.1 | ¿Buscar y enviar tu solicitud de reserva tiene costo? | ¿Tiene costo? | Tipografía. Sticker cuestionario: Sí / No (correcta: No) |
| 1.2 | No. ¡Sumarte y enviar tu solicitud es gratis! | Gratis | Buscador con filtros y botón «Enviar solicitud» (K03 → K08) |
| 2.1 | Una vez que la residencia acepta tu solicitud, hacés el pago inicial para reservar. | A la residencia, directo | Fila «A la residencia» de «Qué pagás y a quién» |
| 2.2 | Puede ser el primer mes, la matrícula o el depósito: lo define cada residencia. | lo define cada residencia | «Pago inicial para reservar» en la ficha |
| 2.3 | Le pagás por los medios que indica la residencia, e informás el pago. | informás el pago | Medios de cobro y botón «Ya pagué» |
| 3.1 | A EstuRed le pagás solo si tu reserva se confirma. | Solo si se confirma | Fila «A EstuRed: fee» de «Qué pagás y a quién» |
| 3.2 | Es solo el 5% de tu estadía inicial, para elegir desde lejos con seguridad y confianza. | desde lejos, con seguridad y confianza | Rótulo chico «Fee EstuRed · 5% de tu estadía inicial» y lo que incluye |
| 3.3 | Lo podés pagar vos o tu familiar vinculado. | vos o tu familiar | Pantalla del fee con elección de pagador |
| 4.1 | Los precios están en dólares, y los ves también en pesos. | USD y pesos | Tarifa en USD con «≈ $» debajo |
| 5.1 | Antes de enviar tu solicitud, ya sabés qué pagás, a quién, cuándo y cómo. Todo claro. | Todo claro | Tarjeta «Qué pagás y a quién» completa; tilde que pasa a logo |
| 6.1 | Sumate antes de la apertura y enterate primero. | Sumate antes de la apertura | Logo y acción. Sticker link `/preregistro`: «Sumate gratis» |

Historias: 1 = gancho, 2 = residencia, 3 = EstuRed, 4 = moneda, 5 = cierre, 6 = acción de preapertura. Unos 45 s.

## Cambios del storyboard v2 (2026-11-29)

- 1.2: búsqueda real de escritorio en movimiento, con «Buscar · Sumarte · Enviar».
- 2.3: primero los medios de cobro reales del formulario (Residencia Norte), después «Ya pagué».
- 3.2: el 5% va chico; resalta lo que incluye. Voz aprobada: «Es solo el 5% de tu estadía inicial, para elegir desde lejos con seguridad y confianza.»
- «Qué pagás y a quién» de celular sale de 2.1, 3.1 y 5.1. Entran la línea de estado, el panel de solicitud y los importes estimados (escritorio).
- Alternancia: escritorio en 1.1, 1.2, 2.1, 2.2, 2.3a, 3.1, 5.1; celular en 2.3b y 4.1.

## Producción (muestra 1, 2026-11-29)

- Voz: Santo, ElevenLabs v4, una toma por historia. Etiquetas: [calm, matter-of-fact] en la pregunta, [warm, confident] en el resto. «5%» se dice «cinco por ciento».
- Revisión: transcripción a ciegas con Whisper medium. Las palabras coinciden. Whisper escribe «esta red», «súmate» o «sabes»; con las tomas aprobadas de «Cómo funciona» hace lo mismo. Falta que el dueño escuche la marca (3.1) y el voseo.
- Tiempos por palabra: `video/src/hl/voz-costos.json` (faster-whisper alineado al guion, 129/129 palabras).
- Música: receta de «Cómo funciona» (110 BPM), pista continua cortada por historia (`video/public/hl/musica/costos-*.wav`). Cortes al pulso.
- Mezcla: -14,4 LUFS el completo; cada historia entre -13,3 y -14,8 LUFS, picos de -1 dB.
- Movimiento: sin tramos quietos (`video/scripts/hl-quietos.py`), igual que «Cómo funciona» v5.3.
- Textos que se adelantan a la voz para quedar en pantalla antes del corte: 1.1, 2.3a, 3.1 y 5.1.
- Scripts de esta pieza: `storyboard/costos-timings.py`, `costos-music.py`, `render.cjs` (render por API: la CLI falla en esta máquina) y `stills.cjs`.
- Texto de 3.2 en el orden de la voz: «desde lejos, con seguridad y confianza».
- Sin marcadores de sticker: el cuestionario (1) y el link (6) se agregan en Instagram, en el lugar libre.
- Salida: `HL-costos-1.mp4` a `HL-costos-6.mp4`, `HL-costos-seguida.mp4` (50,2 s) y su versión liviana. Sin commitear.

## Historia 6 separada

- Las historias 1 a 5 no dependen de la preapertura. Duran después de la apertura.
- La historia 6 es la única con «antes de la apertura». Al abrir, se reemplaza solo esa.
- En Remotion, el cierre va como composición propia (`HL-costos-6`), con su texto como parámetro.
- La versión seguida se vuelve a renderizar con el cierre nuevo, sin rehacer el resto.

## Comprobado en la app

- 1.1: `/search` es pública, sin registro (`app/(public)/search`).
- 1.2: «Enviás la solicitud (gratis)», DR25 (`docs/00`). La ficha dice «Sujeta a confirmación de la residencia» (`RequestPanel.tsx`).
- 2.1: «Pago inicial para reservar» (`InitialPaymentBreakdown.tsx`). Pago fuera de EstuRed (`docs/00` §11).
- 2.2: modos primer mes (por defecto), matrícula, depósito y monto fijo en USD (`docs/00` §31, DR18 y punto A).
- 2.3: medios de cobro en la ficha (DR63; `FichaView.tsx`, `collectionOffer`). Botón «Ya pagué» (`PaymentReportPanel.tsx`). Sin promesa de garantía (DR63 g).
- 2.3, staging: Residencia Norte tiene MercadoPago, Transferencia en pesos y Ualá. Se ven en el formulario, «Cómo te van a cobrar la reserva» (`ApplyForm.tsx`).
- 3.2: «verificadas en persona» habilitado desde 2026-11-01. QR verificable en `/verify`. «Soporte», nunca «mediación».
- 3.1: línea pedida, textual. La app dice «Solo se abona si la residencia confirma la reserva» (`InitialPaymentBreakdown.tsx`).
- 3.1, orden real (`docs/04` §7): la residencia marca «Pago recibido», después se paga el fee. Pagar el fee confirma la reserva.
- 3.2: 5% de la estadía inicial (`docs/00` §12). El detalle de matrícula y depósito queda en la web.
- 3.3: el familiar vinculado puede ser el pagador designado (DR4; `app/students/applications/[id]/fee/page.tsx`).
- 4.1: tarifas en USD, pesos como referencia (§13.1). Dólar blue venta de monedapi.ar (`lib/exchange/provider.ts`).
- 5.1, «qué» y «a quién»: el desglose aparece en la previa del formulario (`InitialPaymentBreakdown.tsx`).
- 5.1, «cuándo»: el orden de pasos está en la ficha (DR25). La fecha límite exacta aparece cuando la residencia habilita el pago.
- 5.1, «cómo»: los medios de cobro se ven en la ficha con sesión de estudiante (`FichaView.tsx`). Si la residencia no los cargó, la app dice que te contacta.
- 6.1: cierre aprobado en «Cómo funciona» v5.

## Fuera a propósito

- «Sin depósito» y «con la matrícula si la hay»: el dueño los saca (2026-11-29). Viven en la web.
- Cotización fija: confusa para público de otros países. Vive en la web (`ExchangeRateNote`).
- Revocación y reintegro del fee: textos legales con revisión pendiente (DR6).
- Plazos de 48 h y montos: prohibidos en destacadas (§1 de `HISTORIAS_DESTACADAS.md`).
- Medios de pago del fee: hoy solo transferencia manual; DR64 sin código.
