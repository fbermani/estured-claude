import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { notifyStudentCircle } from "@/lib/notifications/notifyStudentCircle";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";

export type RespondRenewalOfferResult = { ok: true } | { ok: false; error: string };

/**
 * Docs/12 §13.2, docs/05 §14 (solo el estudiante acepta/rechaza — el
 * familiar puede pagar el fee más adelante, pero no responde en su
 * nombre). DR93 (e), docs/04 §12.4: en la renovación no hay pago a la
 * residencia por la plataforma (el estudiante le paga en persona). Al
 * aceptar, crea el fee EstuRed (48 h) y la oferta pasa directo a
 * `estured_fee_pending`; no se crea `external_residence_payments`.
 */
export async function respondRenewalOffer(
  admin: SupabaseClient,
  params: { renewalOfferId: string; response: "accepted" | "rejected"; actorUserId: string },
): Promise<RespondRenewalOfferResult> {
  const { data: offer } = await admin
    .from("renewal_offers")
    .select("id, status, student_profile_id, residence_id, acceptance_deadline_at, fee_base_usd, fee_base_ars, estimated_estured_fee_ars")
    .eq("id", params.renewalOfferId)
    .maybeSingle();
  if (!offer) return { ok: false, error: "No encontramos esa oferta." };

  const { data: studentProfile } = await admin
    .from("student_profiles")
    .select("id")
    .eq("user_id", params.actorUserId)
    .maybeSingle();
  if (!studentProfile || studentProfile.id !== offer.student_profile_id) {
    return { ok: false, error: "Esta oferta no te pertenece." };
  }

  if (offer.status !== "sent" && offer.status !== "viewed") {
    return { ok: false, error: "Esta oferta no está pendiente de respuesta." };
  }
  if (new Date(offer.acceptance_deadline_at) < new Date()) {
    return { ok: false, error: "El plazo para responder esta oferta ya venció." };
  }

  const now = new Date();
  const accepted = params.response === "accepted";

  // DR93 (e): aceptar crea el fee antes de mover la oferta, para que `estured_fee_pending` siempre tenga su fee. Docs/07 §15.5: la oferta
  // no queda parada en `accepted_by_student`, pasa directo al fee.
  let feePaymentId: string | null = null;
  if (accepted) {
    const { data: feePayment, error: feeError } = await admin
      .from("estured_fee_payments")
      .insert({
        renewal_offer_id: offer.id,
        payer_user_id: params.actorUserId,
        beneficiary_student_profile_id: offer.student_profile_id,
        status: "pending_payment_method",
        fee_base_usd: offer.fee_base_usd,
        fee_base_ars: offer.fee_base_ars,
        fee_amount_ars: offer.estimated_estured_fee_ars,
        expires_at: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
      })
      .select("id")
      .single();
    if (feeError || !feePayment) {
      console.error("[renewals] respondRenewalOffer fee insert failed:", feeError);
      return { ok: false, error: "No pudimos registrar tu respuesta. Intentá de nuevo." };
    }
    feePaymentId = feePayment.id as string;
  }
  const discardFee = async () => {
    if (!feePaymentId) return;
    const { error: deleteError } = await admin.from("estured_fee_payments").delete().eq("id", feePaymentId);
    if (deleteError) console.error("[renewals] discarding fee failed:", deleteError);
  };

  // UPDATE condicional (DR81 R5): solo gana quien todavía encuentra la oferta pendiente; un doble clic no responde ni avisa dos veces.
  const { data: updatedRows, error } = await admin
    .from("renewal_offers")
    .update(
      accepted
        ? { status: "estured_fee_pending", accepted_at: now.toISOString(), estured_fee_payment_id: feePaymentId }
        : { status: "rejected_by_student", accepted_at: null },
    )
    .eq("id", offer.id)
    .in("status", ["sent", "viewed"])
    .select("id");
  if (error) {
    console.error("[renewals] respondRenewalOffer update failed:", error);
    await discardFee();
    return { ok: false, error: "No pudimos registrar tu respuesta. Intentá de nuevo." };
  }
  if (!updatedRows || updatedRows.length === 0) {
    await discardFee();
    return { ok: false, error: "Esta oferta no está pendiente de respuesta." };
  }

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: "student",
    action: accepted ? "renewal_offer_accepted_by_student" : "renewal_offer_rejected_by_student",
    entityType: "renewal_offers",
    entityId: offer.id,
    newValue: accepted ? { estured_fee_payment_id: feePaymentId } : undefined,
    source: "user",
  });

  // DR81 R5: avisa a quien todavía no lo sabe. El estudiante respondió (lo sabe); se entera el familiar vinculado y la residencia.
  // Con mail: es el resultado final de la oferta. Nunca lanzan.
  await notifyStudentCircle(admin, {
    studentProfileId: offer.student_profile_id,
    student: false,
    entity: { type: "renewal_offers", id: offer.id },
    category: "requests_reservations",
    copy: (_audience, studentName) => ({
      title: accepted ? "Aceptaron la oferta de renovación" : "Respondieron la oferta de renovación",
      body: accepted
        ? `${studentName} aceptó la oferta de renovación. Falta abonar el fee de EstuRed para confirmarla.`
        : `${studentName} decidió no renovar con esta oferta. Podés seguir buscando otras opciones en EstuRed.`,
    }),
    mail: { href: () => `/students/renewals/${offer.id}`, cta: "Ver en EstuRed", footerNote: "Recibís este aviso porque estás vinculado a un estudiante en EstuRed." },
  });
  if (accepted) {
    // DR81 R7: el estudiante sabe que aceptó, pero no que tiene 48 h para el fee: por eso lleva mail. Sin montos. Nunca lanzan.
    await notifyStudentCircle(admin, {
      studentProfileId: offer.student_profile_id,
      family: false,
      entity: { type: "renewal_offers", id: offer.id },
      category: "payments_fee",
      copy: () => ({
        title: "Tu renovación está casi lista",
        body: "Falta abonar el fee de EstuRed para confirmar la renovación: tenés 48 horas. La renta y la matrícula se pagan directo a la residencia, como venís haciendo.",
      }),
      mail: { href: () => `/students/renewals/${offer.id}`, cta: "Pagar el fee", footerNote: "Recibís este aviso porque tenés una renovación en curso en EstuRed." },
    });
    await notifyAdminsSafe(admin, {
      title: "Una renovación debe abonar el fee EstuRed",
      body: "Un estudiante aceptó una oferta de renovación. El fee EstuRed quedó pendiente.",
      entityType: "renewal_offers",
      entityId: offer.id,
    });
  }
  await notifyResidenceTeam(admin, {
    residenceId: offer.residence_id,
    event: accepted ? "renewal_offer_accepted" : "renewal_offer_rejected",
    entityId: offer.id,
  });

  return { ok: true };
}
