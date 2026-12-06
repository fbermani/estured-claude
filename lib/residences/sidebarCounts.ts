import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { loadPaymentReportedIds } from "@/lib/applications/loadPaymentReported";

/**
 * Contadores del menú de la residencia (Ciclo 63): solicitudes nuevas sin revisar (`submitted`) y preguntas
 * públicas sin responder (`pending`). Ante un error de lectura devuelven 0 (loggeado): un contador nunca tumba la página.
 */
export async function countNewApplications(admin: SupabaseClient, residenceId: string): Promise<number> {
  const { count, error } = await admin
    .from("application_requests")
    .select("id", { count: "exact", head: true })
    .eq("residence_id", residenceId)
    .eq("status", "submitted");
  if (error) console.error("[residence] no se pudo contar solicitudes nuevas:", error);
  return count ?? 0;
}

/**
 * DR88 (a): solicitudes en `residence_payment_pending` donde el estudiante avisó «Ya pagué» y la residencia debe confirmar.
 * Suman al contador de «Solicitudes» y a «Para hacer hoy». Ante un error de lectura devuelve 0.
 */
export async function countPaymentsToConfirm(admin: SupabaseClient, residenceId: string): Promise<number> {
  const { data, error } = await admin
    .from("application_requests")
    .select("id")
    .eq("residence_id", residenceId)
    .eq("status", "residence_payment_pending");
  if (error) {
    console.error("[residence] no se pudieron leer pagos por confirmar:", error);
    return 0;
  }
  const ids = await loadPaymentReportedIds(
    admin,
    (data ?? []).map((r) => (r as { id: string }).id),
  );
  return ids.size;
}

export async function countPendingQuestions(admin: SupabaseClient, residenceId: string): Promise<number> {
  const { count, error } = await admin
    .from("residence_faq_questions")
    .select("id", { count: "exact", head: true })
    .eq("residence_id", residenceId)
    .eq("status", "pending");
  if (error) console.error("[residence] no se pudo contar preguntas sin responder:", error);
  return count ?? 0;
}
