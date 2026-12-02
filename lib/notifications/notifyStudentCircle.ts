import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createNotification } from "@/lib/notifications/createNotification";
import type { NotificationCategory } from "@/lib/notifications/categories";
import { loadActiveFamilyUserIds } from "@/lib/stayChange/recipients";
import { loadStudentShortName } from "@/lib/family/notifyLinkedFamily";
import { isEmailProviderConfigured, sendEmail } from "@/lib/email/sendEmail";
import { emailButton, emailParagraph, escapeHtml, renderEmail } from "@/lib/email/layout";
import { SITE_URL } from "@/lib/siteUrl";

/**
 * DR81 Ola 4: avisa al círculo del estudiante (estudiante, familiar vinculado y pagador) con el mismo criterio en todos los momentos de
 * fee y renovación: app y push siempre, mail solo si el llamador lo pide (hay un plazo o un resultado final), UNA vez por persona
 * (si el estudiante es el pagador, o el familiar es el pagador, recibe un solo aviso) y mails sin nombres de personas, montos ni motivos.
 * El aviso in-app al familiar puede nombrar al estudiante. Nunca lanza: un push o un mail que falla no rompe la acción ni quita el aviso
 * de la app. El llamador lo invoca SOLO tras la transición real (UPDATE condicional), así un reintento no duplica.
 */
export type CircleAudience = "self" | "family";
export type CircleCopy = { title: string; body: string };

export type NotifyStudentCircleParams = {
  studentProfileId: string;
  /** Estudiante (por defecto sí). */
  student?: boolean;
  /** Familiar vinculado activo (por defecto sí). */
  family?: boolean;
  /** Pagador del fee: se suma como `self` solo si `includePayer` y no coincide con otro destinatario. */
  payerUserId?: string | null;
  includePayer?: boolean;
  /** Usuarios que ya recibieron un aviso propio por otra vía (p. ej. el pagador en un flujo viejo). */
  excludeUserIds?: string[];
  /** `self`: segunda persona (estudiante o pagador). `family`: tercera persona; `studentName` nombra al estudiante (en el mail: «tu familiar»). */
  copy: (audience: CircleAudience, studentName: string) => CircleCopy;
  entity: { type: string; id: string };
  category: NotificationCategory;
  /** Con valor, además sale un mail (solo para plazos o resultados finales). */
  mail?: { href: (audience: CircleAudience) => string; cta: string; footerNote: string };
};

export async function notifyStudentCircle(admin: SupabaseClient, params: NotifyStudentCircleParams): Promise<void> {
  try {
    const { data: profile } = await admin.from("student_profiles").select("user_id").eq("id", params.studentProfileId).maybeSingle();
    const studentUserId = (profile?.user_id as string | undefined) ?? null;

    const audienceByUser = new Map<string, CircleAudience>();
    if (params.student !== false && studentUserId) audienceByUser.set(studentUserId, "self");
    if (params.family !== false) {
      for (const id of await loadActiveFamilyUserIds(admin, params.studentProfileId)) if (!audienceByUser.has(id) && id !== studentUserId) audienceByUser.set(id, "family");
    }
    if (params.includePayer && params.payerUserId && !audienceByUser.has(params.payerUserId)) audienceByUser.set(params.payerUserId, "self");
    for (const id of params.excludeUserIds ?? []) audienceByUser.delete(id);
    if (audienceByUser.size === 0) return;

    const studentName = [...audienceByUser.values()].includes("family") ? await loadStudentShortName(admin, params.studentProfileId) : "el estudiante";
    await Promise.all(
      [...audienceByUser].map(([userId, audience]) =>
        createNotification(admin, {
          userId,
          ...params.copy(audience, studentName),
          relatedEntityType: params.entity.type,
          relatedEntityId: params.entity.id,
          category: params.category,
        }),
      ),
    );

    if (!params.mail || !isEmailProviderConfigured()) return;
    const mail = params.mail;
    const { data: users } = await admin.from("users").select("id, email, is_active, is_blocked").in("id", [...audienceByUser.keys()]);
    for (const u of (users ?? []) as { id: string; email: string | null; is_active: boolean | null; is_blocked: boolean | null }[]) {
      const audience = audienceByUser.get(u.id);
      if (!audience || !u.email || u.is_active === false || u.is_blocked) continue;
      const copy = params.copy(audience, "tu familiar");
      const html = renderEmail({
        preheader: copy.body,
        title: copy.title,
        hero: "cuenta",
        bodyHtml: emailParagraph(escapeHtml(copy.body)) + emailButton(`${SITE_URL}${mail.href(audience)}`, mail.cta),
        footerNote: mail.footerNote,
      });
      await sendEmail({ to: u.email, subject: `EstuRed: ${copy.title}`, html });
    }
  } catch (error) {
    console.error("[student-circle] notifyStudentCircle failed:", error);
  }
}
