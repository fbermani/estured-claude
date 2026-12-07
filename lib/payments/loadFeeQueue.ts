import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { formatShortName } from "@/lib/format/shortName";
import { formatArs, formatUsd } from "@/lib/mock/exchange";
import { expectedAmountFor } from "@/lib/payments/evaluateManualFeePayment";

export type FeeQueueRow = {
  id: string;
  name: string;
  residence: string;
  amountLabel: string;
  /** Monto que se va a registrar, en su moneda (para sumar sin mezclar monedas). */
  amount: number;
  currency: "ARS" | "USD";
  isRenewal: boolean;
  /** Hace cuánto informó el pago ("3 h", "2 d"). */
  waiting: string;
  receiptFileId: string | null;
  /** Se puede aprobar desde la lista (comprobante, sin disputa). */
  approvable: boolean;
  /** Por qué hay que abrirlo, si no es aprobable. */
  flag: string | null;
};

type Target = { residences: { name: string } | null; student_profiles: { first_name: string; last_initial: string } | null } | null;

function since(iso: string, now: number): string {
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60000));
  if (minutes < 60) return `${minutes} min`;
  if (minutes < 60 * 48) return `${Math.floor(minutes / 60)} h`;
  return `${Math.floor(minutes / 1440)} d`;
}

/**
 * DR91: lo que espera una acción del admin sobre el fee (pagos informados y avisos «No pude pagar»), para el dashboard. Los fees que
 * todavía esperan al pagador no aparecen. `failed` evita mostrar «todo al día» cuando la lectura falló.
 */
export async function loadFeeQueue(admin: SupabaseClient): Promise<{ rows: FeeQueueRow[]; failed: boolean }> {
  const { data, error } = await admin
    .from("estured_fee_payments")
    .select(
      "id, status, fee_amount_ars, fee_amount_usd, fee_base_usd, fee_base_ars, payment_currency, chosen_method, manual_payment_file_id, renewal_offer_id, created_at, student_reported_paid_at, student_payment_issue_at, student_payment_issue_resolved_at, admin_disputed_at, reservations!estured_fee_payments_reservation_id_fkey(residences(name), student_profiles(first_name, last_initial)), renewal_offers!estured_fee_payments_renewal_offer_fk(residences(name), student_profiles(first_name, last_initial))",
    )
    .or("status.eq.pending_manual_payment,and(status.eq.pending_payment_method,student_payment_issue_at.not.is.null,student_payment_issue_resolved_at.is.null)")
    .order("created_at", { ascending: true });
  if (error) {
    console.error("[fee-queue] query failed:", error);
    return { rows: [], failed: true };
  }
  const now = Date.now();
  const rows = (data ?? []).map((fee): FeeQueueRow => {
    const target = (fee.reservations ?? fee.renewal_offers) as unknown as Target;
    const usd =
      fee.chosen_method && fee.payment_currency === "USD"
        ? expectedAmountFor("USD", {
            feeAmountArs: Number(fee.fee_amount_ars),
            feeAmountUsd: fee.fee_amount_usd === null ? null : Number(fee.fee_amount_usd),
            feeBaseUsd: Number(fee.fee_base_usd),
            feeBaseArs: Number(fee.fee_base_ars),
          })
        : null;
    const reported = fee.status === "pending_manual_payment";
    const flag = !reported ? "No pudo pagar" : fee.admin_disputed_at ? "No recibido" : !fee.manual_payment_file_id ? "Sin comprobante" : null;
    return {
      id: fee.id as string,
      name: formatShortName(target?.student_profiles?.first_name, target?.student_profiles?.last_initial),
      residence: target?.residences?.name ?? "—",
      amountLabel: usd !== null ? formatUsd(usd) : formatArs(Number(fee.fee_amount_ars)),
      amount: usd !== null ? usd : Number(fee.fee_amount_ars),
      currency: usd !== null ? "USD" : "ARS",
      isRenewal: Boolean(fee.renewal_offer_id),
      waiting: since(((reported ? fee.student_reported_paid_at : fee.student_payment_issue_at) ?? fee.created_at) as string, now),
      receiptFileId: (fee.manual_payment_file_id as string | null) ?? null,
      approvable: flag === null,
      flag,
    };
  });
  return { rows, failed: false };
}
