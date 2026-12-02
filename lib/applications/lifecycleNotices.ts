import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyStudentByProfileId } from "@/lib/notifications/notifyStudent";
import { loadStudentShortName, notifyLinkedFamily } from "@/lib/family/notifyLinkedFamily";
import { notifyResidenceTeam, type ResidenceTeamEvent } from "@/lib/residences/notifyResidenceTeam";
import { loadActiveFamilyUserIds } from "@/lib/stayChange/recipients";
import { isEmailProviderConfigured, sendEmail } from "@/lib/email/sendEmail";
import { emailButton, emailParagraph, escapeHtml, renderEmail } from "@/lib/email/layout";
import { SITE_URL } from "@/lib/siteUrl";
import {
  LIFECYCLE_MAIL_EVENTS,
  lifecycleCategory,
  lifecycleCopy,
  type LifecycleAudience,
  type LifecycleEvent,
} from "@/lib/applications/lifecycleNoticeCopy";

/**
 * Avisos del ciclo de la solicitud (DR81 (d) a (g)): app + push al estudiante y a su familiar vinculado, mail cuando hay plazo o
 * resultado final (una vez por persona, sin nombres, montos ni motivos) y aviso al equipo de la residencia con `notifyResidenceTeam`.
 * Se llama SOLO después de una transición real (update condicional que devolvió la fila), así un reintento no duplica avisos.
 * Nunca lanza: un push o un mail que falla no rompe la acción ni quita el aviso de la app.
 */
const RESIDENCE_EVENT: Partial<Record<LifecycleEvent, ResidenceTeamEvent>> = {
  promoted: "application_promoted_from_queue",
  reactivated: "application_reactivated",
  reopened: "application_reopened",
  expired_no_response: "application_expired_no_response",
  expired_no_payment: "application_expired_no_payment",
  contact_expiring: "application_contact_expiring",
  offer_expired: "application_offer_expired",
};

export type LifecycleRecipients = {
  /** Estudiante (por defecto sí; `reopened` ya tiene su aviso propio con el motivo). */
  student?: boolean;
  /** App y push del familiar (`false` si otro helper ya lo envía, p. ej. `familyMilestones`). El mail del familiar sale igual. */
  familyApp?: boolean;
  /** Equipo de la residencia (`false` si la solicitud todavía no es visible para ella, p. ej. reabierta en cola). */
  residence?: boolean;
};

async function sendMails(admin: SupabaseClient, userIds: string[], copy: { title: string; body: string }, applicationId: string): Promise<void> {
  if (userIds.length === 0 || !isEmailProviderConfigured()) return;
  try {
    const { data, error } = await admin.from("users").select("email").in("id", userIds);
    if (error) {
      console.error("[lifecycle] email lookup failed:", error.code);
      return;
    }
    const html = renderEmail({
      preheader: copy.body,
      title: copy.title,
      hero: "cuenta",
      bodyHtml: emailParagraph(escapeHtml(copy.body)) + emailButton(`${SITE_URL}/students/applications/${applicationId}`, "Ver la solicitud"),
      footerNote: "Te llega este mail por una solicitud de reserva en EstuRed.",
    });
    for (const row of (data ?? []) as { email: string | null }[]) {
      if (row.email) await sendEmail({ to: row.email, subject: copy.title, html });
    }
  } catch (error) {
    console.error("[lifecycle] email failed:", error instanceof Error ? error.message : error);
  }
}

export async function notifyApplicationLifecycle(
  admin: SupabaseClient,
  applicationId: string,
  event: LifecycleEvent,
  recipients: LifecycleRecipients = {},
  options: { deadlineIso?: string | null } = {},
): Promise<void> {
  try {
    const { data: application } = await admin
      .from("application_requests")
      .select("student_profile_id, residence_id, residences(name)")
      .eq("id", applicationId)
      .maybeSingle();
    if (!application?.student_profile_id) return;
    const studentProfileId = application.student_profile_id as string;
    const residenceName = (application.residences as unknown as { name: string } | null)?.name ?? "la residencia";
    const category = lifecycleCategory(event);
    const entity = { relatedEntityType: "application_requests", relatedEntityId: applicationId, category };
    const mail = LIFECYCLE_MAIL_EVENTS.has(event);
    const deadlineIso = options.deadlineIso ?? null;
    const build = (audience: LifecycleAudience, studentName: string) =>
      lifecycleCopy({ event, audience, residenceName, studentName, deadlineIso });

    const { data: profile } = await admin.from("student_profiles").select("user_id").eq("id", studentProfileId).maybeSingle();
    const studentUserId = (profile?.user_id as string | undefined) ?? null;

    if (recipients.student !== false) {
      await notifyStudentByProfileId(admin, studentProfileId, { ...build("student", ""), ...entity });
      if (mail && studentUserId) await sendMails(admin, [studentUserId], build("student", ""), applicationId);
    }

    const familyIds = (await loadActiveFamilyUserIds(admin, studentProfileId)).filter((id) => id !== studentUserId);
    if (familyIds.length > 0) {
      if (recipients.familyApp !== false) {
        const studentName = await loadStudentShortName(admin, studentProfileId);
        await notifyLinkedFamily(admin, studentProfileId, { ...build("family", studentName), ...entity }, { excludeUserIds: studentUserId ? [studentUserId] : [] });
      }
      // En el mail no viaja el nombre del estudiante.
      if (mail) await sendMails(admin, familyIds, build("family", "tu familiar"), applicationId);
    }

    const residenceEvent = RESIDENCE_EVENT[event];
    if (residenceEvent && recipients.residence !== false && application.residence_id) {
      await notifyResidenceTeam(admin, { residenceId: application.residence_id as string, event: residenceEvent, entityId: applicationId });
    }
  } catch (error) {
    console.error("[lifecycle] notifyApplicationLifecycle failed:", error);
  }
}
