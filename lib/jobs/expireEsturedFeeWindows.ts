import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { applyFeeExpiryEffects, type ExpiredFee } from "@/lib/payments/expireFeeEffects";

/**
 * DR64 (d): `pending_manual_payment` NO vence. Un fee en ese estado ya fue informado dentro del plazo («Ya pagué» exige plazo vigente);
 * vencerlo haría perder la reserva a quien pagó por una demora de EstuRed. Se excluye por ESTADO (no por `student_reported_paid_at`)
 * para cubrir también las filas anteriores a la migración 0105. Vale para reservas y renovaciones (misma tabla).
 */
const PENDING_FEE_STATUSES = ["pending_payment_method", "pending_auto_charge", "processing"];

/**
 * Job `expire_estured_fee_windows` (docs/07 §17.2, §31) — cada hora.
 * Fees sin pagar dentro de la ventana pasan a `expired` (terminal) y la
 * reserva asociada a `expired_fee_unpaid`. No cuenta "hasta 3 intentos"
 * (docs/07 §17.2) porque hoy no hay cobro automático real que reintente
 * — el modo manual (Ciclo 11) no genera intentos fallidos que contar,
 * así que cualquier fee pendiente que venza expira directamente. Sin
 * notificación real (pendiente, docs/00 §29).
 */
export async function expireEsturedFeeWindows(admin: SupabaseClient): Promise<{ expiredCount: number }> {
  const nowIso = new Date().toISOString();
  // Se leen primero los estados previos: si después no se puede cerrar la reserva u oferta, el fee vuelve a su estado (sin quedar `expired` trabado).
  const { data: candidates } = await admin
    .from("estured_fee_payments")
    .select("id, status")
    .in("status", PENDING_FEE_STATUSES)
    .lt("expires_at", nowIso)
    .or("student_payment_issue_at.is.null,student_payment_issue_resolved_at.not.is.null")
    .is("admin_disputed_at", null);
  const previousStatus = new Map((candidates ?? []).map((c) => [c.id as string, c.status as string]));

  const { data: staleFees, error } = await admin
    .from("estured_fee_payments")
    .update({ status: "expired" })
    .in("status", PENDING_FEE_STATUSES)
    .lt("expires_at", nowIso)
    // DR64 (e): con «No pude realizar el pago» abierto (sin responder) el plazo se frena hasta que el admin responda.
    .or("student_payment_issue_at.is.null,student_payment_issue_resolved_at.not.is.null")
    // DR64 (d): con «No recibí el pago» abierto el fee tampoco vence (ya está en pending_manual_payment, excluido arriba; defensa en profundidad).
    .is("admin_disputed_at", null)
    .select("id, reservation_id, payer_user_id");

  if (error) {
    console.error("[jobs] expireEsturedFeeWindows failed:", error);
    return { expiredCount: 0 };
  }

  let expiredCount = 0;
  for (const fee of staleFees ?? []) {
    const prev = previousStatus.get(fee.id as string);
    const result = await applyFeeExpiryEffects(admin, { ...(fee as ExpiredFee), ...(prev ? { revertTo: { status: prev } } : {}) }, { source: "job" });
    if (!result?.failed) expiredCount += 1;
  }

  return { expiredCount };
}
