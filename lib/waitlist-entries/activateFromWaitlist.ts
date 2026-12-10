import "server-only";
import { regulationAcceptanceEnabled } from "@/lib/regulations/acceptance";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { ACTIVE_APPLICATION_STATUSES } from "@/lib/applications/types";
import { createApplicationFromRoomType } from "@/lib/applications/createRequestFromRoomType";
import { resolveApplicationContact } from "@/lib/applications/resolveApplicationContact";
import { startDateError } from "@/lib/applications/inputLimits";
import { todayIso } from "@/lib/applications/reservationMoney";
import { loadRequestableRoomType } from "@/lib/availability/loadRequestableRoomType";
import { checkReservationWindowOverlap } from "@/lib/students/reservationWindow";
import { notifyGuardianRegulationPending } from "@/lib/regulations/notifyGuardian";

export type ActivateFromWaitlistResult = { ok: true; applicationId: string } | { ok: false; error: string };

/**
 * Docs/08 §6.10 ("activar solicitud") — convierte el interés pasivo de
 * la lista de espera en una solicitud de reserva real, reusando el mismo
 * helper que la propuesta del familiar aprobada (`createApplicationFromRoomType`).
 *
 * Requiere que la entrada tenga `room_type_id` (no "cualquier tipo") —
 * si el estudiante se anotó sin elegir tipo de habitación, tiene que
 * solicitar directamente desde la ficha de la residencia en vez de
 * "activar" acá; no se inventa un selector de tipo dentro de este flujo.
 */
export async function activateFromWaitlist(
  admin: SupabaseClient,
  params: { waitlistEntryId: string; actorUserId: string; desiredStartDate: string; durationMonths: number },
): Promise<ActivateFromWaitlistResult> {
  const { data: studentProfile } = await admin
    .from("student_profiles")
    .select("id, is_minor, academic_objective")
    .eq("user_id", params.actorUserId)
    .maybeSingle();
  if (!studentProfile) return { ok: false, error: "No encontramos tu perfil de estudiante." };
  if (!studentProfile.academic_objective) {
    return { ok: false, error: "Completá tu objetivo académico en tu perfil antes de activar la solicitud." };
  }

  const { data: entry } = await admin
    .from("waitlist_entries")
    .select("id, student_profile_id, residence_id, room_type_id, status")
    .eq("id", params.waitlistEntryId)
    .maybeSingle();
  if (!entry || entry.student_profile_id !== studentProfile.id) {
    return { ok: false, error: "No encontramos esa entrada en tu lista de espera." };
  }
  if (!["active", "availability_notification_sent"].includes(entry.status)) {
    return { ok: false, error: "Esta entrada ya no está activa." };
  }
  if (!entry.room_type_id) {
    return { ok: false, error: "Esta entrada no tiene un tipo de habitación elegido — enviá tu solicitud de reserva desde la ficha de la residencia." };
  }

  // El mes que se guardó al anotarse puede haber pasado: se avisa antes que cualquier otro control y el formulario deja elegir otra fecha.
  const dateError = startDateError(params.desiredStartDate, todayIso());
  if (dateError) return { ok: false, error: dateError };

  // Docs/00 §17.3 y DR63 (m): si es menor, la residencia contacta a su familiar. Nunca ve el teléfono del menor.
  const contact = await resolveApplicationContact(admin, {
    studentProfileId: studentProfile.id,
    isMinor: studentProfile.is_minor === true,
    studentUserId: params.actorUserId,
  });
  if (!contact.ok) return { ok: false, error: contact.error };

  const { count: activeCount } = await admin
    .from("application_requests")
    .select("*", { count: "exact", head: true })
    .eq("student_profile_id", studentProfile.id)
    .in("status", ACTIVE_APPLICATION_STATUSES);
  if ((activeCount ?? 0) >= 2) {
    return { ok: false, error: "Ya tenés 2 solicitudes activas — es el máximo permitido. Cerrá una antes de activar esta." };
  }

  const overlap = await checkReservationWindowOverlap(admin, {
    studentProfileId: studentProfile.id,
    desiredStartDate: params.desiredStartDate,
    durationMonths: params.durationMonths,
    residenceId: entry.residence_id,
  });
  if (!overlap.ok) return { ok: false, error: overlap.error };

  // Puerta única de disponibilidad (DR69) y de precio. La lista de espera no elige variante (DR94): toma la más barata, con el precio y
  // la etiqueta de la misma fila.
  const requestable = await loadRequestableRoomType(admin, entry.residence_id, entry.room_type_id);
  if (!requestable.ok) return { ok: false, error: requestable.error };

  const result = await createApplicationFromRoomType(admin, {
    studentProfileId: studentProfile.id,
    residenceId: entry.residence_id,
    roomTypeId: entry.room_type_id,
    roomType: { monthly_price_usd: requestable.roomType.monthlyPriceUsd, native_monthly_price_ars: requestable.roomType.nativeMonthlyPriceArs },
    desiredStartDate: params.desiredStartDate,
    durationMonths: params.durationMonths,
    academicObjective: studentProfile.academic_objective,
    initiatedBy: "student",
    contactTarget: contact.contactTarget,
    familyLinkId: contact.familyLinkId,
    familyProposalId: null,
    createdByUserId: params.actorUserId,
    actorRole: "student",
    stayChangeIntentId: overlap.stayChangeIntentId,
    rateVariant: requestable.roomType.variant,
    // DR14: la lista de espera no pide el reglamento; queda pendiente hasta que el estudiante lo lea y acepte.
    regulationPending: await regulationAcceptanceEnabled(admin),
  });
  if ("error" in result) return { ok: false, error: result.error };

  // DR62 c: si el estudiante es menor, su familiar vinculado es quien acepta el reglamento: se le avisa.
  await notifyGuardianRegulationPending(admin, { applicationId: result.id, studentProfileId: studentProfile.id });

  await admin
    .from("waitlist_entries")
    .update({ status: "student_activated_request", removed_at: new Date().toISOString(), removed_by: params.actorUserId })
    .eq("id", entry.id)
    .eq("status", entry.status);

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: "student",
    action: "waitlist_entry_activated",
    entityType: "waitlist_entries",
    entityId: entry.id,
    newValue: { application_id: result.id },
  });

  return { ok: true, applicationId: result.id };
}
