import { paymentMethodInfo, paymentMethodLabel } from "@/lib/payments/paymentMethods";
import type { ReservationPaymentCurrency } from "@/lib/reservations/agreedReservationAmount";

/**
 * Moneda y medio de «Marcar pago recibido» en un clic (DR88 (c) a (e)). Módulo PURO: lo usa el servidor para decidir y la
 * pantalla de la residencia para mostrar lo mismo en la nota fija.
 *
 * Moneda por medio: pesos para transferencia en pesos, MercadoPago, Belo, Prex, Ualá y Brubank; dólares para transferencia en dólares,
 * PayPal y Airtm. En los medios ambiguos (efectivo, Western Union, Otro) y en el contacto directo (sin medio elegido) rige la
 * moneda del monto acordado: pesos si el snapshot trae un monto de reserva en pesos explícito; si no, dólares (supuesto DR88).
 */
const ARS_METHODS = new Set(["transfer_ars", "mercadopago", "belo", "prex", "uala", "brubank"]);
const USD_METHODS = new Set(["transfer_usd", "paypal", "airtm"]);

export const DIRECT_CONTACT_METHOD_LABEL = "Contacto directo con la residencia";

export type ReceivedPaymentDetails = {
  currency: ReservationPaymentCurrency;
  methodLabel: string;
  /** `true` cuando la moneda salió del monto acordado y no del medio: la pantalla muestra el enlace a Soporte con más énfasis. */
  ambiguous: boolean;
};

const positive = (v: unknown): boolean => {
  if (v === null || v === undefined || v === "") return false;
  const n = Number(v);
  return Number.isFinite(n) && n > 0;
};

/** Moneda del monto acordado: pesos solo si el snapshot guardó un monto de reserva en pesos explícito. */
export function agreedAmountCurrency(snapshot: { reservation_payment_amount_ars?: unknown } | null): ReservationPaymentCurrency {
  return positive(snapshot?.reservation_payment_amount_ars) ? "ARS" : "USD";
}

/** Primera línea de `instructions_snapshot`: el nombre que la residencia le puso a su medio «Otro». */
function customLabelFrom(instructionsSnapshot: string | null | undefined): string | null {
  const first = (instructionsSnapshot ?? "").split("\n")[0]?.trim();
  return first ? first.slice(0, 60) : null;
}

export function resolveReceivedPaymentDetails(input: {
  /** `external_residence_payments.chosen_method`, o `null` en contacto directo. */
  chosenMethod: string | null | undefined;
  instructionsSnapshot?: string | null;
  snapshot: { reservation_payment_amount_ars?: unknown } | null;
}): ReceivedPaymentDetails {
  const key = (input.chosenMethod ?? "").trim();
  if (!key || !paymentMethodInfo(key)) {
    return { currency: agreedAmountCurrency(input.snapshot), methodLabel: DIRECT_CONTACT_METHOD_LABEL, ambiguous: true };
  }
  const methodLabel = paymentMethodLabel(key, key === "other" ? customLabelFrom(input.instructionsSnapshot) : null);
  if (ARS_METHODS.has(key)) return { currency: "ARS", methodLabel, ambiguous: false };
  if (USD_METHODS.has(key)) return { currency: "USD", methodLabel, ambiguous: false };
  return { currency: agreedAmountCurrency(input.snapshot), methodLabel, ambiguous: true };
}
