/**
 * Versiones de los textos legales publicados (LEG-012). Módulo puro: lo usan páginas, pie y acciones del servidor.
 * Al cambiar un texto: actualizá su `version` (fecha ISO del cambio) y su `updatedLabel`. El hash del texto se calcula en
 * `lib/legal/consentVersion.ts` (solo servidor) y se guarda junto con la versión en cada consentimiento.
 */
export const LEGAL_DOCUMENTS = {
  terms: { version: "2026-12-06", updatedLabel: "6 de diciembre de 2026", title: "Términos y condiciones" },
  privacy: { version: "2026-12-04", updatedLabel: "4 de diciembre de 2026", title: "Política de privacidad" },
  /**
   * DR80 (n): sección 11 nueva. `effectiveForExisting`: desde cuándo rige para las residencias ya registradas (aviso Q10 por email con
   * 15 días de anticipación; supuesto reversible). Si cambia la fecha, cambia el texto y el hash: actualizá también `version`.
   */
  residence_terms: {
    version: "2026-12-06",
    updatedLabel: "6 de diciembre de 2026",
    title: "Condiciones para residencias",
    effectiveForExisting: "2026-12-18",
    effectiveForExistingLabel: "18 de diciembre de 2026",
  },
  /** Nota bajo «Ya pagué» (`lib/legal/clauses.ts`). */
  estured_fee_terms: { version: "2026-12-06", updatedLabel: "6 de diciembre de 2026", title: "Política del fee" },
  /** Casilla de responsabilidad de la residencia (`lib/legal/clauses.ts`). */
  residence_responsibility: { version: "2026-11-22", updatedLabel: "22 de noviembre de 2026", title: "Responsabilidad de la residencia" },
  /** Consentimiento del familiar de un menor (`lib/legal/clauses.ts`, DR65 (e)). */
  guardian_consent: { version: "2026-11-25", updatedLabel: "25 de noviembre de 2026", title: "Consentimiento del familiar responsable" },
  /** Confirmación de «Marcar pago recibido» en un clic (`lib/legal/clauses.ts`, DR88). */
  residence_payment_received: { version: "2026-12-06", updatedLabel: "6 de diciembre de 2026", title: "Confirmación de pago recibido" },
  /** Casilla de avisos por WhatsApp y autorización del familiar (DR86). */
  whatsapp_notices: { version: "2026-12-04", updatedLabel: "4 de diciembre de 2026", title: "Avisos por WhatsApp" },
  whatsapp_guardian: { version: "2026-12-04", updatedLabel: "4 de diciembre de 2026", title: "Autorización de avisos por WhatsApp" },
} as const;

/**
 * Versión de los consentimientos que no tienen un texto propio en este módulo (casillas que viven en su formulario, como
 * `student_visibility`). Reemplaza al viejo «v0.1-borrador». Pendiente: mover esos textos acá para
 * versionarlos con hash.
 */
export const DATED_CONSENT_VERSION = "2026-11-22";

export type LegalDocumentKey = keyof typeof LEGAL_DOCUMENTS;

/**
 * Términos y Privacidad de la preapertura (`components/preapertura/legal/LegalPreapertura.tsx`). Su `version` es la que se guarda en
 * cada consentimiento de la preapertura (`PREAPERTURA_CONSENT_VERSION`). Reemplaza a «v0.1-borrador-preapertura» desde el
 * 2026-11-26: número de registro, sin el rótulo «Ejemplo» y retiro «desde tu perfil». 2026-11-27: Privacidad nombra a Meta.
 * 2026-11-28: las cookies de Meta también segmentan y muestran anuncios; cómo desactivarlo y «Cambiar cookies».
 * 2026-11-29: se retira la opción C (las residencias no ven la búsqueda, DR78).
 * 2026-12-04: avisos opcionales por WhatsApp y Meta como proveedor (DR86).
 * Al cambiar ese texto, actualizá ambos campos.
 */
export const PREAPERTURA_LEGAL = { version: "2026-12-04", updatedLabel: "4 de diciembre de 2026" } as const;

/** Fecha más reciente entre los textos publicados (la que muestra el pie). Se deriva: no puede quedar desfasada. */
export const LEGAL_TEXTS_UPDATED_LABEL: string = [...Object.values(LEGAL_DOCUMENTS), PREAPERTURA_LEGAL].reduce<{
  version: string;
  updatedLabel: string;
}>((newest, doc) => (doc.version > newest.version ? doc : newest), PREAPERTURA_LEGAL).updatedLabel;
