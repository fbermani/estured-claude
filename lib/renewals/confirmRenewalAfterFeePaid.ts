import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";
import { removeWaitlistEntriesOnConfirmedReservation } from "@/lib/waitlist-entries/removeWaitlistEntriesOnConfirmedReservation";
import { extendResidentStayOnRenewal } from "@/lib/residents/extendResidentStayOnRenewal";
import { insertReceiptWithRetry } from "@/lib/receipts/receiptNumber";
import { getAppUrl } from "@/lib/appUrl";
import { notifyFeeOutcome } from "@/lib/payments/feeOutcomeNotices";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";

type ConfirmRenewalResult =
  | { ok: true; renewalOfferId: string; receiptId: string; verificationCode: string }
  | { ok: false; error: string };

/**
 * Docs/07 §18.1-19.1, docs/12 §13.2 — "Internal Action" invocada al
 * validar el fee de una renovación (admin, manual). Mismo patrón que
 * `confirmReservationAfterFeePaid`, con las mismas dos diferencias
 * deliberadas que `recordRenewalResidencePaymentReceived`: no crea una
 * `reservations` nueva, no descuenta `profile_availability` (el
 * estudiante ya ocupa la plaza). Genera "Comprobante de Renovación
 * Confirmada" en `renewal_receipts` (migración 0016). Factura C real
 * queda `pending_issue`, igual que en la reserva inicial — bloqueada
 * por credenciales de TusFacturas.app, no por este código.
 */
export async function confirmRenewalAfterFeePaid(
  admin: SupabaseClient,
  params: { feePaymentId: string; actorUserId: string | null; actorRole: string },
): Promise<ConfirmRenewalResult> {
  const { data: feePayment } = await admin
    .from("estured_fee_payments")
    .select("id, status, renewal_offer_id, payer_user_id")
    .eq("id", params.feePaymentId)
    .maybeSingle();
  if (!feePayment || !feePayment.renewal_offer_id) {
    return { ok: false, error: "No encontramos el pago del fee de renovación." };
  }

  const { data: offer } = await admin
    .from("renewal_offers")
    .select(
      "id, status, reservation_id, student_profile_id, residence_id, period_start_date, period_end_date, duration_months, monthly_price_usd, monthly_price_ars, adjustment_policy, external_residence_payment_id",
    )
    .eq("id", feePayment.renewal_offer_id)
    .single();
  if (!offer) return { ok: false, error: "No encontramos la oferta de renovación asociada." };

  // DR93 (e): las renovaciones nuevas no tienen pago a la residencia por la plataforma (`external_residence_payment_id` nulo). Solo las
  // aceptadas antes (flujo anterior) exigen que la residencia haya confirmado el pago.
  const legacyResidencePayment = offer.external_residence_payment_id != null;
  if (legacyResidencePayment) {
    const { data: residencePayment } = await admin
      .from("external_residence_payments")
      .select("status")
      .eq("id", offer.external_residence_payment_id)
      .single();
    if (residencePayment?.status !== "reported_received_by_residence") {
      return { ok: false, error: "El pago a la residencia todavía no fue confirmado." };
    }
  }

  // Se lee antes de cualquier escritura: si falta la config, no queda una reserva confirmada sin comprobante.
  const appUrl = getAppUrl();
  const now = new Date();

  // DR80 (a2): UPDATE condicional por estado. Quien pierde la carrera (o reintenta) no repite nada ni avisa de nuevo.
  if (offer.status === "confirmed") {
    // Reintento: el comprobante ya existe. El único llamador (recordRenewalManualFeePayment) solo lee `ok`; receiptId/verificationCode vacíos son inocuos.
    return { ok: true, renewalOfferId: offer.id, receiptId: "", verificationCode: "" };
  }
  const { data: confirmedRows, error: offerError } = await admin
    .from("renewal_offers")
    .update({ status: "confirmed" })
    .eq("id", offer.id)
    .in("status", ["estured_fee_pending", "estured_fee_processing"])
    .select("id");
  if (offerError) return { ok: false, error: "No pudimos confirmar la renovación." };
  if (!confirmedRows || confirmedRows.length === 0) {
    return { ok: false, error: "La renovación cambió de estado mientras se confirmaba. Recargá la pantalla para ver su estado actual." };
  }

  const announceConfirmed = async (withReceipt: boolean) => {
    await notifyFeeOutcome(admin, {
      outcome: "confirmed",
      subject: { type: "renewal_offers", id: offer.id },
      studentProfileId: offer.student_profile_id as string,
      residenceId: offer.residence_id as string,
      payerUserId: (feePayment.payer_user_id as string | null) ?? null,
      withReceipt,
    });
    await notifyResidenceTeam(admin, { residenceId: offer.residence_id as string, event: "renewal_fee_confirmed", entityId: offer.id });
  };

  // Docs/06 §27.8/§08 §6.10: sale automáticamente de otras listas de
  // espera al confirmar una reserva (renovación incluida). Nunca lanza.
  await removeWaitlistEntriesOnConfirmedReservation(admin, { studentProfileId: offer.student_profile_id, reason: "renewal" });

  // Docs/06 §14.2/§15.1: extiende el contrato de la estadía
  // (resident_stays.expected_end_date) al fin del período renovado.
  // Nunca lanza.
  await extendResidentStayOnRenewal(admin, { reservationId: offer.reservation_id, newEndDate: offer.period_end_date });

  const [{ data: student }, { data: residence }, { data: fullFeePayment }] = await Promise.all([
    admin
      .from("student_profiles")
      .select("first_name, last_initial")
      .eq("id", offer.student_profile_id)
      .single(),
    admin.from("residences").select("name, public_area").eq("id", offer.residence_id).single(),
    admin
      .from("estured_fee_payments")
      .select(
        "fee_amount_ars, fee_amount_usd, payment_currency, payer_billing_name, paid_at",
      )
      .eq("id", feePayment.id)
      .single(),
  ]);

  const receiptPayload = {
    renewal_offer_id: offer.id,
    reservation_id: offer.reservation_id,
    issued_at: now.toISOString(),
    student: { first_name: student?.first_name, last_initial: student?.last_initial },
    residence: { name: residence?.name, public_area: residence?.public_area },
    period_start_date: offer.period_start_date,
    period_end_date: offer.period_end_date,
    duration_months: offer.duration_months,
    monthly_price_usd: offer.monthly_price_usd,
    monthly_price_ars: offer.monthly_price_ars,
    adjustment_policy: offer.adjustment_policy,
    // DR93 (e): `false` = la renta y la matrícula se pagan a la residencia por fuera de la plataforma.
    residence_payment_confirmed: legacyResidencePayment,
    estured_fee: {
      amount_ars: fullFeePayment?.fee_amount_ars,
      amount_usd: fullFeePayment?.fee_amount_usd,
      currency: fullFeePayment?.payment_currency,
      paid_at: fullFeePayment?.paid_at,
      // CUIT, condición de IVA y email del pagador NO van en el payload (ver confirmAfterFeePaid.ts).
      payer_billing_name: fullFeePayment?.payer_billing_name,
    },
    disclaimer:
      "EstuRed es una plataforma intermediaria de búsqueda, solicitud, registro y comprobante. No presta directamente el alojamiento ni garantiza la conducta de las partes.",
  };

  // Número y código nuevos en cada intento; reintenta ante colisión del número (23505, hasta 3 veces).
  const {
    data: receipt,
    error: receiptError,
    verificationCode,
    attempts: receiptAttempts,
  } = await insertReceiptWithRetry<{ id: string }>("renewal", ({ receiptNumber, verificationCode }) =>
    admin
      .from("renewal_receipts")
      .insert({
        renewal_offer_id: offer.id,
        status: "issued",
        receipt_number: receiptNumber,
        verification_code: verificationCode,
        qr_code_value: `${appUrl}/verify/${verificationCode}`,
        issued_at: now.toISOString(),
        receipt_payload: receiptPayload,
      })
      .select("id")
      .single(),
  );
  if (receiptError || !receipt) {
    console.error("[renewals] renewal_receipts insert failed:", receiptError);
    // Docs/07 §19.1 (mismo criterio que la reserva inicial): si falla el
    // comprobante, la renovación sigue confirmed — no se revierte.
    await createAuditLog(admin, {
      actorUserId: params.actorUserId,
      actorRole: params.actorRole,
      action: "renewal_receipt_generation_failed",
      entityType: "renewal_offers",
      entityId: offer.id,
      newValue: { attempts: receiptAttempts, error_code: receiptError?.code ?? null },
      source: "system",
    });
    await announceConfirmed(false);
    // DR81 F-11: la renovación quedó confirmada pero sin comprobante; el admin se entera. Nunca lanza.
    await notifyAdminsSafe(admin, {
      title: "Falta generar un comprobante de renovación",
      body: "Una renovación quedó confirmada pero no se pudo generar su comprobante. Revisala en Renovaciones.",
      entityType: "renewal_offers",
      entityId: offer.id,
    });
    return { ok: true, renewalOfferId: offer.id, receiptId: "", verificationCode: "" };
  }

  await admin.from("renewal_offers").update({ renewal_receipt_id: receipt.id }).eq("id", offer.id);
  await admin.from("estured_fee_payments").update({ fiscal_invoice_status: "pending_issue" }).eq("id", feePayment.id);

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: params.actorRole,
    action: "renewal_confirmed",
    entityType: "renewal_offers",
    entityId: offer.id,
    newValue: { renewal_receipt_id: receipt.id, verification_code: verificationCode },
    source: params.actorRole === "admin" || params.actorRole === "superadmin" ? "admin" : "system",
  });

  await announceConfirmed(true);
  return { ok: true, renewalOfferId: offer.id, receiptId: receipt.id, verificationCode };
}
