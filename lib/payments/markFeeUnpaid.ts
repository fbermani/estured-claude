import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { MARK_UNPAID_AFTER_MS, validateDisputeReason } from "@/lib/payments/feeAdminLimits";
import { applyFeeExpiryEffects } from "@/lib/payments/expireFeeEffects";
import type { FeeAdminResult } from "@/lib/payments/feeAdminActions";

const SAVE_FAILED = "No pudimos guardar el cambio. Intentá de nuevo en unos minutos.";
const STALE = "El pago cambió mientras lo revisabas. Recargá la pantalla para ver su estado actual.";

/**
 * DR80 (f), (f2), (g), (g2), (h): el admin da por no pagado un fee con «No recibí el pago» abierto hace 48 h o más. Sin estado nuevo: el fee
 * pasa a `expired` y la reserva a `expired_fee_unpaid` (mismos efectos y avisos que el vencimiento, con texto «no pudimos confirmar el pago»).
 * Solo reserva inicial. Nunca corta un plazo vigente ni un fee sin disputa. Limpia las marcas de disputa; el motivo queda en la auditoría y el
 * comprobante queda guardado. El caso de Soporte sigue abierto. UPDATE condicional: dos llamadas simultáneas dan un solo cierre.
 */
export async function markFeeUnpaidCore(
  admin: SupabaseClient,
  params: { actorUserId: string; actorRole: "admin" | "superadmin"; feePaymentId: string; reason: unknown; now?: Date },
): Promise<FeeAdminResult> {
  const reason = validateDisputeReason(params.reason);
  if (!reason.ok) return reason;
  const now = params.now ?? new Date();

  const { data: fee, error } = await admin
    .from("estured_fee_payments")
    .select("id, status, reservation_id, renewal_offer_id, payer_user_id, admin_disputed_at, admin_dispute_reason, admin_disputed_by_user_id")
    .eq("id", params.feePaymentId)
    .maybeSingle();
  if (error) {
    console.error("[mark-unpaid] fee read failed:", error.code, error.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!fee) return { ok: false, error: "No encontramos ese pago." };
  if (fee.renewal_offer_id || !fee.reservation_id) return { ok: false, error: "Solo se puede dar por no pagado el fee de una reserva inicial." };
  if (fee.status !== "pending_manual_payment" || !fee.admin_disputed_at) {
    return { ok: false, error: "Solo se puede dar por no pagado un pago con «No recibí el pago» registrado." };
  }
  const disputedAt = new Date(fee.admin_disputed_at as string);
  if (now.getTime() - disputedAt.getTime() < MARK_UNPAID_AFTER_MS) {
    return { ok: false, error: "Todavía no pasaron 48 horas desde «No recibí el pago». Esperá antes de cerrar la reserva." };
  }

  const { data: reservation, error: reservationError } = await admin.from("reservations").select("id, status").eq("id", fee.reservation_id).maybeSingle();
  if (reservationError) {
    console.error("[mark-unpaid] reservation read failed:", reservationError.code, reservationError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!reservation || reservation.status !== "pending_estured_fee") {
    return { ok: false, error: "La reserva ya no está esperando el pago del fee. Recargá la pantalla." };
  }

  // Compare-and-set por estado y marca de disputa leída: gana una sola llamada.
  const { data: claimed, error: claimError } = await admin
    .from("estured_fee_payments")
    .update({ status: "expired", admin_disputed_at: null, admin_dispute_reason: null, admin_disputed_by_user_id: null })
    .eq("id", fee.id)
    .eq("status", "pending_manual_payment")
    .eq("admin_disputed_at", fee.admin_disputed_at as string)
    .select("id");
  if (claimError) {
    console.error("[mark-unpaid] claim failed:", claimError.code, claimError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!claimed || claimed.length === 0) return { ok: false, error: STALE };

  const effects = await applyFeeExpiryEffects(
    admin,
    {
      id: fee.id as string,
      reservation_id: fee.reservation_id as string,
      payer_user_id: (fee.payer_user_id as string | null) ?? null,
      // Si la reserva no se puede cerrar, el fee vuelve a este estado (con su disputa) y el admin puede reintentar.
      revertTo: {
        status: fee.status,
        admin_disputed_at: fee.admin_disputed_at,
        admin_dispute_reason: fee.admin_dispute_reason ?? null,
        admin_disputed_by_user_id: fee.admin_disputed_by_user_id ?? null,
      },
    },
    { source: "admin", actorUserId: params.actorUserId, actorRole: params.actorRole, reason: reason.value },
  );
  if (effects?.failed) return { ok: false, error: SAVE_FAILED };
  return { ok: true };
}
