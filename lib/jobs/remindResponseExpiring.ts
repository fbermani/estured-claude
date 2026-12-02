import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";

/**
 * Job S7 (DR81 (e)): una solicitud `submitted` o `under_review` vence 48 h después de enviada como «la residencia no respondió».
 * 24 h antes avisa al equipo de la residencia (app, push y mail de `notifyResidenceTeam`, sin nombres ni motivos). Corre dentro de
 * `runExpirationJobs`. No avisa al estudiante ni a su familiar: ellos no tienen nada que hacer.
 *
 * Idempotente: el aviso se RECLAMA con un update condicional sobre `response_expiry_alert_for` (el plazo al que se refiere; migración
 * 0115). Si el plazo se renueva (promoción, reactivación, reapertura), el aviso vuelve a salir. Sin la columna (0115 sin aplicar) no hace
 * nada y lo loguea. `queued_for_place` no entra: la residencia todavía no ve esa solicitud.
 */
const HOUR_MS = 3_600_000;
const WINDOW_HOURS = 24;
const WAITING_STATUSES = ["submitted", "under_review"];

type Row = { id: string; residence_id: string | null; expires_at: string | null; response_expiry_alert_for: string | null };

export async function remindResponseExpiring(admin: SupabaseClient, now: Date = new Date()): Promise<{ notifiedCount: number }> {
  const { data, error } = await admin
    .from("application_requests")
    .select("id, residence_id, expires_at, response_expiry_alert_for")
    .in("status", WAITING_STATUSES)
    .gt("expires_at", now.toISOString())
    .lte("expires_at", new Date(now.getTime() + WINDOW_HOURS * HOUR_MS).toISOString());
  if (error) {
    console.error("[jobs] remindResponseExpiring failed:", error.code, error.message);
    return { notifiedCount: 0 };
  }

  let notifiedCount = 0;
  for (const row of (data ?? []) as Row[]) {
    if (!row.expires_at || !row.residence_id) continue;
    const deadline = new Date(row.expires_at);
    if (row.response_expiry_alert_for && new Date(row.response_expiry_alert_for).getTime() === deadline.getTime()) continue;

    // Reclamo ANTES de enviar: si el envío falla, el aviso no se reintenta (se prefiere no duplicar). Dos corridas simultáneas no duplican.
    const base = admin
      .from("application_requests")
      .update({ response_expiry_alert_for: deadline.toISOString() })
      .eq("id", row.id)
      .in("status", WAITING_STATUSES)
      .eq("expires_at", row.expires_at);
    const { data: claimed, error: claimError } = await (row.response_expiry_alert_for
      ? base.eq("response_expiry_alert_for", row.response_expiry_alert_for)
      : base.is("response_expiry_alert_for", null)
    ).select("id");
    if (claimError) {
      console.error("[jobs] remindResponseExpiring (claim) failed:", claimError.code, claimError.message);
      continue;
    }
    if (!claimed || claimed.length === 0) continue;

    await notifyResidenceTeam(admin, { residenceId: row.residence_id, event: "application_response_expiring", entityId: row.id });
    notifiedCount += 1;
  }
  return { notifiedCount };
}
