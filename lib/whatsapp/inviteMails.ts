import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { isEmailProviderConfigured, sendEmail } from "@/lib/email/sendEmail";
import { SITE_URL } from "@/lib/siteUrl";
import { buildAddPhoneEmail } from "@/lib/whatsapp/emails";

/** Tope por tanda: entra en el tiempo de la función y en la cuota de mails. Se repite hasta llegar a 0 pendientes. */
export const INVITE_BATCH = 40;

/** Versión de Términos con la que el alta empezó a pedir el WhatsApp. Quien aceptó una igual o posterior ya vio el campo. */
const PHONE_FIELD_SINCE_VERSION = "2026-12-04"; // las anteriores a las fechadas son «v0.1-…»

/**
 * Registros ANTERIORES al campo (sin cuentas de prueba), sin teléfono y sin este mail enviado. Se parte de quienes aceptaron una
 * versión vieja de Términos: ante la duda no se manda.
 */
export async function pendingInvites(admin: SupabaseClient): Promise<string[] | null> {
  const [earlier, people, contacts, mailed] = await Promise.all([
    admin.from("consents").select("user_id").eq("consent_type", "terms").or(`version.lt.${PHONE_FIELD_SINCE_VERSION},version.like.v0.*`).limit(5000),
    admin.from("preapertura_estudiantes").select("user_id").eq("is_test", false).order("created_at").limit(5000),
    admin.from("whatsapp_contacts").select("user_id").limit(5000),
    admin.from("whatsapp_invite_mails").select("user_id").limit(5000),
  ]);
  if (earlier.error || people.error || contacts.error || mailed.error) return null;
  const old = new Set(earlier.data.map((row) => (row as { user_id: string }).user_id));
  const skip = new Set([...contacts.data, ...mailed.data].map((row) => (row as { user_id: string }).user_id));
  return people.data.map((row) => (row as { user_id: string }).user_id).filter((id) => old.has(id) && !skip.has(id));
}

export async function sendInviteMails(admin: SupabaseClient): Promise<{ sent: number; failed: number } | null> {
  const pending = await pendingInvites(admin);
  if (!pending || !isEmailProviderConfigured()) return null;
  const { data, error } = await admin.from("users").select("id, email").in("id", pending.slice(0, INVITE_BATCH));
  if (error) return null;
  let sent = 0;
  let failed = 0;
  for (const user of data as { id: string; email: string }[]) {
    // La marca va primero: dos clics simultáneos no mandan dos mails. Si el envío falla, se libera.
    const { error: mark } = await admin.from("whatsapp_invite_mails").insert({ user_id: user.id });
    if (mark) continue;
    if (await sendEmail({ to: user.email, replyTo: CONTACT_EMAIL, ...buildAddPhoneEmail({ url: `${SITE_URL}/preregistro/listo` }) })) sent++;
    else {
      failed++;
      await admin.from("whatsapp_invite_mails").delete().eq("user_id", user.id);
    }
  }
  return { sent, failed };
}
