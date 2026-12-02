import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";

/**
 * Avisos a la residencia por disponibilidad sin actualizar (DR81 (l), Q5 y Q6). Se llama SOLO con las filas que acaban de cambiar de
 * estado (el update condicional del job devolvió la fila), así un reintento o una corrida repetida no duplica el aviso: la transición es
 * la marca anti-duplicado. Cuando la residencia actualiza, la fila vuelve a `available_to_confirm` y, si otra vez pasan 30 días, hay
 * transición nueva y aviso nuevo.
 *
 * Un aviso por residencia y por corrida (aunque varios tipos de habitación cambien a la vez). Solo residencias publicadas y tipos activos,
 * igual que el aviso del Panel (`staleAvailability`). Nunca lanza: un push o un mail que falla no rompe el job.
 */
export async function notifyAvailabilityTransitions(
  admin: SupabaseClient,
  rows: { residence_id: string; room_type_id: string }[],
  event: "availability_stale" | "availability_hidden",
): Promise<number> {
  try {
    if (rows.length === 0) return 0;
    const residenceIds = [...new Set(rows.map((r) => r.residence_id))];
    const roomTypeIds = [...new Set(rows.map((r) => r.room_type_id))];
    const [{ data: residences }, { data: roomTypes }] = await Promise.all([
      admin.from("residences").select("id").in("id", residenceIds).eq("status", "verified_active"),
      admin.from("room_types").select("id").in("id", roomTypeIds).eq("is_active", true),
    ]);
    const publicIds = new Set((residences ?? []).map((r) => r.id as string));
    const activeTypeIds = new Set((roomTypes ?? []).map((r) => r.id as string));
    const targets = [...new Set(rows.filter((r) => publicIds.has(r.residence_id) && activeTypeIds.has(r.room_type_id)).map((r) => r.residence_id))];
    for (const residenceId of targets) {
      await notifyResidenceTeam(admin, { residenceId, event, entityId: residenceId });
    }
    return targets.length;
  } catch (error) {
    console.error("[jobs] notifyAvailabilityTransitions failed:", error instanceof Error ? error.message : error);
    return 0;
  }
}
