import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { ACTIVE_APPLICATION_STATUSES } from "@/lib/applications/types";
import { notifyApplicationLifecycle } from "@/lib/applications/lifecycleNotices";

/**
 * Docs/00 §9: al establecer contacto, las otras solicitudes activas del estudiante quedan pausadas. DR81 (g), S9: avisa al estudiante y
 * a su familiar (la residencia de la pausada no recibe aviso). El update es condicional sobre el estado leído: solo avisa si ESTA
 * llamada hizo la transición (dos llamadas simultáneas no duplican eventos ni avisos). Devuelve los ids pausados.
 */
export async function pauseOtherApplications(admin: SupabaseClient, studentProfileId: string, exceptApplicationId: string): Promise<string[]> {
  const { data: others } = await admin
    .from("application_requests")
    .select("id, status")
    .eq("student_profile_id", studentProfileId)
    .neq("id", exceptApplicationId)
    .in("status", ACTIVE_APPLICATION_STATUSES);
  const paused: string[] = [];
  for (const other of others ?? []) {
    const { data: changed } = await admin
      .from("application_requests")
      .update({ status: "paused_due_to_other_active_request" })
      .eq("id", other.id)
      .eq("status", other.status)
      .select("id");
    if (!changed || changed.length === 0) continue;
    await admin.from("application_status_events").insert({
      application_request_id: other.id,
      from_status: other.status,
      to_status: "paused_due_to_other_active_request",
      changed_by_role: "system",
      reason_text: "Otra solicitud del mismo estudiante estableció contacto primero.",
    });
    await notifyApplicationLifecycle(admin, other.id as string, "paused");
    paused.push(other.id as string);
  }
  return paused;
}
