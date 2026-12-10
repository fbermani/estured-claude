import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadOfferedFeeMethods } from "@/lib/payments/feeCollectionMethods";

/**
 * Lo que ve el ESTUDIANTE para pagar el fee de su renovación (DR93 (e): la renta y la matrícula se pagan a la residencia por fuera, no
 * hay datos de cobro de la residencia). Usa service role y comprueba EN LA BASE que `userId` es el estudiante de la oferta. Nunca el
 * staff ni el dueño de la residencia. Serializable al cliente. Sin acceso devuelve `null`.
 *
 *  - `feeMethods`: con la oferta en `estured_fee_pending` y el fee sin informar. Medios con los que EstuRed cobra hoy (mismo origen que el
 *    fee de la reserva inicial, `estured_fee_collection_methods`), con sus datos para transferir.
 */

export type RenewalFeeMethodView = { key: string; label: string; currency: string; details: string };

export type RenewalPaymentView = {
  feeMethods: RenewalFeeMethodView[] | null;
};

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

  return { feeMethods };
}
