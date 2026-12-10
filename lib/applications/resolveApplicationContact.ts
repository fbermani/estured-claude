import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ApplicationContact =
  | { ok: true; contactTarget: "student" | "family_member"; familyLinkId: string | null }
  | { ok: false; error: string };

export const MINOR_NEEDS_FAMILY_PHONE_MESSAGE =
  "Sos menor de edad: necesitás un familiar vinculado con teléfono cargado para poder enviar tu solicitud de reserva.";
export const STUDENT_NEEDS_PHONE_MESSAGE = "Necesitás tener un teléfono cargado para poder enviar tu solicitud de reserva.";

/**
 * A quién contacta la residencia por una solicitud iniciada por el estudiante (docs/00 §17.3, docs/06 §5.1, DR63 (m)). Si es menor,
 * SIEMPRE a su familiar vinculado: nunca se expone el teléfono del menor. El destinatario tiene que tener teléfono.
 * Todo camino que cree una solicitud a nombre del estudiante (ficha, lista de espera) tiene que pasar por acá.
 */
export async function resolveApplicationContact(
  admin: SupabaseClient,
  params: { studentProfileId: string; isMinor: boolean; studentUserId: string },
): Promise<ApplicationContact> {
  if (params.isMinor) {
    const { data: link } = await admin
      .from("family_links")
      .select("id, family_members(phone)")
      .eq("student_profile_id", params.studentProfileId)
      .eq("status", "active")
      .maybeSingle();
    const familyMember = link?.family_members as unknown as { phone: string | null } | null;
    if (!link || !familyMember?.phone) return { ok: false, error: MINOR_NEEDS_FAMILY_PHONE_MESSAGE };
    return { ok: true, contactTarget: "family_member", familyLinkId: link.id as string };
  }
  const { data: appUser } = await admin.from("users").select("phone").eq("id", params.studentUserId).maybeSingle();
  if (!appUser?.phone) return { ok: false, error: STUDENT_NEEDS_PHONE_MESSAGE };
  return { ok: true, contactTarget: "student", familyLinkId: null };
}
