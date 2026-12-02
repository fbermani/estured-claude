import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";

/**
 * DR81 R8: el pagador informó el pago del fee de una renovación y falta validarlo. Avisa a los admin (texto neutro: sin nombres ni montos),
 * igual que el fee de la reserva inicial. El llamador lo invoca SOLO tras el compare-and-set del fee. Nunca lanza.
 */
export async function notifyRenewalFeeReported(admin: SupabaseClient, feePaymentId: string): Promise<void> {
  await notifyAdminsSafe(admin, {
    title: "Hay un pago del fee de una renovación para validar",
    body: "Un pagador informó el pago del fee EstuRed de una renovación y subió el comprobante. Revisalo en Pagos.",
    entityType: "estured_fee_payments",
    entityId: feePaymentId,
  });
}
