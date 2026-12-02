import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyApplicationLifecycle } from "@/lib/applications/lifecycleNotices";

/**
 * Job S13 (DR81 (f)): una solicitud en `contact_established` (la residencia todavía no habilitó el pago) vence 48 h después del contacto
 * como «sin pago del estudiante». 24 h antes avisa al estudiante, a su familiar y a la residencia. Corre dentro de `runExpirationJobs`.
 *
 * Idempotente: el aviso se RECLAMA con un update condicional sobre `contact_expiry_alert_for` (el plazo al que se refiere; migración
 * 0114). Si el plazo cambia, el aviso vuelve a salir. Filas viejas sin `payment_deadline_at`: el plazo es `contact_established_at` + 48 h.
 * Sin la columna (0114 sin aplicar) no hace nada y lo loguea.
 */
const HOUR_MS = 3_600_000;
const WINDOW_HOURS = 24;

type Row = { id: string; payment_deadline_at: string | null; contact_established_at: string | null; contact_expiry_alert_for: string | null };

export function effectiveContactDeadline(row: Pick<Row, "payment_deadline_at" | "contact_established_at">): Date | null {
  if (row.payment_deadline_at) return new Date(row.payment_deadline_at);
  if (row.contact_established_at) return new Date(new Date(row.contact_established_at).getTime() + 48 * HOUR_MS);
  return null;
}

export async function remindContactExpiring(admin: SupabaseClient, now: Date = new Date()): Promise<{ notifiedCount: number }> {
  const nowIso = now.toISOString();
  const inWindowIso = new Date(now.getTime() + WINDOW_HOURS * HOUR_MS).toISOString();
  const legacyFromIso = new Date(now.getTime() - 48 * HOUR_MS).toISOString();
  const legacyToIso = new Date(now.getTime() - (48 - WINDOW_HOURS) * HOUR_MS).toISOString();

  const { data, error } = await admin
    .from("application_requests")
    .select("id, payment_deadline_at, contact_established_at, contact_expiry_alert_for")
    .eq("status", "contact_established")
    .or(
      `and(payment_deadline_at.gt.${nowIso},payment_deadline_at.lte.${inWindowIso}),and(payment_deadline_at.is.null,contact_established_at.gt.${legacyFromIso},contact_established_at.lte.${legacyToIso})`,
    );
  if (error) {
    console.error("[jobs] remindContactExpiring failed:", error.code, error.message);
    return { notifiedCount: 0 };
  }

  let notifiedCount = 0;
  for (const row of (data ?? []) as Row[]) {
    const deadline = effectiveContactDeadline(row);
    if (!deadline || deadline.getTime() <= now.getTime()) continue;
    const deadlineIso = deadline.toISOString();
    if (row.contact_expiry_alert_for && new Date(row.contact_expiry_alert_for).getTime() === deadline.getTime()) continue;

    // Reclamo ANTES de enviar: si el envío falla, el aviso no se reintenta. Decisión: se prefiere no duplicar un aviso a perderlo
    // sin que nadie lo note dos veces; el aviso en la app se crea igual y push/mail son best-effort. Otra corrida simultánea no duplica.
    const base = admin.from("application_requests").update({ contact_expiry_alert_for: deadlineIso }).eq("id", row.id).eq("status", "contact_established");
    const { data: claimed, error: claimError } = await (row.contact_expiry_alert_for
      ? base.eq("contact_expiry_alert_for", row.contact_expiry_alert_for)
      : base.is("contact_expiry_alert_for", null)
    ).select("id");
    if (claimError) {
      console.error("[jobs] remindContactExpiring (claim) failed:", claimError.code, claimError.message);
      continue;
    }
    if (!claimed || claimed.length === 0) continue;

    await notifyApplicationLifecycle(admin, row.id, "contact_expiring", {}, { deadlineIso });
    notifiedCount += 1;
  }
  return { notifiedCount };
}
