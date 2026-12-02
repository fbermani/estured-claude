import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { reactivatePausedApplications } from "@/lib/applications/reactivatePausedApplications";
import { createNotification } from "@/lib/notifications/createNotification";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";
import { notifyFeeOutcome } from "@/lib/payments/feeOutcomeNotices";

export type ExpiredFee = {
  id: string;
  reservation_id: string | null;
  payer_user_id: string | null;
  /** Columnas del fee a restaurar (compare-and-set sobre `expired`) si no se puede cerrar la reserva u oferta. Sin esto el fee queda `expired`. */
  revertTo?: Record<string, unknown>;
};
export type FeeExpiryResult = { failed: boolean };
export type FeeExpiryCause =
  | { source: "job" }
  | { source: "admin"; actorUserId: string; actorRole: "admin" | "superadmin"; reason: string };

/**
 * DR80 (b), (g4): efectos de un fee que pasó a `expired`, en UN solo lugar (los usan el job y «Dar por no pagado»). El llamador ya
 * hizo el UPDATE condicional del fee; acá se cierra la reserva (o la oferta de renovación), se audita y se avisa a estudiante, familiar,
 * pagador y residencia. Los avisos salen SOLO si la reserva u oferta cambió de estado en esta llamada: un reintento o una carrera no duplican.
 * El texto depende de la causa: `job` = venció el plazo; `admin` = no pudimos confirmar el pago (remite a Soporte). Nunca lanza.
 * Si el UPDATE de la reserva (o de la oferta) falla, el fee vuelve a su estado previo (`fee.revertTo`) sin avisos ni auditoría y se devuelve
 * `{ failed: true }`: así el fee no queda `expired` con la reserva trabada en `pending_estured_fee`.
 */
export async function applyFeeExpiryEffects(admin: SupabaseClient, fee: ExpiredFee, cause: FeeExpiryCause): Promise<FeeExpiryResult> {
  try {
    if (fee.reservation_id) {
      const { data: closed, error } = await admin
        .from("reservations")
        .update({ status: "expired_fee_unpaid" })
        .eq("id", fee.reservation_id)
        .eq("status", "pending_estured_fee")
        .select("student_profile_id, application_request_id, residence_id")
        .maybeSingle();
      if (error) {
        console.error("[fee-expiry] reservation update failed:", error);
        await revertFee(admin, fee);
        return { failed: true };
      }
      // Ya cerrada por otro camino (reintento o carrera): no se repite nada, ni avisos ni auditoría.
      if (!closed) return { failed: false };
      // docs/04 §5.6: la reserva "no se confirmó" → las pausadas del estudiante se reactivan.
      if (closed.student_profile_id) await reactivatePausedApplications(admin, closed.student_profile_id as string);
      await auditExpiry(admin, fee, cause);
      await notifyFeeOutcome(admin, {
        outcome: cause.source === "admin" ? "unconfirmed_by_admin" : "expired",
        subject: { type: "reservations", id: fee.reservation_id },
        studentProfileId: closed.student_profile_id as string,
        residenceId: closed.residence_id as string,
        payerUserId: fee.payer_user_id,
      });
      if (closed.application_request_id && closed.residence_id) {
        await notifyResidenceTeam(admin, {
          residenceId: closed.residence_id as string,
          event: "reservation_fee_expired",
          entityId: closed.application_request_id as string,
        });
      }
      return { failed: false };
    }
    const renewal = await expireRenewalOfferOfFee(admin, fee, cause);
    if (renewal === "failed") await revertFee(admin, fee);
    return { failed: renewal === "failed" };
  } catch (error) {
    console.error("[fee-expiry] applyFeeExpiryEffects failed:", error);
    return { failed: false };
  }
}

/** Compare-and-set: solo restaura si el fee sigue en `expired` (no pisa un pago o cambio posterior). */
async function revertFee(admin: SupabaseClient, fee: ExpiredFee): Promise<void> {
  if (!fee.revertTo) return;
  const { error } = await admin.from("estured_fee_payments").update(fee.revertTo).eq("id", fee.id).eq("status", "expired");
  if (error) console.error("[fee-expiry] no se pudo revertir el fee:", error);
}

async function auditExpiry(admin: SupabaseClient, fee: ExpiredFee, cause: FeeExpiryCause): Promise<void> {
  if (cause.source === "admin") {
    await createAuditLog(admin, {
      actorUserId: cause.actorUserId,
      actorRole: cause.actorRole,
      action: "estured_fee_marked_unpaid_by_admin",
      entityType: "estured_fee_payments",
      entityId: fee.id,
      newValue: { reservation_id: fee.reservation_id },
      reasonText: cause.reason,
      source: "admin",
    });
    return;
  }
  await createAuditLog(admin, {
    actorUserId: null,
    actorRole: "system",
    action: "estured_fee_expired",
    entityType: "estured_fee_payments",
    entityId: fee.id,
    newValue: { reservation_id: fee.reservation_id },
    source: "system",
  });
}

/**
 * Decisión del dueño (2026-11-15, cierra el pendiente de SEG14-01): cuando vence el fee de una renovación, la oferta pasa a
 * `expired_no_student_payment` («Vencida»), se avisa al estudiante (y al pagador, si es otra persona) y al equipo de la residencia, y
 * la residencia tiene que enviar una renovación nueva. Update condicional: solo cierra ofertas que seguían esperando ese fee.
 */
async function expireRenewalOfferOfFee(admin: SupabaseClient, fee: ExpiredFee, cause: FeeExpiryCause): Promise<"closed" | "unchanged" | "failed"> {
  const feeId = fee.id;
  const payerUserId = fee.payer_user_id;
  const { data: offer, error } = await admin
    .from("renewal_offers")
    .update({ status: "expired_no_student_payment" })
    .eq("estured_fee_payment_id", feeId)
    .in("status", ["estured_fee_pending", "estured_fee_processing"])
    .select("id, residence_id, student_profile_id")
    .maybeSingle();
  if (error) {
    console.error("[fee-expiry] renewal offer update failed:", error);
    return "failed";
  }
  if (!offer) return "unchanged";

  await auditExpiry(admin, fee, cause);
  await createAuditLog(admin, {
    actorUserId: null,
    actorRole: "system",
    action: "renewal_offer_expired_fee_unpaid",
    entityType: "renewal_offers",
    entityId: offer.id,
    newValue: { estured_fee_payment_id: feeId },
    source: "system",
  });

  const [{ data: studentProfile }, { data: residence }] = await Promise.all([
    admin.from("student_profiles").select("user_id").eq("id", offer.student_profile_id).maybeSingle(),
    admin.from("residences").select("name").eq("id", offer.residence_id).maybeSingle(),
  ]);
  const residenceName = (residence?.name as string | undefined) ?? "la residencia";
  const recipients = [...new Set([studentProfile?.user_id, payerUserId].filter((id): id is string => !!id))];
  await Promise.all(
    recipients.map((userId) =>
      createNotification(admin, {
        category: "deadlines",
        userId,
        title: "Venció el pago de tu renovación",
        body: `El fee EstuRed de tu renovación en ${residenceName} no se pagó a tiempo. La residencia tiene que enviarte una oferta nueva si quiere renovar.`,
        relatedEntityType: "renewal_offers",
        relatedEntityId: offer.id,
      }),
    ),
  );
  await notifyResidenceTeam(admin, { residenceId: offer.residence_id as string, event: "renewal_fee_expired", entityId: offer.id });
  return "closed";
}
