import "server-only";
import { regulationAcceptanceEnabled } from "@/lib/regulations/acceptance";
import type { SupabaseClient } from "@supabase/supabase-js";
import { notifyFamilyProposalOutcome } from "@/lib/family/familyMilestones";
import { createAuditLog } from "@/lib/audit";
import { ACTIVE_APPLICATION_STATUSES } from "@/lib/applications/types";
import { createApplicationFromRoomType } from "@/lib/applications/createRequestFromRoomType";
import { loadRequestableRoomType } from "@/lib/availability/loadRequestableRoomType";
import { checkReservationWindowOverlap } from "@/lib/students/reservationWindow";
import { MAX_APPLICATION_TEXT, MAX_REJECTION_REASON, startDateError } from "@/lib/applications/inputLimits";
import { todayIso } from "@/lib/applications/reservationMoney";
import { notifyGuardianRegulationPending } from "@/lib/regulations/notifyGuardian";

export type RecordFamilyProposalResponseResult =
  | { ok: true; applicationId: string | null }
  | { ok: false; error: string };

/**
 * El estudiante aprueba o rechaza la propuesta del familiar (docs/07
 * §9.2-9.3, docs/03 §10bis.3). Al aprobar se pide el objetivo académico
 * acá, no en la propuesta del familiar — ver nota en la migración 0012.
 * `applicationId` viene `null` en el rechazo (no se crea nada).
 *
 * Extraída del server action (Ciclo 21, GAPS.md — mismo patrón aplicado
 * a `markResidencePaymentReceived`/`markFeePaidManually` en el Ciclo 20
 * y `respondNegotiationProposal` en este mismo ciclo) para que la
 * lógica de negocio sea testeable sin `next/headers`.
 */
export async function recordFamilyProposalResponse(
  admin: SupabaseClient,
  params: {
    proposalId: string;
    decision: "approve" | "reject";
    actorUserId: string;
    rejectionReason: string | null;
    academicObjective: string | null;
  },
): Promise<RecordFamilyProposalResponseResult> {
  const { data: studentProfile } = await admin
    .from("student_profiles")
    .select("id")
    .eq("user_id", params.actorUserId)
    .maybeSingle();
  if (!studentProfile) return { ok: false, error: "No encontramos tu perfil de estudiante." };

  const { data: proposal } = await admin
    .from("family_application_proposals")
    .select(
      "id, status, expires_at, student_profile_id, residence_id, room_type_id, family_link_id, desired_start_date, initial_duration_months",
    )
    .eq("id", params.proposalId)
    .maybeSingle();
  if (!proposal || proposal.student_profile_id !== studentProfile.id) {
    return { ok: false, error: "No encontramos esa propuesta." };
  }
  if (proposal.status !== "pending_student_approval") {
    return { ok: false, error: "Esa propuesta ya fue resuelta." };
  }
  if (new Date(proposal.expires_at) < new Date()) {
    return { ok: false, error: "Esta propuesta ya venció." };
  }

  if (params.decision === "reject") {
    if ((params.rejectionReason ?? "").length > MAX_REJECTION_REASON) {
      return { ok: false, error: `El motivo puede tener hasta ${MAX_REJECTION_REASON} caracteres.` };
    }
    // Reclamo atómico: solo resuelve quien la encuentra todavía pendiente (evita doble resolución y avisos duplicados).
    const { data: rejectedRow } = await admin
      .from("family_application_proposals")
      .update({
        status: "rejected_by_student",
        student_response_at: new Date().toISOString(),
        student_response_by_user_id: params.actorUserId,
        rejection_reason: params.rejectionReason,
      })
      .eq("id", params.proposalId)
      .eq("status", "pending_student_approval")
      .select("id");
    if (!rejectedRow || rejectedRow.length === 0) return { ok: false, error: "Esa propuesta ya fue resuelta." };

    await createAuditLog(admin, {
      actorUserId: params.actorUserId,
      actorRole: "student",
      action: "family_proposal_rejected",
      entityType: "family_application_proposals",
      entityId: params.proposalId,
      reasonText: params.rejectionReason ?? undefined,
    });
    await notifyFamilyProposalOutcome(admin, params.proposalId, "rejected");

    return { ok: true, applicationId: null };
  }

  // Aprobar.
  // La fecha la eligió el familiar y acá no se puede cambiar: si ya pasó, hace falta otra propuesta.
  if (startDateError(proposal.desired_start_date, todayIso())) {
    return { ok: false, error: "La fecha de ingreso de esta propuesta ya pasó. Pedile a tu familiar que te mande otra con una fecha nueva." };
  }
  const academicObjective = (params.academicObjective ?? "").trim();
  if (academicObjective.length < 10) {
    return { ok: false, error: "Contanos brevemente tu objetivo académico (obligatorio para el comprobante)." };
  }
  if (academicObjective.length > MAX_APPLICATION_TEXT) {
    return { ok: false, error: `El objetivo académico puede tener hasta ${MAX_APPLICATION_TEXT} caracteres.` };
  }

  const { data: link } = await admin
    .from("family_links")
    .select("id, status, family_members(phone)")
    .eq("id", proposal.family_link_id)
    .maybeSingle();
  const familyMember = link?.family_members as unknown as { phone: string | null } | null;
  if (!link || link.status !== "active") {
    return { ok: false, error: "El vínculo con tu familiar ya no está activo." };
  }
  if (!familyMember?.phone) {
    return { ok: false, error: "Tu familiar necesita tener un teléfono cargado para poder enviar la solicitud de reserva." };
  }

  const { count: activeCount } = await admin
    .from("application_requests")
    .select("*", { count: "exact", head: true })
    .eq("student_profile_id", studentProfile.id)
    .in("status", ACTIVE_APPLICATION_STATUSES);
  if ((activeCount ?? 0) >= 2) {
    return {
      ok: false,
      error: "Ya tenés 2 solicitudes activas — es el máximo permitido. Cerrá una antes de aprobar esta propuesta.",
    };
  }

  // Ciclo 58: aprobar crea una solicitud real, así que rige la misma regla de superposición con reservas vigentes.
  const overlap = await checkReservationWindowOverlap(admin, {
    studentProfileId: studentProfile.id,
    desiredStartDate: proposal.desired_start_date,
    durationMonths: proposal.initial_duration_months,
    residenceId: proposal.residence_id,
  });
  if (!overlap.ok) return { ok: false, error: overlap.error };

  const requestable = await loadRequestableRoomType(admin, proposal.residence_id, proposal.room_type_id);
  if (!requestable.ok) {
    return { ok: false, error: requestable.error };
  }

  // Reclamo atómico antes de crear la solicitud: dos aprobaciones simultáneas ya no generan dos solicitudes.
  const nowIso = new Date().toISOString();
  const { data: claimedRow } = await admin
    .from("family_application_proposals")
    .update({
      status: "approved_by_student",
      student_response_at: nowIso,
      student_response_by_user_id: params.actorUserId,
    })
    .eq("id", params.proposalId)
    .eq("status", "pending_student_approval")
    .select("id");
  if (!claimedRow || claimedRow.length === 0) return { ok: false, error: "Esa propuesta ya fue resuelta." };

  const result = await createApplicationFromRoomType(admin, {
    studentProfileId: studentProfile.id,
    residenceId: proposal.residence_id,
    roomTypeId: proposal.room_type_id,
    roomType: { monthly_price_usd: requestable.roomType.monthlyPriceUsd, native_monthly_price_ars: requestable.roomType.nativeMonthlyPriceArs },
    // DR94: la propuesta del familiar no elige variante; se registra la más barata (supuesto).
    rateVariant: requestable.roomType.variant,
    desiredStartDate: proposal.desired_start_date,
    durationMonths: proposal.initial_duration_months,
    academicObjective,
    initiatedBy: "family_member",
    contactTarget: "family_member",
    familyLinkId: proposal.family_link_id,
    familyProposalId: proposal.id,
    createdByUserId: params.actorUserId,
    actorRole: "student",
    stayChangeIntentId: overlap.stayChangeIntentId,
    // DR14: queda en pausa para la residencia hasta que el estudiante (o su familiar si es menor) lea y acepte el reglamento.
    regulationPending: await regulationAcceptanceEnabled(admin),
  });
  if ("error" in result) {
    // No se creó la solicitud: se libera el reclamo para que pueda reintentar.
    await admin
      .from("family_application_proposals")
      .update({ status: "pending_student_approval", student_response_at: null, student_response_by_user_id: null })
      .eq("id", params.proposalId)
      .eq("status", "approved_by_student");
    return { ok: false, error: result.error };
  }

  // DR62 c: si el estudiante es menor, su familiar vinculado es quien acepta el reglamento: se le avisa.
  await notifyGuardianRegulationPending(admin, { applicationId: result.id, studentProfileId: studentProfile.id });

  await admin
    .from("family_application_proposals")
    .update({ converted_to_application_id: result.id })
    .eq("id", params.proposalId);

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: "student",
    action: "family_proposal_approved",
    entityType: "family_application_proposals",
    entityId: params.proposalId,
    newValue: { converted_to_application_id: result.id },
  });
  await notifyFamilyProposalOutcome(admin, params.proposalId, "approved");

  return { ok: true, applicationId: result.id };
}
