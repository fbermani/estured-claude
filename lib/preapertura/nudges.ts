import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { isEmailProviderConfigured, sendEmail } from "@/lib/email/sendEmail";
import { SITE_URL } from "@/lib/siteUrl";
import { INVITE_TTL_DAYS, newInviteToken } from "@/lib/preapertura/invitations";
import { inviteWhatsAppUrl } from "@/lib/preapertura/inviteShare";
import { buildFamilyPendingInviteEmail, buildStudentProfileEmail } from "@/lib/preapertura/nudgeEmails";
import { isMinorByBirthDate } from "@/lib/students/isMinorByBirthDate";
import { sendWhatsApp, whatsappSendConfig, type Outgoing } from "@/lib/whatsapp/client";
import { canMessage, loadContact } from "@/lib/whatsapp/contacts";

/**
 * Avisos de preapertura que dispara el superadmin con confirmación (DR98). Uno solo por persona, tipo y canal
 * (`preapertura_avisos`, unique). La marca va ANTES del envío (dos clics no mandan dos veces) y se libera si el envío falla.
 * WhatsApp solo con permiso vigente (y autorización del familiar si es menor) y con la plantilla configurada; sin plantilla sale solo el mail.
 * El teléfono nunca va a logs.
 */

export const NUDGE_BATCH = 40;

export type NudgeKind = "familiar_invitacion_pendiente" | "estudiante_perfil_incompleto";
type Channel = "email" | "whatsapp";
export type NudgeResult = { email: number; whatsapp: number; failed: number };

type Person = { user_id: string; birth_date: string | null };

async function alreadySent(admin: SupabaseClient, kind: NudgeKind): Promise<Set<string> | null> {
  const { data, error } = await admin.from("preapertura_avisos").select("user_id").eq("kind", kind).eq("channel", "email").limit(5000);
  if (error) return null;
  return new Set((data ?? []).map((r) => (r as { user_id: string }).user_id));
}

async function claim(admin: SupabaseClient, userId: string, kind: NudgeKind, channel: Channel): Promise<boolean> {
  const { error } = await admin.from("preapertura_avisos").insert({ user_id: userId, kind, channel });
  return !error;
}

async function release(admin: SupabaseClient, userId: string, kind: NudgeKind, channel: Channel): Promise<void> {
  await admin.from("preapertura_avisos").delete().eq("user_id", userId).eq("kind", kind).eq("channel", channel);
}

/** Plantilla de WhatsApp por tipo. Sin nombre configurado no se manda WhatsApp (sale solo el mail). */
export function nudgeTemplate(kind: NudgeKind, shareToken: string | null, env: Record<string, string | undefined> = process.env): Outgoing | null {
  const name = (kind === "familiar_invitacion_pendiente" ? env.WHATSAPP_TEMPLATE_FAMILY_PENDING : env.WHATSAPP_TEMPLATE_PROFILE_PENDING)?.trim();
  if (!name) return null;
  const language = { code: env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "es_AR" };
  if (kind === "familiar_invitacion_pendiente") {
    if (!shareToken) return null;
    // Botón con URL dinámica: https://estured.com/preregistro/reenviar/{{1}} (la parte fija vive en la plantilla aprobada por Meta).
    return {
      type: "template",
      template: { name, language, components: [{ type: "button", sub_type: "url", index: "0", parameters: [{ type: "text", text: shareToken }] }] },
    };
  }
  return { type: "template", template: { name, language } };
}

async function sendWhatsAppNudge(admin: SupabaseClient, person: Person, kind: NudgeKind, shareToken: string | null): Promise<boolean> {
  if (!whatsappSendConfig()) return false;
  const message = nudgeTemplate(kind, shareToken);
  if (!message || message.type !== "template") return false;
  const contact = await loadContact(admin, person.user_id);
  const minor = kind === "estudiante_perfil_incompleto" && isMinorByBirthDate(person.birth_date);
  if (!canMessage(contact, minor) || !contact) return false;
  if (!(await claim(admin, person.user_id, kind, "whatsapp"))) return false;
  const sent = await sendWhatsApp(contact.phone_e164, message);
  if (!sent.ok) {
    await release(admin, person.user_id, kind, "whatsapp");
    return false;
  }
  await admin.from("whatsapp_messages").upsert({ wamid: sent.wamid }, { onConflict: "wamid", ignoreDuplicates: true });
  await admin.from("whatsapp_messages").update({ user_id: person.user_id, kind, template: message.template.name }).eq("wamid", sent.wamid);
  return true;
}

async function emailsOf(admin: SupabaseClient, ids: string[]): Promise<Map<string, string> | null> {
  if (ids.length === 0) return new Map();
  const { data, error } = await admin.from("users").select("id, email").in("id", ids);
  if (error) return null;
  return new Map((data as { id: string; email: string }[]).map((u) => [u.id, u.email]));
}

// ── Familiar con la invitación sin canjear ─────────────────────────────────────────────────────────────────────────────

type PendingFamily = Person & { invitation_id: string };

/** Familiares reales (sin pruebas) con una invitación sin canjear y sin este aviso. Incluye vencidas: el aviso renueva el plazo. */
export async function pendingFamilyNudges(admin: SupabaseClient): Promise<PendingFamily[] | null> {
  const [invitations, families, sent] = await Promise.all([
    admin.from("preapertura_invitaciones").select("id, inviter_user_id").is("redeemed_at", null).limit(5000),
    admin.from("preapertura_estudiantes").select("user_id, birth_date").eq("role", "family").eq("is_test", false).limit(5000),
    alreadySent(admin, "familiar_invitacion_pendiente"),
  ]);
  if (invitations.error || families.error || !sent) return null;
  const real = new Map((families.data as Person[]).map((f) => [f.user_id, f]));
  return (invitations.data as { id: string; inviter_user_id: string }[])
    .filter((i) => real.has(i.inviter_user_id) && !sent.has(i.inviter_user_id))
    .map((i) => ({ ...real.get(i.inviter_user_id)!, invitation_id: i.id }));
}

/**
 * Emite un segundo link para la invitación (`share_token_hash`) sin tocar el que ya tiene el hijo/a, y renueva el plazo.
 * El token en claro solo existe en este momento: va en el mail y en el botón de WhatsApp.
 */
async function issueShareToken(admin: SupabaseClient, invitationId: string): Promise<string | null> {
  const { token, hash } = newInviteToken();
  const { data, error } = await admin
    .from("preapertura_invitaciones")
    .update({ share_token_hash: hash, expires_at: new Date(Date.now() + INVITE_TTL_DAYS * 86_400_000).toISOString() })
    .eq("id", invitationId)
    .is("redeemed_at", null)
    .select("id");
  return error || (data ?? []).length !== 1 ? null : token;
}

export async function sendFamilyNudges(admin: SupabaseClient): Promise<NudgeResult | null> {
  const pending = await pendingFamilyNudges(admin);
  if (!pending || !isEmailProviderConfigured()) return null;
  const batch = pending.slice(0, NUDGE_BATCH);
  const emails = await emailsOf(admin, batch.map((p) => p.user_id));
  if (!emails) return null;
  const result: NudgeResult = { email: 0, whatsapp: 0, failed: 0 };
  for (const person of batch) {
    const to = emails.get(person.user_id);
    if (!to || !(await claim(admin, person.user_id, "familiar_invitacion_pendiente", "email"))) continue;
    const token = await issueShareToken(admin, person.invitation_id);
    if (!token) {
      await release(admin, person.user_id, "familiar_invitacion_pendiente", "email");
      result.failed++;
      continue;
    }
    const inviteUrl = `${SITE_URL}/preregistro?invitacion=${encodeURIComponent(token)}`;
    const ok = await sendEmail({ to, replyTo: CONTACT_EMAIL, ...buildFamilyPendingInviteEmail({ inviteUrl, whatsappUrl: inviteWhatsAppUrl(token) }) });
    if (ok) result.email++;
    else {
      result.failed++;
      await release(admin, person.user_id, "familiar_invitacion_pendiente", "email");
      continue;
    }
    if (await sendWhatsAppNudge(admin, person, "familiar_invitacion_pendiente", token)) result.whatsapp++;
  }
  return result;
}

// ── Estudiante sin perfil completo ────────────────────────────────────────────────────────────────────────────────────

/** Estudiantes reales sin perfil (mismo criterio que el panel: sin nombre cargado) y sin este aviso. */
export async function pendingProfileNudges(admin: SupabaseClient): Promise<Person[] | null> {
  const [students, sent] = await Promise.all([
    admin.from("preapertura_estudiantes").select("user_id, birth_date, first_name").eq("role", "student").eq("is_test", false).limit(5000),
    alreadySent(admin, "estudiante_perfil_incompleto"),
  ]);
  if (students.error || !sent) return null;
  return (students.data as (Person & { first_name: string | null })[])
    .filter((s) => !(s.first_name && s.first_name.trim()) && !sent.has(s.user_id))
    .map(({ user_id, birth_date }) => ({ user_id, birth_date }));
}

export async function sendProfileNudges(admin: SupabaseClient): Promise<NudgeResult | null> {
  const pending = await pendingProfileNudges(admin);
  if (!pending || !isEmailProviderConfigured()) return null;
  const batch = pending.slice(0, NUDGE_BATCH);
  const emails = await emailsOf(admin, batch.map((p) => p.user_id));
  if (!emails) return null;
  const result: NudgeResult = { email: 0, whatsapp: 0, failed: 0 };
  const profileUrl = `${SITE_URL}/preregistro/perfil`;
  for (const person of batch) {
    const to = emails.get(person.user_id);
    if (!to || !(await claim(admin, person.user_id, "estudiante_perfil_incompleto", "email"))) continue;
    if (await sendEmail({ to, replyTo: CONTACT_EMAIL, ...buildStudentProfileEmail({ profileUrl }) })) result.email++;
    else {
      result.failed++;
      await release(admin, person.user_id, "estudiante_perfil_incompleto", "email");
      continue;
    }
    if (await sendWhatsAppNudge(admin, person, "estudiante_perfil_incompleto", null)) result.whatsapp++;
  }
  return result;
}
