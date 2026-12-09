import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";

/**
 * «Ya pagué» de una renovación (DR93 (d)): el estudiante avisa que le pagó a la residencia. Mismo patrón que
 * `reportResidencePaymentPaidCore` de la reserva inicial, sin comprobante (supuesto DR93) y solo para el estudiante de la oferta.
 *
 *  - Solo con la oferta en `residence_payment_pending` y el pago en `pending`. NO cambia el estado de la oferta: sigue esperando que la
 *    residencia confirme «Pago recibido» (`recordRenewalResidencePaymentReceived`).
 *  - Update condicional (`pending` → `student_reported_paid`): un segundo toque no repite efectos (idempotente).
 *  - Si la oferta cambió de estado entre la lectura y el update, se deshace el aviso.
 *  - Ni la auditoría ni el aviso llevan montos ni datos de cobro.
 */

export type ReportRenewalPaymentResult = { ok: true; alreadyReported: boolean } | { ok: false; error: string };

const NOT_FOUND = "No encontramos esa renovación.";
const NOT_PENDING = "Esta renovación ya no está esperando tu pago a la residencia.";
const SAVE_FAILED = "No pudimos guardar el aviso. Intentá de nuevo en unos minutos.";

export async function reportRenewalResidencePaymentPaid(
  admin: SupabaseClient,
  params: { actorUserId: string; renewalOfferId: string },
): Promise<ReportRenewalPaymentResult> {
  const { data: offer, error: offerError } = await admin
    .from("renewal_offers")
    .select("id, status, student_profile_id, residence_id")
    .eq("id", params.renewalOfferId)
    .maybeSingle();
  if (offerError) {
    console.error("[renewals] report paid: offer read failed:", offerError.code, offerError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!offer) return { ok: false, error: NOT_FOUND };

  // El actor sale de la base: solo el estudiante de la oferta. A cualquier otro, «no encontramos» (no se filtra si existe).
  const { data: student } = await admin.from("student_profiles").select("id").eq("user_id", params.actorUserId).maybeSingle();
  if (!student || student.id !== offer.student_profile_id) return { ok: false, error: NOT_FOUND };
  if (offer.status !== "residence_payment_pending") return { ok: false, error: NOT_PENDING };

  const { data: payment, error: paymentError } = await admin
    .from("external_residence_payments")
    .select("id, status")
    .eq("renewal_offer_id", offer.id)
    .maybeSingle();
  if (paymentError) {
    console.error("[renewals] report paid: payment read failed:", paymentError.code, paymentError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!payment) return { ok: false, error: "No encontramos el registro de pago de esta renovación." };
  if (payment.status === "student_reported_paid") return { ok: true, alreadyReported: true };
  if (payment.status !== "pending") return { ok: false, error: "Este pago ya no admite cambios. Si necesitás ayuda, escribile a Soporte." };

  const now = new Date().toISOString();
  const { data: claimed, error: claimError } = await admin
    .from("external_residence_payments")
    .update({ status: "student_reported_paid", student_reported_paid_at: now })
    .eq("id", payment.id)
    .eq("status", "pending")
    .select("id");
  if (claimError) {
    console.error("[renewals] report paid: claim failed:", claimError.code, claimError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!claimed || claimed.length === 0) {
    const { data: again } = await admin.from("external_residence_payments").select("status").eq("id", payment.id).maybeSingle();
    if (again?.status === "student_reported_paid") return { ok: true, alreadyReported: true };
    return { ok: false, error: "Este pago ya no admite cambios. Actualizá la página." };
  }

  // Carrera: si la oferta salió de `residence_payment_pending` mientras tanto, se deshace el aviso.
  const { data: still } = await admin.from("renewal_offers").select("status").eq("id", offer.id).maybeSingle();
  if (still && still.status !== "residence_payment_pending") {
    const { error: rollbackError } = await admin
      .from("external_residence_payments")
      .update({ status: "pending", student_reported_paid_at: null })
      .eq("id", payment.id)
      .eq("status", "student_reported_paid");
    if (rollbackError) console.error("[renewals] report paid: rollback failed:", rollbackError.code, rollbackError.message);
    return { ok: false, error: NOT_PENDING };
  }

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: "student",
    action: "renewal_residence_payment_reported_paid",
    entityType: "renewal_offers",
    entityId: offer.id,
    newValue: { payment_status: "student_reported_paid" },
    source: "user",
  });
  await notifyResidenceTeam(admin, { residenceId: offer.residence_id as string, event: "renewal_payment_reported", entityId: offer.id });
  return { ok: true, alreadyReported: false };
}
