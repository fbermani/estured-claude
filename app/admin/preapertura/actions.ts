"use server";

import { revalidatePath, revalidateTag } from "next/cache";
import { createAuditLog } from "@/lib/audit";
import { sendInviteMails } from "@/lib/whatsapp/inviteMails";
import { sendInviteReminders } from "@/lib/preapertura/inviteReminders";
import { sendFamilyNudges, sendProfileNudges, type NudgeResult } from "@/lib/preapertura/nudges";
import { COMMUNITY_RAIL_TAG } from "@/lib/preapertura/communityRailData";
import { careerKey, careerList } from "@/lib/preapertura/careers";
import { loadCareerReviews } from "@/lib/preapertura/careersData";
import { getSuperadminSession } from "@/lib/auth/requireAdmin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import type { AdminActionState } from "@/app/admin/solicitudes-alta/actions";

const NO_ACCESS: AdminActionState = { status: "error", message: "No tenés permiso o el servicio no está disponible." };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Marca o desmarca un registro como prueba (DR83 f). Solo superadmin con MFA; queda auditado. */
export async function toggleTestAction(_prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const id = String(formData.get("id") ?? "");
  const table = formData.get("tabla") === "residencias" ? "residence_signup_requests" : "preapertura_estudiantes";
  const value = formData.get("valor") === "1";
  if (!UUID_RE.test(id)) return { status: "error", message: "Registro inválido." };
  const { error } = await admin.from(table).update({ is_test: value }).eq("id", id);
  if (error) return { status: "error", message: "No pudimos guardar la marca. Probá de nuevo." };
  await createAuditLog(admin, {
    actorUserId: user.id,
    actorRole: "superadmin",
    action: value ? "preapertura_marked_test" : "preapertura_unmarked_test",
    entityType: table,
    entityId: id,
    source: "admin",
  });
  revalidatePath("/admin/preapertura");
  return { status: "ok" };
}

/** Aprueba (con el nombre corregido o uno ya existente) o descarta una carrera escrita a mano (DR84). */
export async function reviewCareerAction(_prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const key = careerKey(String(formData.get("texto") ?? ""));
  if (!key || key.length > 160) return { status: "error", message: "Carrera inválida." };

  let name: string | null = null;
  if (formData.get("decision") === "aprobar") {
    const typed = String(formData.get("nombre") ?? "").replace(/\s+/g, " ").trim();
    if (typed.length < 2 || typed.length > 80) return { status: "error", message: "El nombre va de 2 a 80 caracteres." };
    const existing = careerList(await loadCareerReviews(admin)).find((c) => careerKey(c) === careerKey(typed));
    name = existing ?? typed;
  }

  const { error } = await admin
    .from("preapertura_careers")
    .upsert({ typed_key: key, approved_name: name, reviewed_by: user.id, reviewed_at: new Date().toISOString() });
  if (error) return { status: "error", message: "No pudimos guardar la revisión. Probá de nuevo." };
  await createAuditLog(admin, {
    actorUserId: user.id,
    actorRole: "superadmin",
    action: name ? "preapertura_career_approved" : "preapertura_career_rejected",
    entityType: "preapertura_careers",
    entityId: user.id,
    newValue: { typed_key: key, approved_name: name },
    source: "admin",
  });
  revalidateTag(COMMUNITY_RAIL_TAG);
  for (const path of ["/preapertura", "/", "/for-students", "/admin/preapertura"]) revalidatePath(path);
  return { status: "ok" };
}

/** Marca un evento como resuelto (o lo reabre). */
export async function resolveEventAction(_prev: AdminActionState, formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const id = String(formData.get("id") ?? "");
  if (!UUID_RE.test(id)) return { status: "error", message: "Evento inválido." };
  const reopen = formData.get("reabrir") === "1";
  const { error } = await admin
    .from("ops_events")
    .update(reopen ? { resolved_at: null, resolved_by: null } : { resolved_at: new Date().toISOString(), resolved_by: user.id })
    .eq("id", id);
  if (error) return { status: "error", message: "No pudimos actualizar el evento. Probá de nuevo." };
  revalidatePath("/admin/preapertura");
  return { status: "ok" };
}

/** Mail único «sumá tu WhatsApp» a quienes se registraron sin teléfono (DR86). Lo dispara el superadmin con confirmación. */
export async function sendWhatsAppInviteAction(_prev: AdminActionState, _formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const result = await sendInviteMails(admin);
  if (!result) return { status: "error", message: "No pudimos preparar el envío. Probá de nuevo." };
  await createAuditLog(admin, {
    actorUserId: user.id,
    actorRole: "superadmin",
    action: "whatsapp_invite_mails_sent",
    entityType: "users",
    entityId: user.id,
    newValue: result,
    source: "admin",
  });
  revalidatePath("/admin/preapertura");
  return { status: "ok" };
}

/** Recordatorio por mail a las invitaciones familiares pendientes (máximo 2 por invitación, 48 h entre uno y otro). Solo superadmin. */
export async function sendInviteRemindersAction(_prev: AdminActionState, _formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const result = await sendInviteReminders(admin);
  if (!result) return { status: "error", message: "No pudimos preparar el envío. Probá de nuevo." };
  await createAuditLog(admin, {
    actorUserId: user.id,
    actorRole: "superadmin",
    action: "preapertura_invite_reminders_sent",
    entityType: "users",
    entityId: user.id,
    newValue: result,
    source: "admin",
  });
  revalidatePath("/admin/preapertura");
  return { status: "ok", message: `Enviados: ${result.sent}${result.failed ? ` · con error: ${result.failed}` : ""}.` };
}

function nudgeMessage(r: NudgeResult): string {
  return `Mails: ${r.email} · WhatsApp: ${r.whatsapp}${r.failed ? ` · con error: ${r.failed}` : ""}.`;
}

/** Aviso único (mail + WhatsApp si hay permiso y plantilla) a los familiares cuyo hijo/a no completó el registro (DR98). Solo superadmin. */
export async function sendFamilyNudgesAction(_prev: AdminActionState, _formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const result = await sendFamilyNudges(admin);
  if (!result) return { status: "error", message: "No pudimos preparar el envío. Probá de nuevo." };
  await createAuditLog(admin, { actorUserId: user.id, actorRole: "superadmin", action: "preapertura_family_nudges_sent", entityType: "users", entityId: user.id, newValue: result, source: "admin" });
  revalidatePath("/admin/preapertura");
  return { status: "ok", message: nudgeMessage(result) };
}

/** Aviso único (mail + WhatsApp si hay permiso y plantilla) a los estudiantes sin perfil completo (DR98). Solo superadmin. */
export async function sendProfileNudgesAction(_prev: AdminActionState, _formData: FormData): Promise<AdminActionState> {
  const user = await getSuperadminSession();
  const admin = getSupabaseAdmin();
  if (!user || !admin) return NO_ACCESS;
  const result = await sendProfileNudges(admin);
  if (!result) return { status: "error", message: "No pudimos preparar el envío. Probá de nuevo." };
  await createAuditLog(admin, { actorUserId: user.id, actorRole: "superadmin", action: "preapertura_profile_nudges_sent", entityType: "users", entityId: user.id, newValue: result, source: "admin" });
  revalidatePath("/admin/preapertura");
  return { status: "ok", message: nudgeMessage(result) };
}
