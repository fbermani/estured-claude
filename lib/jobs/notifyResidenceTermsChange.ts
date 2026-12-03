import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { createNotification } from "@/lib/notifications/createNotification";
import { sendEmail } from "@/lib/email/sendEmail";
import { escapeHtml } from "@/lib/email/layout";
import { getAppUrl } from "@/lib/appUrl";
import { LEGAL_DOCUMENTS } from "@/lib/legal/versions";
import { teamEventMailAllowed } from "@/lib/security/mailQuota";

export const RESIDENCE_TERMS_NOTICE_ACTION = "residence_terms_change_notified";

/** Copy del aviso Q10 (voseo). Sin nombres, montos ni datos de estudiantes; no promete disponibilidad. */
export function residenceTermsNoticeCopy(effectiveLabel: string) {
  return {
    title: "Actualizamos las Condiciones para residencias",
    body: `Sumamos una sección sobre el registro de las reservas en EstuRed y la visibilidad en la búsqueda. Rige desde el ${effectiveLabel}. Si tenés dudas, escribí a Soporte.`,
    subject: "EstuRed: actualizamos las Condiciones para residencias",
    mailParagraphs: [
      "Actualizamos las Condiciones para residencias de EstuRed.",
      "Sumamos una sección sobre cómo registrar las reservas en la plataforma, sin costo, y cómo eso influye en la visibilidad de tu residencia en la búsqueda.",
      `Para tu residencia, los cambios rigen desde el ${effectiveLabel}.`,
      "Si tenés dudas, escribí a Soporte desde tu panel.",
    ],
  };
}

/**
 * Q10 (DR80 (n), mapa de avisos): avisa a cada dueño de residencia que cambiaron las Condiciones para residencias. La sección 14
 * promete el aviso por email con anticipación. Canal (DR81 (b)): app, push y mail, porque hay una fecha. Un aviso por dueño y por
 * versión, aunque tenga varias residencias (DR80 (c)). El staff no lo recibe: el contrato es del dueño (criterio de DR10).
 *
 * No pide reaceptación ni bloquea nada: el panel no lee `consents`. Se omite al dueño que ya aceptó esta versión al registrarse.
 * Para no repetir, deja primero la marca en `audit_logs` y después avisa (mismo criterio que `notifyExpiringVerifications`).
 * Best-effort: nunca lanza.
 */
export async function notifyResidenceTermsChange(admin: SupabaseClient): Promise<{ notifiedCount: number }> {
  try {
    const doc = LEGAL_DOCUMENTS.residence_terms;
    const { data: ownerRows, error } = await admin
      .from("residence_users")
      .select("user_id, residence_id")
      .eq("role", "owner")
      .eq("is_active", true);
    if (error) {
      console.error("[jobs] notifyResidenceTermsChange owners query failed:", error.code, error.message);
      return { notifiedCount: 0 };
    }

    // Un dueño con varias residencias recibe un solo aviso; la primera residencia sirve de enlace y de cupo de mail.
    const residenceByOwner = new Map<string, string>();
    for (const row of (ownerRows ?? []) as { user_id: string; residence_id: string }[]) {
      if (!residenceByOwner.has(row.user_id)) residenceByOwner.set(row.user_id, row.residence_id);
    }
    if (residenceByOwner.size === 0) return { notifiedCount: 0 };
    const ownerIds = [...residenceByOwner.keys()];

    const [{ data: consents, error: consentError }, { data: notices, error: noticeError }] = await Promise.all([
      admin.from("consents").select("user_id, version").eq("consent_type", "residence_terms").in("user_id", ownerIds),
      admin
        .from("audit_logs")
        .select("entity_id, new_value")
        .eq("action", RESIDENCE_TERMS_NOTICE_ACTION)
        .eq("entity_type", "users")
        .in("entity_id", ownerIds),
    ]);
    if (consentError || noticeError) {
      console.error("[jobs] notifyResidenceTermsChange lookup failed:", consentError?.message ?? noticeError?.message);
      return { notifiedCount: 0 };
    }
    const skip = new Set<string>();
    for (const c of (consents ?? []) as { user_id: string; version: string | null }[]) {
      if (c.version?.startsWith(`${doc.version}+`)) skip.add(c.user_id);
    }
    for (const n of (notices ?? []) as { entity_id: string; new_value: { version?: string } | null }[]) {
      if (n.new_value?.version === doc.version) skip.add(n.entity_id);
    }

    const pending = ownerIds.filter((id) => !skip.has(id));
    if (pending.length === 0) return { notifiedCount: 0 };

    const { data: users } = await admin.from("users").select("id, email, is_active, is_blocked").in("id", pending);
    const userById = new Map(
      ((users ?? []) as { id: string; email: string | null; is_active: boolean | null; is_blocked: boolean | null }[]).map((u) => [u.id, u]),
    );
    const copy = residenceTermsNoticeCopy(doc.effectiveForExistingLabel);
    const appUrl = getAppUrl();

    let notifiedCount = 0;
    for (const ownerId of pending) {
      const user = userById.get(ownerId);
      if (!user || user.is_active === false || user.is_blocked === true) continue;
      const residenceId = residenceByOwner.get(ownerId) as string;

      const logged = await createAuditLog(admin, {
        actorUserId: null,
        actorRole: "system",
        action: RESIDENCE_TERMS_NOTICE_ACTION,
        entityType: "users",
        entityId: ownerId,
        newValue: { version: doc.version, effective_for_existing: doc.effectiveForExisting },
        source: "system",
        isSystemAction: true,
      });
      if (!logged) continue;

      await createNotification(admin, {
        userId: ownerId,
        title: copy.title,
        body: copy.body,
        relatedEntityType: "residence_terms",
        relatedEntityId: residenceId,
        category: "deadlines",
      });

      if (user.email && (await teamEventMailAllowed(admin, residenceId))) {
        const link = `${appUrl}/terms/residencias`;
        const html = `<p>Hola,</p>${copy.mailParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}<p><a href="${link}">Leer las condiciones</a></p>`;
        try {
          await sendEmail({ to: user.email, subject: copy.subject, html });
        } catch (mailError) {
          console.error("[jobs] notifyResidenceTermsChange mail failed:", mailError instanceof Error ? mailError.message : mailError);
        }
      }
      notifiedCount += 1;
    }
    return { notifiedCount };
  } catch (error) {
    console.error("[jobs] notifyResidenceTermsChange failed:", error);
    return { notifiedCount: 0 };
  }
}
