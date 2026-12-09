/**
 * Modelos conceptuales del dominio EstuRed — ciclo fundacional.
 *
 * Subconjunto de lectura pública del modelo completo definido en
 * docs/06_DATA_MODEL.md y docs/04_STATE_MACHINES.md. Los estados usan
 * los nombres oficiales de esos documentos; no inventar strings libres.
 *
 * En próximos ciclos estos tipos se reemplazan/derivan de los tipos
 * generados desde Supabase.
 */

/** Modo de residencia según el modelo freemium (docs/00 §6). */
export type ResidenceMode = "perfil_verificado" | "gestion_operativa";

/** Estado de verificación (subconjunto público de docs/04). */
export type VerificationStatus = "verified_active" | "pending_verification";

/**
 * Modo de comunicación de disponibilidad (docs/00 §8, docs/08 §4.5).
 * - real_by_place: Gestión Operativa — "Disponibilidad asegurada".
 * - by_room_type_to_confirm: Perfil Verificado — "Disponibilidad informada".
 * - full: residencia completa — habilita lista de espera.
 * - not_updated: sin actualización — consulta / lista de espera.
 */
export type AvailabilityMode =
  | "real_by_place"
  | "by_room_type_to_confirm"
  | "full"
  | "not_updated"
  // Solo por tipo de habitación (docs/04 §10.2): bloquean la solicitud.
  | "paused_by_residence"
  | "paused_by_admin";

export type RoomTypeName =
  | "Individual"
  | "Doble"
  | "Triple"
  | "Cuádruple"
  | "Compartida";

export interface RoomTypeOffer {
  type: RoomTypeName;
  /** USD comparable: si la residencia anuncia en pesos (DR89), es el equivalente redondeado a 5 con el dólar blue del día. */
  priceUsd: number;
  /** Tarifa en pesos redondeada a 500 (siempre presente en residencias que anuncian en pesos; opcional en las de USD). */
  priceArs?: number;
  available: boolean;
  /** Solo cuando el tipo se ofrece en varios géneros (disponibilidad por género, migración 0075): una oferta por género. */
  gender?: "mixto" | "solo_mujeres" | "solo_hombres";
}

export interface Residence {
  slug: string;
  name: string;
  zone: string; // barrio de CABA
  city: "CABA";
  mode: ResidenceMode;
  verificationStatus: VerificationStatus;
  availabilityMode: AvailabilityMode;
  published: boolean;
  priceFromUsd: number;
  /** DR89: moneda en que la residencia anuncia su tarifa. Ausente = USD. */
  rateCurrency?: "USD" | "ARS";
  /** DR89: «desde» en pesos redondeado a 500; solo si la residencia anuncia en pesos (la fuente de verdad). */
  priceFromArs?: number;
  /** DR89: precio de lista en pesos (solo con promoción vigente y tarifa en pesos). */
  priceFromListArs?: number;
  /** DR89: ajuste por IPC (solo tarifas en pesos): periodicidad (`adjustment_policy`) y fecha ISO del próximo ajuste. */
  adjustmentPolicy?: string | null;
  rateNextAdjustmentOn?: string | null;
  /** DR92: índice de ajuste (`ipc` | `icl`); ausente = IPC. */
  rateAdjustmentIndex?: string | null;
  /** Promoción vigente en el tipo más barato (DR18 t4): tarifa de lista («antes») y %. Sin promoción no existen. */
  priceFromListUsd?: number;
  promotionPercent?: number;
  matriculaUsd: number | null;
  depositoUsd: number | null;
  roomTypes: RoomTypeOffer[];
  services: string[];
  /** Áreas comunes que declaró la residencia (filtro de /search, DR18). */
  commonAreas?: string[];
  highlightedRules: string[];
  /**
   * Universidades cercanas — eje de comunicación confirmado por el dueño
   * (ciclo 2). Solo copy/mock por ahora; el filtro por universidad no es
   * parte del MVP (docs/08 §4.4 filtra por zona/barrio).
   */
  nearUniversities: string[];
  /** Las 3 sedes más cercanas, solo para la tarjeta del catálogo (la ficha lista todas). */
  cardUniversities?: string[];
  idealFor: string;
  description: string;
  photos: string[]; // URLs que rotan en la tarjeta: destacadas o primeras 5 (DR18)
  hasWaitlist: boolean;
  /** Badge de la card cuando no hay tipos disponibles (K01); `null`/ausente = sin badge. */
  availabilityHint?: "waitlist" | "not_updated" | null;
  /** Residentes actuales visibles (comunidad) — opcional, lo llena el catálogo real. */
  residentsCount?: number;
  /** Plazas declaradas (habitaciones activas × plazas por habitación; DR18). Ausente si no hay habitaciones cargadas. */
  capacityPlaces?: number;
  /** Edad de residentes (DR14, migración 0052): ausentes si la migración no está aplicada. */
  minResidentAge?: number;
  maxResidentAge?: number | null;
  acceptsMinors?: boolean;
  /** Coordenada aproximada pública (migración 0042); null/ausente si la residencia no la cargó. */
  latitude?: number | null;
  longitude?: number | null;
  /** Política de género derivada de los tipos de habitación; ausente si ningún tipo la declara. */
  genderPolicy?: "mixto" | "solo_mujeres" | "solo_hombres";
  /** Todos los valores distintos declarados por sus tipos de habitación (puede haber varios). */
  genderPolicies?: Array<"mixto" | "solo_mujeres" | "solo_hombres">;
}

/**
 * Estado del pago a la residencia (`external_residence_payments.status`, docs/04 §6 y docs/06 §4.6).
 * DR63 (e): `student_reported_paid` es el estado de «Ya pagué» (migración 0102). `student_reference_uploaded` queda para filas anteriores.
 */
export type ExternalResidencePaymentStatus =
  | "not_required_yet"
  | "pending"
  | "student_reference_uploaded"
  | "student_reported_paid"
  | "reported_received_by_residence"
  | "expired"
  | "disputed";
