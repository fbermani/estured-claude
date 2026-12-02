import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyStudentCircle } from "@/lib/notifications/notifyStudentCircle";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";

/**
 * Job R4 (DR81 (j)): una oferta de renovación `sent`/`viewed` vence en `acceptance_deadline_at`. 24 h antes avisa al estudiante, a su
 * familiar y a la residencia, con mail (hay un plazo para actuar). Corre dentro de `runExpirationJobs`.
 *
 * Idempotente: el aviso se RECLAMA con un update condicional sobre `expiry_alert_for` (el plazo al que se refiere; migración 0116).
 * Si el plazo cambia, vuelve a salir. Sin la columna (0116 sin aplicar) no hace nada y lo loguea. Nunca rompe el resto de los jobs.
 */
const HOUR_MS = 3_600_000;
const WINDOW_HOURS = 24;

type OfferRow = {
  id: string;
  student_profile_id: string;
  residence_id: string;
  acceptance_deadline_at: string;
  expiry_alert_for: string | null;
};

export async function remindRenewalOfferExpiring(admin: SupabaseClient, now: Date = new Date()): Promise<{ notifiedCount: number }> {
  const { data, error } = await admin
    .from("renewal_offers")
    .select("id, student_profile_id, residence_id, acceptance_deadline_at, expiry_alert_for")
    .in("status", ["sent", "viewed"])
    .gt("acceptance_deadline_at", now.toISOString())
    .lte("acceptance_deadline_at", new Date(now.getTime() + WINDOW_HOURS * HOUR_MS).toISOString());
  if (error) {
    console.error("[jobs] remindRenewalOfferExpiring failed:", error.code, error.message);
    return { notifiedCount: 0 };
  }

  let notifiedCount = 0;
  for (const row of (data ?? []) as OfferRow[]) {
    const deadline = new Date(row.acceptance_deadline_at);
    if (row.expiry_alert_for && new Date(row.expiry_alert_for).getTime() === deadline.getTime()) continue;

    // Reclamo ANTES de avisar: si el envío falla no se reintenta (se prefiere no duplicar). Dos corridas simultáneas no duplican.
    const base = admin
      .from("renewal_offers")
      .update({ expiry_alert_for: deadline.toISOString() })
      .eq("id", row.id)
      .in("status", ["sent", "viewed"]);
    const { data: claimed, error: claimError } = await (row.expiry_alert_for
      ? base.eq("expiry_alert_for", row.expiry_alert_for)
      : base.is("expiry_alert_for", null)
    ).select("id");
    if (claimError) {
      console.error("[jobs] remindRenewalOfferExpiring (claim) failed:", claimError.code, claimError.message);
      continue;
    }
    if (!claimed || claimed.length === 0) continue;

    await notifyStudentCircle(admin, {
      studentProfileId: row.student_profile_id,
      entity: { type: "renewal_offers", id: row.id },
      category: "deadlines",
      copy: (audience, studentName) => ({
        title: "Tu oferta de renovación vence pronto",
        body:
          audience === "self"
            ? "Te queda poco tiempo para responder la oferta de renovación. Revisala y respondé desde EstuRed."
            : `A la oferta de renovación de ${studentName} le queda poco tiempo para ser respondida. Revísenla juntos desde EstuRed.`,
      }),
      mail: { href: () => `/students/renewals/${row.id}`, cta: "Ver la oferta", footerNote: "Recibís este aviso porque hay una oferta de renovación con plazo." },
    });
    await notifyResidenceTeam(admin, { residenceId: row.residence_id, event: "renewal_offer_expiring", entityId: row.id });
    notifiedCount += 1;
  }
  return { notifiedCount };
}
