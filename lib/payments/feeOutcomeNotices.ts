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
 * DR80 (a), (a2), (b), (c), (c2): aviso del RESULTADO del fee a estudiante, familiar vinculado y pagador (app, push y mail, una vez por persona).
 * Sin montos, sin datos de cobro, sin el motivo del admin. El mail no lleva nombres de personas; el aviso in-app al familiar puede nombrar
 * al estudiante. Nunca promete disponibilidad ni culpa. Nunca lanza. El llamador lo invoca SOLO si la reserva u oferta cambió de estado
 * en esa llamada (UPDATE condicional), así un reintento no duplica avisos.
 */
export type FeeOutcome = "confirmed" | "expired" | "unconfirmed_by_admin";
export type FeeOutcomeSubject = { type: "reservations" | "renewal_offers"; id: string };

type Copy = { title: string; body: string };

const CATEGORY: Record<FeeOutcome, NotificationCategory> = { confirmed: "requests_reservations", expired: "deadlines", unconfirmed_by_admin: "deadlines" };

/** Copy puro y testeable. `audience`: `self` (estudiante o pagador, segunda persona) o `family` (tercera persona, nombra al estudiante). */
export function buildFeeOutcomeCopy(params: {
  outcome: FeeOutcome;
  kind: "reservation" | "renewal";
  residenceName: string;
  audience: "self" | "family";
  studentName?: string;
  withReceipt?: boolean;
}): Copy {
  const { outcome, kind, residenceName, audience } = params;
  const thing = kind === "renewal" ? "renovación" : "reserva";
  const who = audience === "family" ? params.studentName ?? "el estudiante" : null;
  if (outcome === "confirmed") {
    const receipt = params.withReceipt ? ` y ya está disponible el comprobante de ${thing}` : "";
    return audience === "family"
      ? { title: `${kind === "renewal" ? "Renovación confirmada" : "Reserva confirmada"} para ${who}`, body: `Se confirmó la ${thing} de ${who} en ${residenceName}${receipt}.` }
      : { title: `Tu ${thing} está confirmada`, body: `Se confirmó tu ${thing} en ${residenceName}${receipt}.` };
  }
  if (outcome === "expired") {
    return audience === "family"
      ? { title: `Venció el plazo del fee de ${who}`, body: `El fee EstuRed de la ${thing} en ${residenceName} no se pagó a tiempo y la ${thing} venció. Escribinos desde Soporte si necesitás ayuda.` }
      : { title: "Venció el plazo del fee EstuRed", body: `El fee EstuRed de la ${thing} en ${residenceName} no se pagó a tiempo y la ${thing} venció. Escribinos desde Soporte si necesitás ayuda.` };
  }
  // DR80 (g4): cierre del admin. Nunca «no se pagó a tiempo»; remite a Soporte.
  return audience === "family"
    ? { title: `No pudimos confirmar el pago del fee de ${who}`, body: `No pudimos confirmar el pago del fee EstuRed de la reserva en ${residenceName} y la reserva se cerró. Escribinos desde Soporte y lo revisamos.` }
    : { title: "No pudimos confirmar el pago del fee", body: `No pudimos confirmar el pago del fee EstuRed de la reserva en ${residenceName} y la reserva se cerró. Escribinos desde Soporte y lo revisamos.` };
}

export async function notifyFeeOutcome(
  admin: SupabaseClient,
  params: { outcome: FeeOutcome; subject: FeeOutcomeSubject; studentProfileId: string; residenceId: string; payerUserId: string | null; withReceipt?: boolean },
): Promise<void> {
  try {
    const kind = params.subject.type === "renewal_offers" ? "renewal" : "reservation";
    const [{ data: residence }, { data: student }, familyIds] = await Promise.all([
      admin.from("residences").select("name").eq("id", params.residenceId).maybeSingle(),
      admin.from("student_profiles").select("user_id").eq("id", params.studentProfileId).maybeSingle(),
      loadActiveFamilyUserIds(admin, params.studentProfileId),
    ]);
    const residenceName = (residence?.name as string | undefined) ?? "la residencia";
    const studentUserId = (student?.user_id as string | undefined) ?? null;
    const studentName = await loadStudentShortName(admin, params.studentProfileId);

    // Una sola vez por persona: estudiante, familiar y pagador pueden coincidir.
    const audienceByUser = new Map<string, "self" | "family">();
    if (studentUserId) audienceByUser.set(studentUserId, "self");
    for (const id of familyIds) if (!audienceByUser.has(id)) audienceByUser.set(id, "family");
    if (params.payerUserId && !audienceByUser.has(params.payerUserId)) audienceByUser.set(params.payerUserId, "self");
    if (audienceByUser.size === 0) return;

    const base = { outcome: params.outcome, kind, residenceName, studentName, withReceipt: params.withReceipt } as const;
    await Promise.all(
      [...audienceByUser].map(([userId, audience]) =>
        createNotification(admin, {
          userId,
          ...buildFeeOutcomeCopy({ ...base, audience }),
          relatedEntityType: params.subject.type,
          relatedEntityId: params.subject.id,
          category: CATEGORY[params.outcome],
        }),
      ),
    );

    if (!isEmailProviderConfigured()) return;
    const { data: users } = await admin.from("users").select("id, email, is_active, is_blocked").in("id", [...audienceByUser.keys()]);
    // El mail es igual para todos y sin nombres de personas.
    const copy = buildFeeOutcomeCopy({ ...base, audience: "self" });
    // Destinos: estudiante, familiar vinculado y pagador tienen rol `student` o `family_member`; app/students/layout.tsx admite ambos
    // y /students/dashboard es el home real de los dos (roleHome), así que un solo destino es válido para todos los destinatarios.
    const html = renderEmail({
      preheader: copy.body,
      title: copy.title,
      hero: "cuenta",
      bodyHtml: emailParagraph(escapeHtml(copy.body)) + emailButton(`${SITE_URL}/students/dashboard`, "Ir a EstuRed"),
      footerNote: "Te llega este mail porque estás vinculado a una reserva en EstuRed.",
    });
    for (const u of (users ?? []) as { email: string | null; is_active: boolean | null; is_blocked: boolean | null }[]) {
      if (u.email && u.is_active !== false && !u.is_blocked) await sendEmail({ to: u.email, subject: `EstuRed: ${copy.title}`, html });
    }
  } catch (error) {
    console.error("[fee-outcome] notifyFeeOutcome failed:", error);
  }
}
