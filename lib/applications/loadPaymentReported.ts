import type { SupabaseClient } from "@supabase/supabase-js";
import { isPaymentAwaitingConfirmation, type PaymentReportRow } from "@/lib/applications/paymentReportView";

/**
 * DR88 (b): de un grupo de solicitudes, las que tienen un «Ya pagué» del estudiante esperando que la residencia confirme. Alimenta el
 * `paymentReported` de `getVisibleStatus` para que estudiante, residencia y admin lean el mismo estado. Funciona con el cliente de
 * sesión (RLS) o con service role; ante un error de lectura devuelve el conjunto vacío (se ve el estado base, nunca se rompe la pantalla).
 */
export async function loadPaymentReportedIds(supabase: SupabaseClient, applicationIds: string[]): Promise<Set<string>> {
  const out = new Set<string>();
  if (applicationIds.length === 0) return out;
  const { data, error } = await supabase
    .from("external_residence_payments")
    .select("application_request_id, status, student_reported_paid_at, student_payment_issue_at, student_payment_issue_resolved_at")
    .in("application_request_id", applicationIds)
    .eq("status", "student_reported_paid");
  if (error) {
    console.error("[payment-reported] read failed:", error.code, error.message);
    return out;
  }
  for (const row of (data ?? []) as (PaymentReportRow & { application_request_id: string })[]) {
    if (isPaymentAwaitingConfirmation(row)) out.add(row.application_request_id);
  }
  return out;
}
