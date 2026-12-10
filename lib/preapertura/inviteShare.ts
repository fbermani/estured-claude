import "server-only";
import { cookies } from "next/headers";
import { SITE_URL } from "@/lib/siteUrl";
import { INVITE_TTL_DAYS, isPlausibleInviteToken, resolveInvitation } from "@/lib/preapertura/invitations";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Botón «Avisale por WhatsApp» del familiar. En la base solo vive el hash del token: el link completo solo existe en el momento del alta.
 * Se guarda en una cookie httpOnly del propio navegador del familiar (nunca en la URL ni en el cliente) y «Registro listo» arma el
 * enlace de WhatsApp en el servidor. El familiar manda el mensaje él mismo: EstuRed no escribe al hijo/a.
 */
export const INVITE_SHARE_COOKIE = "er_invite_share";

/** Cookie con el WhatsApp del hijo/a (solo dígitos) en el navegador del familiar: el número no se guarda en la base. */
export const INVITE_PHONE_COOKIE = "er_invite_phone";

export async function rememberInviteForSharing(token: string, studentPhoneE164: string | null = null): Promise<void> {
  try {
    const store = await cookies();
    const options = {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax" as const,
      path: "/preregistro",
      maxAge: INVITE_TTL_DAYS * 86_400,
    };
    store.set(INVITE_SHARE_COOKIE, token, options);
    if (studentPhoneE164) store.set(INVITE_PHONE_COOKIE, studentPhoneE164.replace(/\D/g, ""), options);
  } catch {
    // Mejor esfuerzo: sin cookie el botón no aparece y el mail sigue siendo el camino.
  }
}

export function inviteWhatsAppUrl(token: string, phoneDigits: string | null = null): string {
  const link = `${SITE_URL}/preregistro?invitacion=${encodeURIComponent(token)}`;
  const text = `Hola! Te registré en EstuRed para que tengas tu lugar antes de la apertura. Terminá tu registro acá, tarda 2 minutos: ${link}`;
  const to = phoneDigits && /^[1-9]\d{7,14}$/.test(phoneDigits) ? phoneDigits : "";
  return `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
}

/** Link de WhatsApp para esta sesión: solo si la cookie trae un token vigente que pertenece a este familiar. */
export async function loadInviteWhatsAppUrl(admin: SupabaseClient, familyUserId: string): Promise<string | null> {
  try {
    const token = (await cookies()).get(INVITE_SHARE_COOKIE)?.value;
    if (!isPlausibleInviteToken(token)) return null;
    const resolved = await resolveInvitation(admin, token);
    if (!resolved.ok || resolved.invitation.inviterUserId !== familyUserId) return null;
    return inviteWhatsAppUrl(token, (await cookies()).get(INVITE_PHONE_COOKIE)?.value ?? null);
  } catch {
    return null;
  }
}
