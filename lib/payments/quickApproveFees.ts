import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { expectedAmountFor } from "@/lib/payments/evaluateManualFeePayment";
import { recordManualFeePayment } from "@/lib/reservations/recordManualFeePayment";
import { recordRenewalManualFeePayment } from "@/lib/renewals/recordRenewalManualFeePayment";

export const QUICK_APPROVE_REASON = "Pago verificado por el monto exacto (aprobación rápida)";
export const QUICK_APPROVE_MAX = 20;

export type QuickApproveItem = { feePaymentId: string; receiptFileId: string };
export type QuickApproveResult = { feePaymentId: string; ok: boolean; error?: string };

const NOT_ELIGIBLE = "Este pago cambió o necesita revisión. Abrilo.";

/**
 * DR91: aprueba uno o varios fees informados por el monto EXACTO guardado (el cliente no manda montos). Cada fee pasa por el mismo núcleo
 * que la validación manual (DR8), de a uno: un error no frena al resto. Quedan fuera los fees sin comprobante, con «No recibí el pago»
 * o con un comprobante distinto al que se mostró. Solo se llama desde una server action que ya comprobó rol admin/superadmin.
 */
export async function quickApproveFees(
  admin: SupabaseClient,
  params: { items: QuickApproveItem[]; actorUserId: string; actorRole: "admin" | "superadmin" },
): Promise<QuickApproveResult[]> {
  const results: QuickApproveResult[] = [];
  const seen = new Set<string>();
  for (const item of params.items.slice(0, QUICK_APPROVE_MAX)) {
    if (seen.has(item.feePaymentId)) continue;
    seen.add(item.feePaymentId);
    results.push(await approveOne(admin, item, params));
  }
  return results;
}

async function approveOne(
  admin: SupabaseClient,
  item: QuickApproveItem,
  actor: { actorUserId: string; actorRole: "admin" | "superadmin" },
): Promise<QuickApproveResult> {
  const fail = (error: string): QuickApproveResult => ({ feePaymentId: item.feePaymentId, ok: false, error });
  const { data: fee, error } = await admin
    .from("estured_fee_payments")
    .select(
      "id, status, manual_payment_file_id, admin_disputed_at, renewal_offer_id, chosen_method, payment_currency, fee_amount_ars, fee_amount_usd, fee_base_usd, fee_base_ars",
    )
    .eq("id", item.feePaymentId)
    .maybeSingle();
  if (error) {
    console.error("[quick-approve] fee query failed:", error);
    return fail("No pudimos leer el pago. Probá de nuevo.");
  }
  if (!fee || fee.status !== "pending_manual_payment" || fee.admin_disputed_at) return fail(NOT_ELIGIBLE);
  if (!fee.manual_payment_file_id || fee.manual_payment_file_id !== item.receiptFileId) return fail(NOT_ELIGIBLE);

  const currency = fee.chosen_method && fee.payment_currency === "USD" ? "USD" : "ARS";

  if (fee.renewal_offer_id) {
    const result = await recordRenewalManualFeePayment(admin, {
      feePaymentId: item.feePaymentId,
      reason: QUICK_APPROVE_REASON,
      paymentCurrency: currency,
      providerReference: null,
      ...actor,
    });
    return result.ok ? { feePaymentId: item.feePaymentId, ok: true } : fail(result.error);
  }

  const expected = expectedAmountFor(currency, {
    feeAmountArs: Number(fee.fee_amount_ars),
    feeAmountUsd: fee.fee_amount_usd === null ? null : Number(fee.fee_amount_usd),
    feeBaseUsd: Number(fee.fee_base_usd),
    feeBaseArs: Number(fee.fee_base_ars),
  });
  if (expected === null) return fail(NOT_ELIGIBLE);

  const result = await recordManualFeePayment(admin, {
    feePaymentId: item.feePaymentId,
    reason: QUICK_APPROVE_REASON,
    paymentCurrency: currency,
    receivedAmount: Math.round(expected * 100) / 100,
    providerReference: null,
    intent: "confirm",
    confirmWithoutReceipt: false,
    verified: true,
    acceptAmountDifference: false,
    seenReceiptFileId: item.receiptFileId,
    ...actor,
  });
  return result.ok ? { feePaymentId: item.feePaymentId, ok: true } : fail(result.error);
}
