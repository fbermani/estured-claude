import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { saveResidencePrivateDetails } from "@/lib/residences/privateDetails";
import { createNotification } from "@/lib/notifications/createNotification";
import { sendEmail } from "@/lib/email/sendEmail";
import { teamEventMailAllowed } from "@/lib/security/mailQuota";
import { escapeHtml } from "@/lib/email/layout";
import { getAppUrl } from "@/lib/appUrl";
import { pickTeamRecipients } from "@/lib/residences/notifyResidenceTeam";

export type QualityVisibilityStatus = "normal_visibility" | "warning" | "reduced_visibility";

export type SetQualityVisibilityResult = { status: "ok" } | { status: "error"; message: string };

const ACTION_BY_STATUS: Record<QualityVisibilityStatus, string> = {
  warning: "residence_visibility_warning_issued",
  reduced_visibility: "residence_visibility_reduced",
  normal_visibility: "residence_visibility_restored",
};

const withPeriod = (text: string) => (/[.!?…]$/.test(text) ? text : `${text}.`);

/** DR80 (m): tono positivo, sin culpar ni suponer la causa. El motivo lo escribe el admin. */
const NOTIFICATION_COPY: Record<QualityVisibilityStatus, { title: string; body: (residenceName: string, reason: string) => string }> = {
  warning: {
    title: "Tenés un aviso de calidad de EstuRed",
    body: (name, reason) => `Hay un aviso de calidad para ${name}. Motivo: ${withPeriod(reason)} Si tenés dudas, escribí a Soporte.`,
  },
  reduced_visibility: {
    title: "Cambió la visibilidad de tu residencia",
    body: (name, reason) =>
      `Ahora ${name} aparece al final de «Recomendadas», sin ocultarse. Motivo: ${withPeriod(reason)} Si tenés dudas, escribí a Soporte.`,
  },
  normal_visibility: {
    title: "EstuRed restauró la visibilidad normal de tu residencia",
    body: (name, reason) => `${name} volvió a la visibilidad normal. Motivo: ${reason}`,
  },
};

/**
 * Mail de Q7 (DR81 (l)): sin el motivo que escribió el admin, sin nombres de personas ni datos de estudiantes (el mail viaja por un
 * tercero, DR81 (b)); el motivo se ve en la app. No menciona revocaciones. Texto positivo, sin culpar.
 */
const MAIL_COPY: Record<QualityVisibilityStatus, { subject: string; intro: (residenceName: string) => string }> = {
  warning: {
    subject: "EstuRed: tenés un aviso de calidad en tu residencia",
    intro: (name) => `Hay un aviso de calidad para ${name} en EstuRed. Podés ver el detalle en tu panel. Si tenés dudas, escribí a Soporte.`,
  },
  reduced_visibility: {
    subject: "EstuRed: cambió la visibilidad de tu residencia",
    intro: (name) => `Cambió la visibilidad de ${name} en EstuRed. Podés ver el detalle en tu panel. Si tenés dudas, escribí a Soporte.`,
  },
  normal_visibility: {
    subject: "EstuRed: tu residencia volvió a la visibilidad normal",
    intro: (name) => `${name} volvió a la visibilidad normal en EstuRed. Podés ver el detalle en tu panel.`,
  },
};

/**
 * Visibilidad y penalizaciones de calidad (docs/09 §23, migración 0031).
 * Cubre SOLO los 3 estados sin equivalente en `residences.status`
 * (`normal_visibility`/`warning`/`reduced_visibility`) — pausar/suspender/
 * remover de la red ya existen como transiciones de `status` en
 * `/admin/residences` y no se duplican acá. Sin motor de ranking
 * automático (docs §23.2/23.3): esta función solo aplica la decisión
 * manual del admin, auditada y notificada al dueño de residencia.
 */
export async function setQualityVisibilityByAdmin(
  admin: SupabaseClient,
  params: {
    residenceId: string;
    actorUserId: string;
    actorRole: string;
    newStatus: QualityVisibilityStatus;
    reason: string;
  },
): Promise<SetQualityVisibilityResult> {
  const reason = params.reason.trim();
  if (reason.length < 5) return { status: "error", message: "El motivo es obligatorio." };

  const { data: residence } = await admin.from("residences").select("id, name").eq("id", params.residenceId).maybeSingle();
  if (!residence) return { status: "error", message: "Residencia no encontrada." };

  // Ciclo 56: la señal de calidad es interna (no legible con la anon key): vive en `residence_private_details`.
  const error = await saveResidencePrivateDetails(admin, params.residenceId, {
    quality_visibility_status: params.newStatus,
  });
  if (error) {
    console.error("[residences] setQualityVisibilityByAdmin update failed:", error);
    return { status: "error", message: "No pudimos guardar el cambio. Probá de nuevo." };
  }

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: params.actorRole,
    action: ACTION_BY_STATUS[params.newStatus],
    entityType: "residences",
    entityId: params.residenceId,
    newValue: { quality_visibility_status: params.newStatus },
    reasonText: reason,
    source: "admin",
  });

  const copy = NOTIFICATION_COPY[params.newStatus];
  const { data: residenceUsers, error: residenceUsersError } = await admin
    .from("residence_users")
    .select("user_id, role, permissions")
    .eq("residence_id", params.residenceId)
    .eq("is_active", true);
  // El cambio ya quedó guardado y auditado: no se devuelve error (reintentar duplicaría la auditoría). Se loguea que no hubo aviso.
  if (residenceUsersError) {
    console.error("[residences] setQualityVisibilityByAdmin owners query failed, aviso no enviado:", params.residenceId, residenceUsersError.message);
  }
  // Aviso de calidad: es del dueño (mismo criterio que la verificación, DR10); el staff no lo recibe.
  const ownerRows = (residenceUsers ?? []).filter((ru) => ru.role === "owner");
  for (const ru of ownerRows) {
    await createNotification(admin, {
      userId: ru.user_id,
      title: copy.title,
      body: copy.body(residence.name, reason),
      relatedEntityType: "residences",
      relatedEntityId: params.residenceId,
      // DR81 (l), Q7: con categoría sale también el push (la preferencia de cada persona decide).
      category: "requests_reservations",
    });
  }
  await sendQualityVisibilityMails(admin, params.residenceId, residence.name, params.newStatus, ownerRows.map((ru) => ru.user_id as string));

  return { status: "ok" };
}

/** Mail best-effort al dueño activo y no bloqueado: nunca lanza ni deshace el cambio ya aplicado. */
async function sendQualityVisibilityMails(
  admin: SupabaseClient,
  residenceId: string,
  residenceName: string,
  status: QualityVisibilityStatus,
  userIds: string[],
): Promise<void> {
  try {
    if (userIds.length === 0) return;
    const { data: users } = await admin.from("users").select("id, email, is_active, is_blocked").in("id", userIds);
    const recipients = pickTeamRecipients(users ?? []).filter((r) => r.email);
    if (recipients.length === 0 || !(await teamEventMailAllowed(admin, residenceId))) return;
    const copy = MAIL_COPY[status];
    const link = `${getAppUrl()}/residence/${residenceId}`;
    for (const r of recipients) {
      try {
        await sendEmail({
          to: r.email as string,
          subject: copy.subject,
          html: `<p>Hola,</p><p>${escapeHtml(copy.intro(residenceName))}</p><p><a href="${link}">Ir a mi panel</a></p>`,
        });
      } catch (error) {
        console.error("[residences] setQualityVisibilityByAdmin mail failed:", error instanceof Error ? error.message : error);
      }
    }
  } catch (error) {
    console.error("[residences] setQualityVisibilityByAdmin mail failed:", error instanceof Error ? error.message : error);
  }
}

/**
 * Nota interna (docs/09 §23.4) — a diferencia de las acciones de arriba,
 * NO cambia ningún estado ni notifica al dueño de residencia: es
 * exclusivamente una anotación para uso interno del equipo de EstuRed.
 * Reusa `audit_logs.reason_text` como cuerpo de la nota — no hace falta
 * una tabla nueva solo para esto.
 */
export async function addResidenceInternalNote(
  admin: SupabaseClient,
  params: { residenceId: string; actorUserId: string; actorRole: string; note: string },
): Promise<SetQualityVisibilityResult> {
  const note = params.note.trim();
  if (note.length < 5) return { status: "error", message: "La nota es obligatoria." };

  const { data: residence } = await admin.from("residences").select("id").eq("id", params.residenceId).maybeSingle();
  if (!residence) return { status: "error", message: "Residencia no encontrada." };

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: params.actorRole,
    action: "residence_internal_note_added",
    entityType: "residences",
    entityId: params.residenceId,
    reasonText: note,
    source: "admin",
  });

  return { status: "ok" };
}
