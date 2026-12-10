import "server-only";
import { notifyFamilyApplicationMilestone } from "@/lib/family/familyMilestones";
import { notifyResidenceProposalResponse } from "@/lib/notifications/notifyResidenceProposalResponse";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { checkStayChangeAdvanceGate } from "@/lib/stayChange/advanceGate";
import { confirmedEmptyMonthsCharge } from "@/lib/applications/emptyMonths";
import { todayIso } from "@/lib/applications/reservationMoney";
import { loadVacancyOutlooks } from "@/lib/residences/vacancy";
import { calculateFeeEstimate } from "@/lib/applications/fee";
import { usdToArs, usdToArsRounded } from "@/lib/mock/exchange";
import { roundCents } from "@/lib/applications/reservationMoney";
import {
  enrollmentPercentForStart,
  minimumStayForStart,
  parseEnrollmentGrid,
  parseMinimumStayGrid,
  shouldRecalculateForNewStart,
} from "@/lib/tarifas/rules";
import { normalizeInitialPaymentMode, resolveNegotiatedInitialPaymentUsd } from "@/lib/reservations/initialPayment";
import { createPendingResidencePayment } from "@/lib/applications/residencePayment";
import { promoteNextQueuedApplication } from "@/lib/applications/roomTypeQueue";
import { reactivatePausedApplications } from "@/lib/applications/reactivatePausedApplications";

export type RecordNegotiationResponseResult = { ok: true } | { ok: false; error: string };

/**
 * legacy DR87: solo filas previas. Ya no se envían propuestas de ajuste; esta función deja responder las que quedaron pendientes.
 *
 * Responder a la propuesta de ajuste (docs/07 §15.5, docs/03 §10ter.7-9).
 *
 * `accepted`: crea snapshot_final combinando lo propuesto (donde no sea
 * null) con lo original (donde la residencia no tocó el campo), y
 * recalcula el fee sobre esos valores finales. `rejected_chose_original`
 * / `rejected_closed`: docs/03 §10ter.8. Encadena `conditions_accepted`
 * → `residence_payment_pending` en la misma operación (docs/04 §5.4:
 * es un estado de tránsito automático, no debe quedar la solicitud
 * parada ahí — ver nota histórica en el server action original).
 *
 * Extraído del server action (Ciclo 21, GAPS.md — mismo patrón aplicado
 * a `markResidencePaymentReceived`/`markFeePaidManually` en el Ciclo 20)
 * para que la lógica de negocio sea testeable sin `next/headers`. El
 * server action mantiene `redirect()` — no puede vivir acá, solo
 * funciona invocado dentro del ciclo de vida real de un Server Action.
 */
const NEGOTIATION_RESPONSES: readonly string[] = ["accepted", "rejected_chose_original", "rejected_closed"];

export async function recordNegotiationResponse(
  admin: SupabaseClient,
  params: {
    applicationId: string;
    response: "accepted" | "rejected_chose_original" | "rejected_closed";
    actorUserId: string;
  },
): Promise<RecordNegotiationResponseResult> {
  // Las server actions reciben este valor del cliente: el tipo de TS no existe en runtime, y la rama final de abajo es un `else`
  // (cualquier otro texto cancelaría la solicitud). Se valida contra la lista cerrada.
  if (!NEGOTIATION_RESPONSES.includes(params.response)) return { ok: false, error: "Respuesta no válida." };
  const { data: application } = await admin
    .from("application_requests")
    .select("id, status, student_profile_id, snapshot_original_id, residence_id, room_type_id, desired_start_date")
    .eq("id", params.applicationId)
    .maybeSingle();
  if (!application) return { ok: false, error: "No encontramos esa solicitud." };

  const { data: studentProfile } = await admin
    .from("student_profiles")
    .select("id")
    .eq("user_id", params.actorUserId)
    .maybeSingle();
  if (!studentProfile || studentProfile.id !== application.student_profile_id) {
    return { ok: false, error: "Esta solicitud no te pertenece." };
  }
  if (application.status !== "offer_pending_student_acceptance") {
    return { ok: false, error: "Esta solicitud no tiene una propuesta pendiente." };
  }

  const { data: proposal } = await admin
    .from("application_negotiation_proposals")
    .select("*")
    .eq("application_request_id", params.applicationId)
    .maybeSingle();
  if (!proposal) return { ok: false, error: "No encontramos la propuesta." };
  if (new Date(proposal.expires_at) < new Date()) {
    return { ok: false, error: "Esta propuesta ya venció." };
  }

  // DR3: una solicitud creada bajo el aviso "Quiero cambiar" no avanza a pago antes de 48 h (supuesto reversible).
  if (params.response !== "rejected_closed") {
    const gate = await checkStayChangeAdvanceGate(admin, { applicationId: params.applicationId, audience: "student" });
    if (!gate.ok) return { ok: false, error: gate.error };
  }

  const { response, applicationId, actorUserId } = params;
  let newStatus: string;
  let snapshotFinalId: string;
  const now = new Date();

  if (response === "accepted") {
    const { data: original } = await admin
      .from("application_snapshots")
      .select("*")
      .eq("id", application.snapshot_original_id)
      .single();

    const monthlyPriceUsd = proposal.proposed_monthly_price_usd ?? original.monthly_price_usd;
    const durationMonths = proposal.proposed_duration_months ?? original.initial_duration_months;
    let enrollmentFeeUsd = proposal.proposed_enrollment_fee_usd ?? original.enrollment_fee_usd;
    let enrollmentFeeArs = proposal.proposed_enrollment_fee_ars ?? original.enrollment_fee_ars;
    // D7/H08: pago inicial del snapshot final (regla en `resolveNegotiatedInitialPaymentUsd`; docs/06 §8.1).
    const { data: residenceRow } = await admin
      .from("residences")
      .select("*")
      .eq("id", application.residence_id)
      .maybeSingle();
    // P11 / DR94 (i): si la propuesta movió el ingreso a otro mes y no fijó la matrícula, matrícula y mínimo se recalculan con el mes
    // nuevo y la grilla de hoy. Solo con la migración 0126 (la fila trae la columna). Nunca bloquea la aceptación.
    const tarifasReady = residenceRow != null && "enrollment_percent_by_month" in residenceRow;
    const newStart = (proposal.proposed_start_date as string | null) ?? null;
    let recalculatedEnrollment: { listUsd: number; percent: number } | null = null;
    let minimumStayApplied: number | null = null;
    if (tarifasReady && newStart) {
      if (
        shouldRecalculateForNewStart({
          originalStart: application.desired_start_date as string | null,
          finalStart: newStart,
          proposedEnrollmentUsd: proposal.proposed_enrollment_fee_usd,
        })
      ) {
        const listUsd = Number(original.enrollment_fee_list_usd ?? original.enrollment_fee_usd ?? 0);
        if (listUsd > 0) {
          const percent = enrollmentPercentForStart(parseEnrollmentGrid(residenceRow.enrollment_percent_by_month), newStart);
          recalculatedEnrollment = { listUsd, percent };
          enrollmentFeeUsd = roundCents(listUsd * (percent / 100));
          enrollmentFeeArs = usdToArs(Number(enrollmentFeeUsd), Number(original.exchange_rate_ars_per_usd));
        }
      }
      minimumStayApplied = minimumStayForStart(
        residenceRow.minimum_stay_months != null ? Number(residenceRow.minimum_stay_months) : null,
        parseMinimumStayGrid(residenceRow.minimum_stay_by_month),
        newStart,
      );
    }
    const initialPaymentUsd = resolveNegotiatedInitialPaymentUsd({
      proposedUsd:
        proposal.proposed_reservation_payment_amount_usd != null
          ? Number(proposal.proposed_reservation_payment_amount_usd)
          : null,
      originalInitialUsd: Number(original.reservation_payment_amount_usd ?? original.monthly_price_usd),
      originalMonthlyUsd: Number(original.monthly_price_usd),
      finalMonthlyUsd: Number(monthlyPriceUsd),
      mode: normalizeInitialPaymentMode(residenceRow?.reservation_initial_payment_mode),
      originalEnrollmentUsd: Number(original.enrollment_fee_usd ?? 0),
      finalEnrollmentUsd: Number(enrollmentFeeUsd ?? 0),
      originalDepositUsd: Number(original.deposit_usd ?? 0),
      finalDepositUsd: Number(proposal.proposed_deposit_usd ?? original.deposit_usd ?? 0),
    });
    // Mes vacío: NO se hereda del original; se recalcula con la ocupación vigente y los datos finales (ingreso, tipo y tarifa
    // acordados). Si cambió el ingreso o el tipo, el resultado puede ser distinto (incluso 0).
    const finalStartDate = (proposal.proposed_start_date as string | null) ?? (application.desired_start_date as string | null) ?? "";
    const finalRoomTypeId = (proposal.proposed_room_type_id as string | null) ?? (application.room_type_id as string);
    const emptyMonthsToday = todayIso();
    const emptyNeeded =
      finalStartDate !== "" &&
      (residenceRow?.empty_month_charge_percent ?? 0) > 0 &&
      finalStartDate > emptyMonthsToday;
    const emptyMonths = confirmedEmptyMonthsCharge({
      desiredStartDate: finalStartDate,
      monthlyPriceUsd: Number(monthlyPriceUsd),
      chargePercent: residenceRow?.empty_month_charge_percent != null ? Number(residenceRow.empty_month_charge_percent) : null,
      vacancy: emptyNeeded
        ? ((await loadVacancyOutlooks(admin, application.residence_id, [finalRoomTypeId], emptyMonthsToday))[finalRoomTypeId] ?? null)
        : null,
      today: emptyMonthsToday,
    });
    const fee = calculateFeeEstimate({
      monthlyPriceUsd: Number(monthlyPriceUsd),
      durationMonths: Number(durationMonths),
      enrollmentFeeUsd: enrollmentFeeUsd ? Number(enrollmentFeeUsd) : null,
      emptyMonthsChargeUsd: emptyMonths.chargeUsd,
      arsPerUsd: Number(original.exchange_rate_ars_per_usd),
    });

    const { data: finalSnapshot, error: snapshotError } = await admin
      .from("application_snapshots")
      .insert({
        application_request_id: applicationId,
        snapshot_type: "final",
        residence_id: application.residence_id,
        room_type_id: proposal.proposed_room_type_id ?? application.room_type_id,
        place_id: proposal.proposed_place_id ?? original.place_id,
        monthly_price_usd: monthlyPriceUsd,
        monthly_price_ars: proposal.proposed_monthly_price_ars ?? original.monthly_price_ars,
        // Docs/06 §11.2: el snapshot_final hereda el tipo de cambio del
        // original — la negociación nunca actualiza la cotización.
        exchange_rate_ars_per_usd: original.exchange_rate_ars_per_usd,
        exchange_rate_source: original.exchange_rate_source,
        exchange_rate_date: original.exchange_rate_date,
        initial_duration_months: durationMonths,
        enrollment_fee_usd: enrollmentFeeUsd,
        enrollment_fee_ars: enrollmentFeeArs,
        deposit_usd: proposal.proposed_deposit_usd ?? original.deposit_usd,
        deposit_ars: proposal.proposed_deposit_ars ?? original.deposit_ars,
        deposit_excluded_from_fee: true,
        reservation_payment_amount_usd: initialPaymentUsd,
        // ARS recalculado con la cotización del original, para que nunca quede desfasado del USD.
        reservation_payment_amount_ars: usdToArsRounded(initialPaymentUsd, Number(original.exchange_rate_ars_per_usd)),
        adjustment_policy: proposal.proposed_adjustment_policy ?? original.adjustment_policy,
        fee_base_usd: fee.feeBaseUsd,
        fee_base_ars: fee.feeBaseArs,
        estimated_estured_fee_ars: fee.estimatedFeeArs,
        // DR18 t3: «antes/ahora» heredado del original (solo las columnas con valor, así no depende de la migración 0060).
        ...Object.fromEntries(
          [
            "list_monthly_price_usd",
            "promotion_percent",
            "promotion_id",
            "enrollment_fee_list_usd",
            "enrollment_fee_discount_percent",
          ]
            .filter((k) => (original as Record<string, unknown>)[k] != null)
            .map((k) => [k, (original as Record<string, unknown>)[k]]),
        ),
        // P11 / DR94 (i): matrícula recalculada con el mes nuevo («antes/ahora» sobre la de lista) y mínimo que rige para ese mes.
        ...(recalculatedEnrollment
          ? {
              enrollment_fee_list_usd: recalculatedEnrollment.listUsd,
              enrollment_fee_discount_percent: 100 - recalculatedEnrollment.percent,
            }
          : {}),
        ...(minimumStayApplied != null ? { minimum_stay_applied: minimumStayApplied } : {}),
        ...(emptyMonths.chargeUsd > 0
          ? { empty_months_charge_usd: emptyMonths.chargeUsd, empty_months_count: emptyMonths.months }
          : {}),
        raw_snapshot: { special_conditions: proposal.special_conditions },
      })
      .select("id")
      .single();
    if (snapshotError || !finalSnapshot) {
      console.error("[negotiation] snapshot_final failed:", snapshotError);
      return { ok: false, error: "No pudimos procesar tu respuesta. Intentá de nuevo." };
    }
    snapshotFinalId = finalSnapshot.id;
    newStatus = "residence_payment_pending";

    // Reclamo atómico (compare-and-set): solo gana quien encuentra la solicitud todavía en `offer_pending_student_acceptance`.
    // Dos respuestas simultáneas (doble clic, dos pestañas) ya no dejan dos snapshots finales ni pagos duplicados.
    const { data: claimed, error: claimError } = await admin
      .from("application_requests")
      .update({
        snapshot_final_id: snapshotFinalId,
        status: newStatus,
        payment_deadline_at: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
        desired_start_date: proposal.proposed_start_date ?? undefined,
        initial_duration_months: durationMonths,
      })
      .eq("id", applicationId)
      .eq("status", "offer_pending_student_acceptance")
      .select("id");
    if (claimError || !claimed || claimed.length === 0) {
      // Perdió la carrera (o falló): se descarta el snapshot huérfano que se acaba de crear.
      await admin.from("application_snapshots").delete().eq("id", snapshotFinalId);
      if (claimError) console.error("[negotiation] claim accepted failed:", claimError);
      return { ok: false, error: "Esta solicitud ya no tiene una propuesta pendiente." };
    }
  } else if (response === "rejected_chose_original") {
    newStatus = "residence_payment_pending";
    const { data: claimed, error: claimError } = await admin
      .from("application_requests")
      .update({
        snapshot_final_id: application.snapshot_original_id,
        status: newStatus,
        payment_deadline_at: new Date(now.getTime() + 48 * 60 * 60 * 1000).toISOString(),
      })
      .eq("id", applicationId)
      .eq("status", "offer_pending_student_acceptance")
      .select("id");
    if (claimError || !claimed || claimed.length === 0) {
      if (claimError) console.error("[negotiation] claim chose_original failed:", claimError);
      return { ok: false, error: "Esta solicitud ya no tiene una propuesta pendiente." };
    }
  } else {
    newStatus = "cancelled_by_student";
    const { data: claimed, error: claimError } = await admin
      .from("application_requests")
      .update({ status: newStatus })
      .eq("id", applicationId)
      .eq("status", "offer_pending_student_acceptance")
      .select("id");
    if (claimError || !claimed || claimed.length === 0) {
      if (claimError) console.error("[negotiation] claim closed failed:", claimError);
      return { ok: false, error: "Esta solicitud ya no tiene una propuesta pendiente." };
    }
  }

  await admin
    .from("application_negotiation_proposals")
    .update({
      student_response: response,
      student_response_at: now.toISOString(),
      student_response_by_user_id: actorUserId,
    })
    .eq("id", proposal.id);

  if (newStatus === "residence_payment_pending") {
    await admin.from("application_status_events").insert({
      application_request_id: applicationId,
      from_status: "offer_pending_student_acceptance",
      to_status: "conditions_accepted",
      changed_by_user_id: actorUserId,
      changed_by_role: "student",
      reason_code: response,
    });
    await admin.from("application_status_events").insert({
      application_request_id: applicationId,
      from_status: "conditions_accepted",
      to_status: "residence_payment_pending",
      changed_by_role: "system",
      reason_text: "Condiciones aceptadas — pago a residencia habilitado automáticamente.",
    });
    await createPendingResidencePayment(admin, {
      applicationId,
      residenceId: application.residence_id,
      studentProfileId: application.student_profile_id,
    });
    // DR4: hito para el familiar vinculado (pago a la residencia pedido).
    await notifyFamilyApplicationMilestone(admin, applicationId, "payment_requested");
  } else {
    await admin.from("application_status_events").insert({
      application_request_id: applicationId,
      from_status: "offer_pending_student_acceptance",
      to_status: newStatus,
      changed_by_user_id: actorUserId,
      changed_by_role: "student",
      reason_code: response,
    });
  }

  await createAuditLog(admin, {
    actorUserId,
    actorRole: "student",
    action: `negotiation_${response}`,
    entityType: "application_requests",
    entityId: applicationId,
  });
  // Aviso a la residencia: el estudiante respondió su propuesta de ajuste. Nunca lanza.
  await notifyResidenceProposalResponse(admin, { applicationId, residenceId: application.residence_id, response: params.response });

  if (newStatus === "cancelled_by_student") {
    if (application.room_type_id) await promoteNextQueuedApplication(admin, application.room_type_id);
    // docs/04 §5.6: si la avanzada se cancela, las pausadas del estudiante se reactivan.
    await reactivatePausedApplications(admin, application.student_profile_id);
  }

  return { ok: true };
}
