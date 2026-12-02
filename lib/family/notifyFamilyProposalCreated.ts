import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyStudentByProfileId } from "@/lib/notifications/notifyStudent";

/**
 * Aviso S1 (DR81 (h)): cuando un familiar crea una propuesta de solicitud, el estudiante se entera en la app y por push. Sin mail y sin
 * el nombre del familiar. Se llama una sola vez, justo después del INSERT de la propuesta. Nunca lanza.
 */
export function familyProposalCreatedCopy(residenceName: string): { title: string; body: string } {
  return {
    title: `Tu familiar te propuso una residencia: ${residenceName}`,
    body: "Tenés 48 horas para revisarla y aprobarla o rechazarla. Nada llega a la residencia hasta que la apruebes.",
  };
}

export async function notifyStudentFamilyProposalCreated(admin: SupabaseClient, proposalId: string): Promise<void> {
  try {
    const { data, error: readError } = await admin
      .from("family_application_proposals")
      .select("student_profile_id, residences(name)")
      .eq("id", proposalId)
      .maybeSingle();
    if (readError) console.error("[family] notifyStudentFamilyProposalCreated read failed:", readError);
    if (!data?.student_profile_id) return;
    const residenceName = (data.residences as unknown as { name: string } | null)?.name ?? "una residencia";
    await notifyStudentByProfileId(admin, data.student_profile_id as string, {
      ...familyProposalCreatedCopy(residenceName),
      relatedEntityType: "family_application_proposals",
      relatedEntityId: proposalId,
      category: "requests_reservations",
    });
  } catch (error) {
    console.error("[family] notifyStudentFamilyProposalCreated failed:", error);
  }
}
