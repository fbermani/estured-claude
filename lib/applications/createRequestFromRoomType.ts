import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { usdToArs } from "@/lib/mock/exchange";
import { getCurrentExchangeRate } from "@/lib/exchange/rate";
import { calculateFeeEstimate } from "@/lib/applications/fee";
import { resolveReservationMoney, todayIso } from "@/lib/applications/reservationMoney";
import { startDateError } from "@/lib/applications/inputLimits";
import { confirmedEmptyMonthsCharge } from "@/lib/applications/emptyMonths";
import { loadVacancyOutlooks } from "@/lib/residences/vacancy";
import { getResidenceConditions } from "@/lib/residences/conditions";
import { getActivePromotionForType } from "@/lib/residences/promotions";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";
import { determineInitialApplicationStatus } from "@/lib/applications/roomTypeQueue";
import { MONTH_NAMES, minimumStayForStart, monthIndexFromIso } from "@/lib/tarifas/rules";

/**
 * Crea el snapshot original + la solicitud (docs/06 §11.1-11.2), sea
 * que la inicie el estudiante directo (`createApplicationRequest`) o
 * el familiar vía propuesta aprobada (`respondFamilyProposal`). Extraído
 * en el Ciclo 12 para no duplicar esta lógica entre ambos caminos.
 * Desde la migración 0025, matrícula/depósito/ajuste/mes vacío salen de
 * las condiciones de la RESIDENCIA (no del tipo) y quedan congeladas en
 * el snapshot como siempre. El pago inicial a la residencia
 * (`reservation_payment_amount_*`) sale de `lib/reservations/initialPayment.ts`.
 */
export async function createApplicationFromRoomType(
  admin: SupabaseClient,
  params: {
    studentProfileId: string;
    residenceId: string;
    roomTypeId: string;
    roomType: {
      monthly_price_usd: number;
      /** DR89: tarifa en pesos de la residencia cuando anuncia en ARS; sin promoción se congela tal cual en el snapshot. */
      native_monthly_price_ars?: number | null;
    };
    desiredStartDate: string;
    durationMonths: number;
    academicObjective: string;
    initiatedBy: "student" | "family_member";
    contactTarget: "student" | "family_member";
    familyLinkId: string | null;
    familyProposalId: string | null;
    createdByUserId: string;
    actorRole: "student" | "family_member";
    /** Aviso "Quiero cambiar" bajo cuya excepción (DR3) se crea la solicitud, si aplica (`checkReservationWindowOverlap`). */
    stayChangeIntentId?: string | null;
    /** Nota voluntaria del estudiante a esta residencia ("desde dónde te mudás y por qué"); solo se guarda con `stayChangeIntentId`. */
    movingContextNote?: string | null;
    /** DR14: la solicitud nace SIN aceptación del reglamento (propuesta del familiar, lista de espera, menor, o ficha con aceptación a registrar): la residencia no puede avanzarla hasta que exista la fila de aceptación. Solo con la migración 0053 aplicada. */
    regulationPending?: boolean;
    /** DR63 (c): medio de pago de la reserva que el estudiante prefiere (clave del catálogo, ya validada). No vinculante. Solo con la migración 0102 aplicada; `null`/ausente no toca la columna. */
    preferredPaymentMethod?: string | null;
    /** DR94 (P5): variante de tarifa de la solicitud (ya validada por `loadRequestableRoomType`); su precio ya viene en `roomType`. */
    rateVariant?: { id: string; label: string } | null;
  },
): Promise<{ id: string } | { error: string }> {
  // Fecha de ingreso real y desde hoy (hora argentina), por cualquier camino (ficha, propuesta del familiar o lista de espera).
  const dateError = startDateError(params.desiredStartDate, todayIso());
  if (dateError) return { error: dateError };

  // SEG14-02: punto único de entrada. Una residencia pausada/no publicada no recibe solicitudes nuevas por ningún camino
  // (directo, propuesta familiar vieja o lista de espera).
  const { data: residence } = await admin.from("residences").select("status").eq("id", params.residenceId).maybeSingle();
  if (!residence || residence.status !== "verified_active") {
    return { error: "Ya no se pueden enviar solicitudes de reserva a esta residencia." };
  }

  const initialStatus = await determineInitialApplicationStatus(admin, params.roomTypeId);
  if ("error" in initialStatus) return { error: initialStatus.error };

  const conditions = await getResidenceConditions(admin, params.residenceId);
  if (!conditions) return { error: "No pudimos leer las condiciones de la residencia." };
  // DR94 (f): el mínimo que rige es el del mes de ingreso (solo igual o menor al general).
  const minimumStay = minimumStayForStart(conditions.minimumStayMonths, conditions.minimumStayByMonth, params.desiredStartDate);
  if (minimumStay != null && params.durationMonths < minimumStay) {
    const monthIdx = monthIndexFromIso(params.desiredStartDate);
    const seasonal = minimumStay !== conditions.minimumStayMonths && monthIdx !== null;
    return {
      error: seasonal
        ? `Para entrar en ${MONTH_NAMES[monthIdx!]}, esta residencia pide una estadía mínima de ${minimumStay} meses.`
        : `Esta residencia pide una estadía mínima de ${minimumStay} meses.`,
    };
  }

  const rate = await getCurrentExchangeRate();
  const listMonthlyUsd = Number(params.roomType.monthly_price_usd);
  // DR18 t3: promoción vigente (la de mayor %), descuento de matrícula, depósito en meses y pago inicial «solo matrícula».
  // Todo se resuelve en `resolveReservationMoney` (la misma función que usa la previa del cliente) y queda congelado en el snapshot.
  const promotionResult = await getActivePromotionForType(admin, params.residenceId, params.roomTypeId);
  if ("error" in promotionResult) return { error: promotionResult.error };
  const promotion = promotionResult.promotion;
  const money = resolveReservationMoney({
    listMonthlyUsd,
    promotionPercent: promotion?.discountPercent ?? null,
    conditions,
    arsPerUsd: rate.arsPerUsd,
    today: todayIso(),
    // DR94 (d): la matrícula sale del mes de ingreso, no del día de envío.
    startDate: params.desiredStartDate,
  });
  const monthlyPriceUsd = money.monthlyUsd;
  const enrollmentFeeUsd = money.enrollment.listUsd > 0 ? money.enrollment.netUsd : null;
  const depositUsd = money.depositUsd;
  const initialPayment = money.initialPayment;
  // Mes vacío CONFIRMADO (docs/00 DR18 t3, segunda corrección): tramo vacante entre el inicio de la disponibilidad publicada (menos los
  // tramos ocupados) y el ingreso, con parciales. Sin disponibilidad publicada no se cobra («a confirmar»). El cliente nunca manda el monto.
  const today = todayIso();
  const needsVacancy =
    (conditions.emptyMonthChargePercent ?? 0) > 0 && params.desiredStartDate > today;
  const vacancy = needsVacancy ? ((await loadVacancyOutlooks(admin, params.residenceId, [params.roomTypeId], today))[params.roomTypeId] ?? null) : null;
  const emptyMonths = confirmedEmptyMonthsCharge({
    desiredStartDate: params.desiredStartDate,
    monthlyPriceUsd,
    chargePercent: conditions.emptyMonthChargePercent,
    vacancy,
    today,
  });
  // El fee se calcula sobre lo que paga el estudiante: renta con promoción + matrícula ya descontada + mes vacío confirmado.
  const fee = calculateFeeEstimate({
    monthlyPriceUsd,
    durationMonths: params.durationMonths,
    enrollmentFeeUsd,
    emptyMonthsChargeUsd: emptyMonths.chargeUsd,
    arsPerUsd: rate.arsPerUsd,
  });
  // Columnas de «antes/ahora» (migración 0060): solo si hay promoción o descuento, para no tocar el insert de siempre.
  const beforeAfterColumns =
    promotion || money.enrollment.discountPercent > 0
      ? {
          ...(promotion
            ? { list_monthly_price_usd: listMonthlyUsd, promotion_percent: promotion.discountPercent, promotion_id: promotion.id }
            : {}),
          ...(money.enrollment.discountPercent > 0
            ? {
                enrollment_fee_list_usd: money.enrollment.listUsd,
                enrollment_fee_discount_percent: money.enrollment.discountPercent,
              }
            : {}),
        }
      : {};

  try {
    const { data: snapshot, error: snapshotError } = await admin
      .from("application_snapshots")
      .insert({
        snapshot_type: "original",
        residence_id: params.residenceId,
        room_type_id: params.roomTypeId,
        monthly_price_usd: monthlyPriceUsd,
        monthly_price_ars: !promotion && params.roomType.native_monthly_price_ars ? params.roomType.native_monthly_price_ars : usdToArs(monthlyPriceUsd, rate.arsPerUsd),
        exchange_rate_ars_per_usd: rate.arsPerUsd,
        exchange_rate_source: rate.source,
        exchange_rate_date: rate.rateDate,
        initial_duration_months: params.durationMonths,
        enrollment_fee_usd: enrollmentFeeUsd,
        enrollment_fee_ars: enrollmentFeeUsd ? usdToArs(enrollmentFeeUsd, rate.arsPerUsd) : null,
        deposit_usd: depositUsd,
        deposit_ars: depositUsd ? usdToArs(depositUsd, rate.arsPerUsd) : null,
        deposit_excluded_from_fee: true,
        reservation_payment_amount_usd: initialPayment.usd,
        reservation_payment_amount_ars: initialPayment.arsSnapshot,
        adjustment_policy: conditions.adjustmentPolicy,
        fee_base_usd: fee.feeBaseUsd,
        fee_base_ars: fee.feeBaseArs,
        estimated_estured_fee_ars: fee.estimatedFeeArs,
        ...beforeAfterColumns,
        ...(emptyMonths.chargeUsd > 0
          ? { empty_months_charge_usd: emptyMonths.chargeUsd, empty_months_count: emptyMonths.months }
          : {}),
        // DR94: mínimo que rigió (solo con la migración 0126, que trae la columna junto con las grillas).
        ...(conditions.enrollmentByMonthReady && minimumStay != null ? { minimum_stay_applied: minimumStay } : {}),
      })
      .select("id")
      .single();
    if (snapshotError || !snapshot) throw snapshotError;

    const { data: request, error: requestError } = await admin
      .from("application_requests")
      .insert({
        student_profile_id: params.studentProfileId,
        family_link_id: params.familyLinkId,
        family_proposal_id: params.familyProposalId,
        initiated_by: params.initiatedBy,
        contact_target: params.contactTarget,
        residence_id: params.residenceId,
        room_type_id: params.roomTypeId,
        status: initialStatus.status,
        desired_start_date: params.desiredStartDate,
        initial_duration_months: params.durationMonths,
        academic_objective: params.academicObjective,
        snapshot_original_id: snapshot.id,
        created_by_user_id: params.createdByUserId,
        // Solo con el aviso "Quiero cambiar" (DR3): sin él no se tocan estas columnas (migración 0044).
        ...(params.stayChangeIntentId
          ? { stay_change_intent_id: params.stayChangeIntentId, move_context_note: params.movingContextNote ?? null }
          : {}),
        ...(params.regulationPending ? { regulation_acceptance_pending: true } : {}),
        // Solo si eligió uno (DR63 (c), migración 0102): sin preferencia no se toca la columna, así el insert no falla si falta la migración.
        ...(params.preferredPaymentMethod ? { preferred_payment_method: params.preferredPaymentMethod } : {}),
        // DR94 (P5): solo con variante (migración 0126): sin ella no se tocan las columnas.
        ...(params.rateVariant ? { rate_variant_id: params.rateVariant.id, rate_variant_label: params.rateVariant.label } : {}),
      })
      .select("id")
      .single();
    if (requestError || !request) throw requestError;

    await admin.from("application_snapshots").update({ application_request_id: request.id }).eq("id", snapshot.id);

    await admin.from("application_status_events").insert({
      application_request_id: request.id,
      from_status: null,
      to_status: initialStatus.status,
      changed_by_user_id: params.createdByUserId,
      changed_by_role: params.actorRole,
    });

    await createAuditLog(admin, {
      actorUserId: params.createdByUserId,
      actorRole: params.actorRole,
      action: initialStatus.status === "queued_for_place" ? "application_request_queued" : "application_request_submitted",
      entityType: "application_requests",
      entityId: request.id,
      newValue: {
        residence_id: params.residenceId,
        room_type_id: params.roomTypeId,
        contact_target: params.contactTarget,
        ...(params.preferredPaymentMethod ? { preferred_payment_method: params.preferredPaymentMethod } : {}),
        ...(params.rateVariant ? { rate_variant_id: params.rateVariant.id, rate_variant_label: params.rateVariant.label } : {}),
      },
    });

    // Aviso al equipo de la residencia (best-effort). Las solicitudes en cola aún no son visibles: no avisan.
    if (initialStatus.status === "submitted") {
      await notifyResidenceTeam(admin, { residenceId: params.residenceId, event: "new_application", entityId: request.id });
    }

    return { id: request.id };
  } catch (error) {
    console.error("[application] create-from-room-type failed:", error);
    return { error: "No pudimos crear la solicitud. Intentá de nuevo en unos minutos." };
  }
}
