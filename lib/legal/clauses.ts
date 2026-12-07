/**
 * Casillas de aceptación con texto legal propio (LEG-012). Módulo puro: lo usan los formularios (cliente) para mostrar el texto y
 * `lib/legal/consentVersion.ts` (servidor) para versionarlo con hash. Si cambiás un texto, actualizá su versión en `versions.ts`.
 */

/** Nota fija bajo «Ya pagué», sin casilla (2026-12-06): tocar el botón equivale a aceptar. Se guarda como consentimiento `estured_fee_terms`. */
export const FEE_ACKNOWLEDGEMENT_LABEL =
  "Al tocar «Ya pagué» aceptás la política del fee: tenés 10 días corridos para arrepentirte desde «Botón de arrepentimiento» y EstuRed te reintegra el fee completo. Fuera de ese derecho, el fee no se reembolsa automáticamente ante una cancelación.";

/** Casilla de responsabilidad al dar de alta una residencia (`residence_responsibility`). */
export const RESIDENCE_RESPONSIBILITY_LABEL =
  "Entiendo que la residencia solo se publica tras la verificación presencial del equipo de EstuRed, y que soy responsable de la veracidad de la información que cargo, incluidos mis datos de cobro.";

/**
 * TP-07 (DR65 (e)): consentimiento del familiar responsable de un estudiante menor (se guarda como `guardian_consent`, con el
 * `user_id` del familiar y el perfil del estudiante como entidad relacionada). El nombre del estudiante lo completa la pantalla.
 */
export const GUARDIAN_CONSENT_LABEL =
  "Declaro que soy el padre, la madre o el tutor de este estudiante. Acepto los Términos y la Política de Privacidad en su nombre. Autorizo el tratamiento de sus datos para gestionar solicitudes y estadías en residencias.";

/** Permiso de WhatsApp (DR86): casilla aparte y sin tildar. Se guarda el texto literal con cada permiso. */
export const WHATSAPP_CONSENT_LABEL =
  "Quiero que EstuRed me envíe por WhatsApp avisos sobre mi registro y mi cuenta. Respondo BAJA para dejar de recibirlos.";

/** Autorización del familiar de un menor de 14 a 17 (DR86). */
export const WHATSAPP_GUARDIAN_LABEL = "Autorizo a EstuRed a enviar a mi hijo/a avisos de su cuenta por WhatsApp.";

/**
 * «Marcar pago recibido» en un clic (DR88 (f)). Es la nota fija bajo el botón y, a la vez, el texto que equivale a la confirmación:
 * el servidor guarda el consentimiento `residence_payment_received` con la versión y el hash de este texto.
 */
export const RESIDENCE_PAYMENT_RECEIVED_LABEL =
  "Al marcar el pago como recibido, confirmás que el importe ya está en tu cuenta o en tu poder, que la plaza queda retenida para el estudiante y que la información de la solicitud es correcta y vigente. Aceptás que se active el cobro del fee EstuRed. No se puede deshacer desde acá.";
