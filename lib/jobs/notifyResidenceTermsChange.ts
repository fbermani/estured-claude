import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { createNotification } from "@/lib/notifications/createNotification";
import { sendEmail } from "@/lib/email/sendEmail";
import { escapeHtml } from "@/lib/email/layout";
import { getAppUrl } from "@/lib/appUrl";
import { LEGAL_DOCUMENTS } from "@/lib/legal/versions";
import { teamEventMailAllowed } from "@/lib/security/mailQuota";
import { recordOpsEvent } from "@/lib/ops/record";

export const RESIDENCE_TERMS_NOTICE_ACTION = "residence_terms_change_notified";

const MARKS_TABLE = "residence_terms_notice_marks";
const CHUNK = 100;

type Channel = "app" | "mail";

/** Lee en tandas para no armar URLs enormes con `.in()`. Devuelve `null` si falla alguna tanda. */
async function readInChunks<T>(
  ids: string[],
  label: string,
  query: (chunk: string[]) => PromiseLike<{ data: unknown; error: { code?: string; message: string } | null }>,
): Promise<T[] | null> {
  const rows: T[] = [];
  for (let i = 0; i < ids.length; i += CHUNK) {
    const { data, error } = await query(ids.slice(i, i + CHUNK));
    if (error) {
      console.error(`[jobs] notifyResidenceTermsChange ${label} query failed:`, error.code, error.message);
      return null;
    }
    rows.push(...((data ?? []) as T[]));
  }
  return rows;
}

/** Reclama el canal con INSERT (la PK resuelve las corridas solapadas) antes de enviar. */
async function claim(admin: SupabaseClient, userId: string, version: string, channel: Channel): Promise<boolean> {
  const { error } = await admin.from(MARKS_TABLE).insert({ user_id: userId, version, channel });
  if (error && error.code !== "23505") console.error("[jobs] notifyResidenceTermsChange claim failed:", error.code, error.message);
  return !error;
}

async function release(admin: SupabaseClient, userId: string, version: string, channel: Channel): Promise<void> {
  const { error } = await admin.from(MARKS_TABLE).delete().eq("user_id", userId).eq("version", version).eq("channel", channel);
  if (error) console.error("[jobs] notifyResidenceTermsChange release failed:", error.code, error.message);
}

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
 * Anti-duplicado (migración 0118): una marca por dueño, versión y canal, reclamada ANTES de enviar. Si el canal no se entrega (aviso no
 * guardado, mail rechazado o sin cupo) se libera y la corrida siguiente reintenta solo ese canal. `audit_logs` registra el aviso completo.
 * Sin la tabla no hace nada y lo loguea.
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

    const [consents, notices, marks] = await Promise.all([
      readInChunks<{ user_id: string; version: string | null }>(ownerIds, "consents", (ids) =>
        admin.from("consents").select("user_id, version").eq("consent_type", "residence_terms").in("user_id", ids),
      ),
      readInChunks<{ entity_id: string; new_value: { version?: string } | null }>(ownerIds, "audit", (ids) =>
        admin
          .from("audit_logs")
          .select("entity_id, new_value")
          .eq("action", RESIDENCE_TERMS_NOTICE_ACTION)
          .eq("entity_type", "users")
          .in("entity_id", ids),
      ),
      readInChunks<{ user_id: string; channel: Channel }>(ownerIds, "marks", (ids) =>
        admin.from(MARKS_TABLE).select("user_id, channel").eq("version", doc.version).in("user_id", ids),
      ),
    ]);
    if (!consents || !notices || !marks) return { notifiedCount: 0 };
    const skip = new Set<string>();
    for (const c of consents) {
      if (c.version?.startsWith(`${doc.version}+`)) skip.add(c.user_id);
    }
    for (const n of notices) {
      if (n.new_value?.version === doc.version) skip.add(n.entity_id);
    }
    const marked = new Set(marks.map((m) => `${m.user_id}:${m.channel}`));

    const pending = ownerIds.filter((id) => !skip.has(id));
    if (pending.length === 0) return { notifiedCount: 0 };

    const users = await readInChunks<{ id: string; email: string | null; is_active: boolean | null; is_blocked: boolean | null }>(
      pending,
      "users",
      (ids) => admin.from("users").select("id, email, is_active, is_blocked").in("id", ids),
    );
    if (!users) return { notifiedCount: 0 };
    const userById = new Map(users.map((u) => [u.id, u]));
    const copy = residenceTermsNoticeCopy(doc.effectiveForExistingLabel);
    const appUrl = getAppUrl();

    let notifiedCount = 0;
    for (const ownerId of pending) {
      const user = userById.get(ownerId);
      if (!user || user.is_active === false || user.is_blocked === true) continue;
      const residenceId = residenceByOwner.get(ownerId) as string;
      // Canales requeridos que todavía no constan como entregados. Un reclamo perdido o fallido NO cuenta como entregado.
      const open = new Set<Channel>(user.email ? ["app", "mail"] : ["app"]);
      for (const channel of [...open]) if (marked.has(`${ownerId}:${channel}`)) open.delete(channel);

      if (!marked.has(`${ownerId}:app`) && (await claim(admin, ownerId, doc.version, "app"))) {
        const delivered = await createNotification(admin, {
          userId: ownerId,
          title: copy.title,
          body: copy.body,
          relatedEntityType: "residence_terms",
          relatedEntityId: residenceId,
          category: "deadlines",
        });
        if (delivered) open.delete("app");
        else {
          await release(admin, ownerId, doc.version, "app");
        }
      }

      if (user.email && !marked.has(`${ownerId}:mail`) && (await claim(admin, ownerId, doc.version, "mail"))) {
        let reason: string | null = null;
        try {
          if (!(await teamEventMailAllowed(admin, residenceId))) reason = "sin cupo de mail";
          else {
            const link = `${appUrl}/terms/residencias`;
            const html = `<p>Hola,</p>${copy.mailParagraphs.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}<p><a href="${link}">Leer las condiciones</a></p>`;
            if (!(await sendEmail({ to: user.email, subject: copy.subject, html }))) reason = "el envío falló";
          }
        } catch (mailError) {
          reason = mailError instanceof Error ? mailError.message : String(mailError);
        }
        if (reason === null) open.delete("mail");
        else {
          console.error("[jobs] notifyResidenceTermsChange mail not sent:", ownerId, reason);
          recordOpsEvent({ kind: "failure", flow: "mail", code: "terms_notice_not_sent", userId: ownerId, message: reason });
          await release(admin, ownerId, doc.version, "mail");
        }
      }

      // Si las dos marcas ya estaban y falta la auditoría (corridas partidas), se escribe ahora.
      if (open.size > 0) continue;
      await createAuditLog(admin, {
        actorUserId: null,
        actorRole: "system",
        action: RESIDENCE_TERMS_NOTICE_ACTION,
        entityType: "users",
        entityId: ownerId,
        newValue: { version: doc.version, effective_for_existing: doc.effectiveForExisting },
        source: "system",
        isSystemAction: true,
      });
      notifiedCount += 1;
    }
    return { notifiedCount };
  } catch (error) {
    console.error("[jobs] notifyResidenceTermsChange failed:", error);
    return { notifiedCount: 0 };
  }
}
