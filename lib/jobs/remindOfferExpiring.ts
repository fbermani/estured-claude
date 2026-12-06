import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyApplicationLifecycle } from "@/lib/applications/lifecycleNotices";

// legacy DR87: solo filas previas. Ya no se envían propuestas de ajuste; esto muestra o responde las que existen.

/**
 * Job S17 (DR81 (g)): una solicitud en `offer_pending_student_acceptance` vence 48 h después de enviada la propuesta de ajuste
 * (`expireNegotiationProposals`, S18). 24 h antes avisa al estudiante y a su familiar, con mail (hay un plazo para actuar). La
 * residencia no recibe este aviso. Corre dentro de `runExpirationJobs`.
 *
 * Idempotente: el aviso se RECLAMA con un update condicional sobre `offer_expiry_alert_for` (el plazo de la propuesta; migración 0115).
 * Sin la columna (0115 sin aplicar) no hace nada y lo loguea.
 */
const HOUR_MS = 3_600_000;
const WINDOW_HOURS = 24;
const STATUS = "offer_pending_student_acceptance";

type ProposalRow = {
  id: string;
  application_request_id: string;
  expires_at: string;
  application_requests: { status: string; offer_expiry_alert_for: string | null } | null;
};

export async function remindOfferExpiring(admin: SupabaseClient, now: Date = new Date()): Promise<{ notifiedCount: number }> {
  const { data, error } = await admin
    .from("application_negotiation_proposals")
    .select("id, application_request_id, expires_at, application_requests(status, offer_expiry_alert_for)")
    .is("student_response", null)
    .gt("expires_at", now.toISOString())
    .lte("expires_at", new Date(now.getTime() + WINDOW_HOURS * HOUR_MS).toISOString());
  if (error) {
    console.error("[jobs] remindOfferExpiring failed:", error.code, error.message);
    return { notifiedCount: 0 };
  }

  let notifiedCount = 0;
  const seen = new Set<string>();
  for (const row of (data ?? []) as unknown as ProposalRow[]) {
    const application = row.application_requests;
    if (!application || application.status !== STATUS || seen.has(row.application_request_id)) continue;
    seen.add(row.application_request_id);
    const deadline = new Date(row.expires_at);
    if (application.offer_expiry_alert_for && new Date(application.offer_expiry_alert_for).getTime() === deadline.getTime()) continue;

    // Reclamo ANTES de enviar: si el envío falla, el aviso no se reintenta (se prefiere no duplicar). Dos corridas simultáneas no duplican.
    const base = admin
      .from("application_requests")
      .update({ offer_expiry_alert_for: deadline.toISOString() })
      .eq("id", row.application_request_id)
      .eq("status", STATUS);
    const { data: claimed, error: claimError } = await (application.offer_expiry_alert_for
      ? base.eq("offer_expiry_alert_for", application.offer_expiry_alert_for)
      : base.is("offer_expiry_alert_for", null)
    ).select("id");
    if (claimError) {
      console.error("[jobs] remindOfferExpiring (claim) failed:", claimError.code, claimError.message);
      continue;
    }
    if (!claimed || claimed.length === 0) continue;

    await notifyApplicationLifecycle(admin, row.application_request_id, "offer_expiring", { residence: false }, { deadlineIso: deadline.toISOString() });
    notifiedCount += 1;
  }
  return { notifiedCount };
}
