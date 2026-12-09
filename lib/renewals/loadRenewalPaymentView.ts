import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { splitFeeSnapshot } from "@/lib/payments/feeCollection";
import { loadOfferedFeeMethods } from "@/lib/payments/feeCollectionMethods";
import { paymentMethodLabel } from "@/lib/payments/paymentMethods";

/**
 * Lo que ve el ESTUDIANTE de los pagos de su renovación (DR93 (d)). Usa service role y comprueba EN LA BASE que `userId` es el estudiante
 * de la oferta antes de leer cualquier dato de cobro (`instructions_snapshot` no tiene SELECT para `authenticated`, 0102). Nunca el
 * staff ni el dueño de la residencia. Serializable al cliente. Sin acceso devuelve `null`.
 *
 *  - `residence`: con la oferta en `residence_payment_pending`. Medio y datos congelados al aceptar (mismo medio de la reserva inicial) o
 *    `null` si la residencia coordina el pago directamente.
 *  - `fee`: con la oferta en `estured_fee_pending` y el fee sin informar. Medios con los que EstuRed cobra hoy (mismo origen que el fee de
 *    la reserva inicial, `estured_fee_collection_methods`), con sus datos para transferir.
 */

export type RenewalResidencePaymentView = {
  stage: "to_pay" | "reported" | "closed";
  methodLabel: string | null;
  /** Datos de cobro de la residencia (sin la línea del nombre). `null` = la residencia coordina el pago. */
  instructions: string | null;
  reportedPaidAt: string | null;
};

export type RenewalFeeMethodView = { key: string; label: string; currency: string; details: string };

export type RenewalPaymentView = {
  residence: RenewalResidencePaymentView | null;
  feeMethods: RenewalFeeMethodView[] | null;
};

const SCHEMA_MISSING_CODES = new Set(["42703", "42P01", "PGRST204", "PGRST205"]);

export async function loadRenewalPaymentView(
  admin: SupabaseClient,
  params: { userId: string; renewalOfferId: string },
): Promise<RenewalPaymentView | null> {
  const { data: offer } = await admin
    .from("renewal_offers")
    .select("id, status, student_profile_id, estured_fee_payment_id")
    .eq("id", params.renewalOfferId)
    .maybeSingle();
  if (!offer) return null;
  const { data: student } = await admin.from("student_profiles").select("id").eq("user_id", params.userId).maybeSingle();
  if (!student || student.id !== offer.student_profile_id) return null;

  let residence: RenewalResidencePaymentView | null = null;
  if (offer.status === "residence_payment_pending") {
    const read = (columns: string) => admin.from("external_residence_payments").select(columns).eq("renewal_offer_id", offer.id).maybeSingle();
    let res = await read("status, chosen_method, instructions_snapshot, student_reported_paid_at");
    if (res.error && SCHEMA_MISSING_CODES.has(res.error.code ?? "")) res = await read("status");
    if (res.error) console.error("[renewals] payment view read failed:", res.error.code, res.error.message);
    const row = (res.data ?? null) as {
      status: string;
      chosen_method?: string | null;
      instructions_snapshot?: string | null;
      student_reported_paid_at?: string | null;
    } | null;
    if (row) {
      const { label, details } = splitFeeSnapshot(row.instructions_snapshot ?? null);
      const stage = row.status === "pending" ? "to_pay" : row.status === "student_reported_paid" ? "reported" : "closed";
      residence = {
        stage,
        methodLabel: label ?? (row.chosen_method ? paymentMethodLabel(row.chosen_method) : null),
        // Los datos solo viajan mientras hay que pagar o el pago está avisado sin confirmar.
        instructions: stage === "closed" ? null : details,
        reportedPaidAt: row.student_reported_paid_at ?? null,
      };
    }
  }

  let feeMethods: RenewalFeeMethodView[] | null = null;
  if (offer.status === "estured_fee_pending" && offer.estured_fee_payment_id) {
    const { data: fee } = await admin.from("estured_fee_payments").select("status").eq("id", offer.estured_fee_payment_id).maybeSingle();
    if (fee?.status === "pending_payment_method") {
      const offered = await loadOfferedFeeMethods(admin);
      // El fee de renovación está en pesos (`fee_amount_ars`): solo medios en pesos, así el monto a transferir es el que se muestra.
      feeMethods = offered.ok
        ? offered.methods.filter((m) => m.currency === "ARS").map((m) => ({ key: m.key, label: m.label, currency: m.currency, details: m.details }))
        : [];
    }
  }

  return { residence, feeMethods };
}
