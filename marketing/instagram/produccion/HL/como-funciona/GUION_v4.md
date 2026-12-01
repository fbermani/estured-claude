# «Cómo funciona» v4: guion para aprobar

Estado: aprobado por el dueño con la voz Cande (2026-11-28). Video v4 en revisión.

## Idea

- Arranca reconociendo un problema real: elegir dónde vivir desde lejos.
- Responde con hechos de la app, nunca con adjetivos.
- Cada historia nombra un beneficio y lo muestra.
- Cuando habla de dinero, dice a quién se paga, cuándo y dónde queda registrado.
- Suma una línea para la familia que acompaña.
- Cierra respondiendo a la apertura con el lema, y una sola acción: «Sumate antes de la apertura».

## Relato por historia

| # | Voz | Frase grande en pantalla | Qué se ve |
|---|---|---|---|
| 1 | Elegir dónde vivir desde lejos no es fácil. Por eso, cada residencia se visita en persona antes de publicarse. Buscá por barrio, universidad y presupuesto, con todo a la vista. | desde lejos · visitada en persona · barrio · universidad · presupuesto | Mapa que se aleja de la ciudad, sello de visita, filtros reales |
| 2 | ¿Te gustó una? Elegí tu habitación y enviá tu solicitud de reserva. La residencia tiene 48 horas para responderte. | ¿Te gustó una? · 48 horas | Opción de habitación, botón de envío, reloj de 48 h |
| 3 | Vas a saber siempre en qué está tu solicitud. Seguís cada paso desde tu panel, y si querés, tu familia te acompaña. | siempre · cada paso · tu familia | Línea de estado del panel, aviso de respuesta, vínculo familiar |
| 4 | Cuando la residencia acepta, le pagás directo lo acordado. Y queda registrado en tu panel. | directo · registrado | Flujo Vos → La residencia, fila «Pago a la residencia · Listo» |
| 5 | Al confirmarse, recibís tu comprobante con QR, que cualquiera puede verificar. El fee EstuRed se paga solo si la residencia confirma. Elegí desde lejos, con todo a la vista. Sumate antes de la apertura. | QR · verificar · solo si confirma · desde lejos, con todo a la vista | Comprobante «Válido», escaneo del QR, logo y acción |

## Por qué cada frase

- «desde lejos no es fácil»: muchos estudiantes son de otras provincias o países. Se reconoce el problema sin dramatizar.
- «se visita en persona antes de publicarse»: es la fórmula de veracidad aprobada (`GUIONES_Y_POSTS.md` §1).
- «con todo a la vista»: es el lema de la marca.
- «Elegí desde lejos, con todo a la vista»: el cierre responde a la frase de apertura y convierte el problema en beneficio.
- «¿Te gustó una?»: el estudiante habla de igual a igual.
- «tiene 48 horas para responderte»: es un plazo real. No promete disponibilidad.
- «si querés, tu familia te acompaña»: el vínculo es voluntario y lo aprueba el estudiante.
- «le pagás directo lo acordado»: el pago inicial va a la residencia, una vez aprobada la solicitud.
- «que cualquiera puede verificar»: es lo que dice el comprobante real. Da confianza a la familia.
- «solo si la residencia confirma»: es la regla del fee, en positivo.

## Fuera del relato a propósito

- «Gratis»: el dueño pidió sacarlo de esta pieza (2026-11-27).
- «Sujeta a confirmación» en primer plano: el plazo de 48 horas y «solo si confirma» cumplen la regla en positivo.
- Montos, nombres de residencias y contadores.

## Voz

- Candidatas: Cande, Julieta y Natali (femeninas) y Franco (masculino), todas rioplatenses, de ElevenLabs, modelo v3.
- Los tiempos por palabra se sacan del audio final para sincronizar cortes y textos.

## Producción (hecho en v4)

- Voz: Cande, ElevenLabs v3. Números en letras. Cada toma se revisó transcribiéndola sin guion con Whisper medium. Se rehicieron las historias 2 y 3; la 5 combina dos tomas.
- Tiempos por palabra: `video/scripts/hl-voice-timings.py` (faster-whisper alineado al guion).
- Ritmo (lemo-opuscar, DIRECTOR): gancho en 3 s y cierre que responde a la apertura («lejos» se estira en los dos).
- Cortes a tempo (video-shotcraft, music-beat-sync): música a 110 BPM verificada con librosa. 11 de 19 cortes caen en el pulso; los demás siguen a la voz.
- Planos de video-shotcraft adaptados a 9:16: crash-zoom-punch (sello), chip-grid-single-select-blackout (filtros), pill-slot-cycle (barrio/universidad/presupuesto) y ui-to-brand-morph (tilde que pasa a logo).
- HyperFrames: «camera-scan-gate» portado a React para el visor del QR.
- Efectos: CC0 de Freesound elegidos con `sfx-source.py`, pico alineado al frame de cada acción. No se escucharon.
- No usados: three.js, Blender MCP y ClaudeAnimationBase.
