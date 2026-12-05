import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { WHATSAPP_CONSENT_LABEL, WHATSAPP_GUARDIAN_LABEL } from "@/lib/legal/clauses";
import { consentVersion } from "@/lib/legal/consentVersion";
import { buildGuardianRequestEmail } from "@/lib/whatsapp/emails";
import { sendEmail } from "@/lib/email/sendEmail";
import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { SITE_URL } from "@/lib/siteUrl";
import { consumeRateLimit, isRateLimited } from "@/lib/security/rateLimit";
import { isMinorByBirthDate } from "@/lib/students/isMinorByBirthDate";
import { sendWhatsApp, whatsappSendConfig, type Outgoing } from "@/lib/whatsapp/client";

/**
 * Teléfono, permiso y envíos (DR86). Todo con service role y SIEMPRE por el `user_id` de la sesión o del alta recién hecha.
 * El teléfono nunca va a logs, auditoría, URLs ni medición.
 */

export type Contact = {
  user_id: string;
  phone_e164: string;
  opted_out_at: string | null;
  guardian_authorized_at: string | null;
};

type Student = { role: string; birth_date: string | null; invited_by_user_id: string | null; registration_number?: number | null };

const CONTACT_COLUMNS = "user_id, phone_e164, opted_out_at, guardian_authorized_at";

export async function loadContact(admin: SupabaseClient, userId: string): Promise<Contact | null> {
  const { data } = await admin.from("whatsapp_contacts").select(CONTACT_COLUMNS).eq("user_id", userId).maybeSingle();
  return data as Contact | null;
}

async function loadPerson(admin: SupabaseClient, userId: string): Promise<Student | null> {
  const { data } = await admin
    .from("preapertura_estudiantes")
    .select("role, birth_date, invited_by_user_id, registration_number")
    .eq("user_id", userId)
    .maybeSingle();
  return data as Student | null;
}

/** Menor de 18 según la fecha de nacimiento HOY: al cumplir 18 deja de necesitar autorización. */
function needsGuardian(person: Student | null): boolean {
  return person?.role === "student" && isMinorByBirthDate(person.birth_date);
}

/** Puerta única de envío: permiso vigente y, si es menor, autorización del familiar. */
export function canMessage(contact: Contact | null, minor: boolean): boolean {
  if (!contact || contact.opted_out_at) return false;
  return !minor || Boolean(contact.guardian_authorized_at);
}

type RequestMeta = { ip: string | null; userAgent: string | null };

/** Guarda número y permiso (fecha, texto y versión). Cambiar de número pide autorización nueva al familiar. */
export async function saveContact(admin: SupabaseClient, userId: string, e164: string, meta: RequestMeta): Promise<boolean> {
  const version = consentVersion("whatsapp_notices");
  const now = new Date().toISOString();
  const { error } = await admin.from("whatsapp_contacts").upsert({
    user_id: userId,
    phone_e164: e164,
    consent_text: WHATSAPP_CONSENT_LABEL,
    consent_version: version,
    consented_at: now,
    opted_out_at: null,
    opted_out_via: null,
    guardian_user_id: null,
    guardian_authorized_at: null,
    guardian_text: null,
    guardian_version: null,
    wa_id: null,
    wa_user_id: null,
    updated_at: now,
  });
  if (error) {
    console.error("[whatsapp] no se guardó el contacto:", error.code ?? "sin código");
    return false;
  }
  await admin.from("consents").insert({
    user_id: userId,
    consent_type: "whatsapp_notices",
    version,
    ip_address: meta.ip,
    user_agent: meta.userAgent,
    metadata: { source: "preapertura", text: WHATSAPP_CONSENT_LABEL },
  });
  return true;
}

/** Después de guardar: si es menor, se pide la autorización al familiar; si no, sale el aviso de registro. Nunca lanza. */
export async function afterContactSaved(admin: SupabaseClient, userId: string): Promise<void> {
  try {
    const person = await loadPerson(admin, userId);
    if (!needsGuardian(person)) {
      await sendWelcomeNotice(admin, userId);
      return;
    }
    if (!person?.invited_by_user_id) return;
    if (!(await consumeRateLimit({ bucket: "wa_guardian_mail", key: userId, windowSeconds: 86_400, max: 1 })).ok) return;
    const { data } = await admin.from("users").select("email").eq("id", person.invited_by_user_id).maybeSingle();
    const email = (data as { email: string } | null)?.email;
    if (email) await sendEmail({ to: email, replyTo: CONTACT_EMAIL, ...buildGuardianRequestEmail({ url: `${SITE_URL}/preregistro/listo` }) });
  } catch (error) {
    console.error("[whatsapp] aviso posterior al alta:", error instanceof Error ? error.name : "sin detalle");
  }
}

/** Plantilla de aviso de registro según el rol. Sin nombre de plantilla configurado no se envía. */
export function welcomeMessage(role: string, registrationNumber: number | null, env: Record<string, string | undefined> = process.env): Outgoing | null {
  const name = (role === "family" ? env.WHATSAPP_TEMPLATE_WELCOME_FAMILY : env.WHATSAPP_TEMPLATE_WELCOME)?.trim();
  if (!name) return null;
  // `hello_world` es la plantilla de ejemplo de Meta (solo para probar): inglés y sin variables.
  if (name === "hello_world") return { type: "template", template: { name, language: { code: "en_US" } } };
  const language = { code: env.WHATSAPP_TEMPLATE_LANGUAGE?.trim() || "es_AR" };
  if (role === "family") return { type: "template", template: { name, language } };
  if (registrationNumber == null) return null;
  return {
    type: "template",
    template: { name, language, components: [{ type: "body", parameters: [{ type: "text", text: String(registrationNumber) }] }] },
  };
}

/** Un solo aviso de registro por cuenta y uno por número por día (cualquiera puede escribir un número ajeno). */
export async function sendWelcomeNotice(admin: SupabaseClient, userId: string): Promise<boolean> {
  if (!whatsappSendConfig()) return false;
  const [contact, person] = await Promise.all([loadContact(admin, userId), loadPerson(admin, userId)]);
  if (!contact || !person || !canMessage(contact, needsGuardian(person))) return false;
  const message = welcomeMessage(person.role, person.registration_number ?? null);
  if (!message || message.type !== "template") return false;

  const { data: previous } = await admin.from("whatsapp_messages").select("id").eq("user_id", userId).eq("kind", "welcome").neq("status", "failed").limit(1);
  if (previous && previous.length > 0) return false;
  const perPhone = { bucket: "wa_welcome_phone", key: contact.phone_e164, windowSeconds: 86_400, max: 1 };
  if (await isRateLimited(perPhone)) return false;

  const sent = await sendWhatsApp(contact.phone_e164, message);
  if (!sent.ok) return false;
  // Se cuenta recién al salir: un envío fallido no bloquea el número por un día.
  await consumeRateLimit(perPhone);
  // El webhook puede haber creado la fila antes: se inserta sin pisar el estado y después se completan los datos propios.
  await admin.from("whatsapp_messages").upsert({ wamid: sent.wamid }, { onConflict: "wamid", ignoreDuplicates: true });
  await admin.from("whatsapp_messages").update({ user_id: userId, kind: "welcome", template: message.template.name }).eq("wamid", sent.wamid);
  await admin.from("whatsapp_contacts").update({ wa_id: sent.waId, wa_user_id: sent.waUserId }).eq("user_id", userId);
  return true;
}

export async function optOut(admin: SupabaseClient, userIds: string[], via: "whatsapp" | "web"): Promise<boolean> {
  if (userIds.length === 0) return true;
  const now = new Date().toISOString();
  const { error } = await admin
    .from("whatsapp_contacts")
    .update({ opted_out_at: now, opted_out_via: via, guardian_authorized_at: null, updated_at: now })
    .in("user_id", userIds)
    .is("opted_out_at", null);
  if (error) return false;
  for (const userId of userIds) {
    await createAuditLog(admin, { actorUserId: userId, actorRole: "student", action: "whatsapp_opted_out", entityType: "users", entityId: userId, newValue: { via } });
  }
  return true;
}

export type PendingAuthorization = { studentUserId: string; phone: string; authorized: boolean };

/** El hijo/a menor invitado por este familiar que pidió avisos. Se busca por `invited_by_user_id` = sesión del familiar. */
export async function loadChildAuthorization(admin: SupabaseClient, familyUserId: string): Promise<PendingAuthorization | null> {
  const { data } = await admin
    .from("preapertura_estudiantes")
    .select("user_id, role, birth_date, invited_by_user_id")
    .eq("invited_by_user_id", familyUserId)
    .eq("role", "student");
  for (const row of (data ?? []) as (Student & { user_id: string })[]) {
    if (!needsGuardian(row)) continue;
    const contact = await loadContact(admin, row.user_id);
    if (contact && !contact.opted_out_at) {
      return { studentUserId: row.user_id, phone: contact.phone_e164, authorized: Boolean(contact.guardian_authorized_at) };
    }
  }
  return null;
}

/** Autoriza o retira la autorización. El hijo/a sale de la sesión del familiar, nunca del formulario. */
export async function setGuardianAuthorization(admin: SupabaseClient, familyUserId: string, authorize: boolean, meta: RequestMeta): Promise<boolean> {
  const child = await loadChildAuthorization(admin, familyUserId);
  if (!child) return false;
  const version = consentVersion("whatsapp_guardian");
  const now = new Date().toISOString();
  const { error } = await admin
    .from("whatsapp_contacts")
    .update(
      authorize
        ? { guardian_user_id: familyUserId, guardian_authorized_at: now, guardian_text: WHATSAPP_GUARDIAN_LABEL, guardian_version: version, updated_at: now }
        : { guardian_authorized_at: null, updated_at: now },
    )
    .eq("user_id", child.studentUserId);
  if (error) return false;
  if (authorize) {
    await admin.from("consents").insert({
      user_id: familyUserId,
      consent_type: "whatsapp_guardian",
      version,
      ip_address: meta.ip,
      user_agent: meta.userAgent,
      metadata: { source: "preapertura", text: WHATSAPP_GUARDIAN_LABEL, student_user_id: child.studentUserId },
    });
  }
  await createAuditLog(admin, {
    actorUserId: familyUserId,
    actorRole: "family_member",
    action: authorize ? "whatsapp_guardian_authorized" : "whatsapp_guardian_revoked",
    entityType: "users",
    entityId: child.studentUserId,
    ipAddress: meta.ip,
    userAgent: meta.userAgent,
  });
  if (authorize) await sendWelcomeNotice(admin, child.studentUserId);
  return true;
}
