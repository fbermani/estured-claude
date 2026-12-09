import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { notifyResidenceTeam } from "@/lib/residences/notifyResidenceTeam";
import { promoteNextQueuedApplication } from "@/lib/applications/roomTypeQueue";
import { reactivatePausedApplications } from "@/lib/applications/reactivatePausedApplications";
import {
  STUDENT_CANCELLABLE_STATUSES,
  STUDENT_CANCELLED_REASON,
  checkStudentCanCancel,
  isPaymentInformed,
} from "@/lib/applications/studentCancellation";

export type CancelApplicationResult = { ok: true } | { ok: false; error: string };

const STALE = "La solicitud ya cambió de estado. Actualizá la página.";

/**
 * El estudiante cancela su solicitud (`cancelled_by_student`, docs/04 §5.5). Solo el estudiante dueño (el familiar vinculado es de solo lectura, DR4).
 * Update condicional por estado: si otra acción ya la movió, no pisa nada. Con un pago informado no se cancela (lo resuelve Soporte).
 */
export async function cancelApplicationByStudent(
  admin: SupabaseClient,
  params: { applicationId: string; actorUserId: string },
): Promise<CancelApplicationResult> {
  const { data: application } = await admin
    .from("application_requests")
    .select("id, status, student_profile_id, residence_id, room_type_id")
    .eq("id", params.applicationId)
    .maybeSingle();
  if (!application) return { ok: false, error: "No encontramos esa solicitud." };

  const { data: profile } = await admin.from("student_profiles").select("id").eq("user_id", params.actorUserId).maybeSingle();
  if (!profile || profile.id !== application.student_profile_id) return { ok: false, error: "Esta solicitud no te pertenece." };

  let paymentInformed = false;
  if (application.status === "residence_payment_pending") {
    const { data: payment, error: paymentError } = await admin
      .from("external_residence_payments")
      .select("status, student_reported_paid_at, student_proof_file_id")
      .eq("application_request_id", params.applicationId)
      .maybeSingle();
    if (paymentError) return { ok: false, error: "No pudimos verificar el estado del pago. Probá de nuevo en unos minutos." };
    paymentInformed = isPaymentInformed(payment as Parameters<typeof isPaymentInformed>[0]);
  }
  const check = checkStudentCanCancel({ status: application.status as string, paymentInformed });
  if (!check.ok) return check;

  const { data: cancelled, error } = await admin
    .from("application_requests")
    .update({ status: "cancelled_by_student", cancelled_reason: STUDENT_CANCELLED_REASON })
    .eq("id", params.applicationId)
    .eq("status", application.status)
    .in("status", [...STUDENT_CANCELLABLE_STATUSES])
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: "No pudimos cancelar la solicitud. Probá de nuevo en unos minutos." };
  if (!cancelled) return { ok: false, error: STALE };

  await admin.from("application_status_events").insert({
    application_request_id: params.applicationId,
    from_status: application.status,
    to_status: "cancelled_by_student",
    changed_by_user_id: params.actorUserId,
    changed_by_role: "student",
    reason_code: STUDENT_CANCELLED_REASON,
  });
  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: "student",
    action: "application_cancelled_by_student",
    entityType: "application_requests",
    entityId: params.applicationId,
    oldValue: { status: application.status },
    newValue: { status: "cancelled_by_student" },
    reasonCode: STUDENT_CANCELLED_REASON,
  });

  // Aviso neutro a la residencia (sin nombre ni motivo) solo tras la transición real, y liberación de cola y pausadas (docs/04 §5.6).
  await notifyResidenceTeam(admin, { residenceId: application.residence_id as string, event: "application_cancelled_by_student", entityId: params.applicationId });
  if (application.room_type_id) await promoteNextQueuedApplication(admin, application.room_type_id as string);
  await reactivatePausedApplications(admin, application.student_profile_id as string);
  return { ok: true };
}
