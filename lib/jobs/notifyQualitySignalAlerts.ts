import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { computeQualitySignals, isQualityAlert } from "@/lib/residences/qualitySignals";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";

/**
 * Job Q8 (DR81 (m)): avisa a los admins UNA vez cuando una residencia cruza el umbral de señales de DR80 (i) (3 casos y 50 % en 90 días).
 * La marca anti-duplicado vive en `residence_quality_alert_marks` (migración 0117): se reclama con INSERT (la PK resuelve la carrera) ANTES de
 * avisar, y se borra cuando la residencia deja de cumplir (el próximo cruce vuelve a avisar) o cuando el aviso no llegó a ningún admin (la
 * corrida siguiente reintenta). El texto no lleva nombres ni montos: el aviso abre el detalle de la residencia y solo pide revisión humana (DR80 (k)). Sin la tabla (0117 sin aplicar) no hace nada y lo loguea. Corre dentro de `runExpirationJobs`.
 */
export async function notifyQualitySignalAlerts(admin: SupabaseClient, now: Date = new Date()): Promise<{ notifiedCount: number }> {
  let signals;
  try {
    signals = await computeQualitySignals(admin, { now, includeUnanswered: false });
  } catch (error) {
    console.error("[jobs] notifyQualitySignalAlerts signals failed:", error);
    return { notifiedCount: 0 };
  }

  const { data: markRows, error: marksError } = await admin.from("residence_quality_alert_marks").select("residence_id");
  if (marksError) {
    console.error("[jobs] notifyQualitySignalAlerts marks failed:", marksError.code, marksError.message);
    return { notifiedCount: 0 };
  }
  const marked = new Set((markRows ?? []).map((m) => m.residence_id as string));

  const alerting = new Set<string>();
  for (const [residenceId, s] of signals) if (isQualityAlert(s)) alerting.add(residenceId);

  // Reinicio: dejó de cumplir → se libera la marca para el próximo cruce.
  const stale = [...marked].filter((id) => !alerting.has(id));
  if (stale.length > 0) {
    const { error } = await admin.from("residence_quality_alert_marks").delete().in("residence_id", stale);
    if (error) console.error("[jobs] notifyQualitySignalAlerts reset failed:", error.code, error.message);
  }

  let notifiedCount = 0;
  for (const residenceId of alerting) {
    if (marked.has(residenceId)) continue;
    const { error } = await admin.from("residence_quality_alert_marks").insert({ residence_id: residenceId });
    if (error) {
      if (error.code !== "23505") console.error("[jobs] notifyQualitySignalAlerts claim failed:", error.code, error.message);
      continue;
    }
    const s = signals.get(residenceId)!;
    const delivered = await notifyAdminsSafe(admin, {
      title: "Una residencia superó el umbral de señales de calidad",
      body: `En los últimos 90 días, ${s.cases} de ${s.contacts} contactos de una residencia terminaron sin pago, con fee vencido o con revocación. Abrí el aviso para ver el detalle: la decisión es tuya.`,
      entityType: "residences",
      entityId: residenceId,
      category: "admin_requests",
    });
    if (delivered === 0) {
      const { error: releaseError } = await admin.from("residence_quality_alert_marks").delete().eq("residence_id", residenceId);
      if (releaseError) console.error("[jobs] notifyQualitySignalAlerts release failed:", releaseError.code, releaseError.message);
      continue;
    }
    notifiedCount += 1;
  }
  return { notifiedCount };
}
