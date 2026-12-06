import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createAuditLog } from "@/lib/audit";
import { assertResidencePermission } from "@/lib/residences/access";
import { deliverStudentSideNotice } from "@/lib/applications/paymentDeadlineNotices";
import type { AlertAudience, Copy } from "@/lib/applications/paymentDeadlineAlerts";
import { PROOF_REQUEST_COOLDOWN_MS, proofRequestAvailableAt } from "@/lib/applications/proofRequestCooldown";

/**
 * «Pedir comprobante» (DR88 (f); docs/07 §16.2b). La residencia le pide al estudiante que adjunte una prueba de un «Ya pagué» que llegó
 * sin comprobante. Un pedido cada 12 h por pago: el tope se aplica con un UPDATE condicional sobre `proof_requested_at` (dos toques
 * simultáneos no mandan dos avisos). El permiso (`payments.residence`) sale de la BASE. No cambia ningún estado: el pago sigue en
 * `student_reported_paid`. Los avisos (app, push y mail; familiar si es menor) no llevan montos ni datos de cobro.
 */

export type RequestProofResult = { ok: true } | { ok: false; error: string };

const NOT_FOUND = "No encontramos esa solicitud.";
const NOT_PENDING = "Esa solicitud no está esperando el pago de la reserva.";
const SAVE_FAILED = "No pudimos pedir el comprobante. Intentá de nuevo en unos minutos.";

/** Texto del aviso según quién lo lee. Sin datos de cobro; no promete disponibilidad. */
export function proofRequestCopy(audience: AlertAudience, residenceName: string): Copy {
  if (audience === "family") {
    return {
      title: "La residencia pidió el comprobante del pago",
      body: `${residenceName} pidió una prueba del pago de la reserva. Adjuntala en la solicitud para que lo puedan confirmar. La solicitud sigue sujeta a confirmación.`,
    };
  }
  if (audience === "minor_student") {
    return {
      title: "La residencia pidió el comprobante del pago",
      body: `${residenceName} pidió una prueba del pago de la reserva. Avisale a tu familiar para que la adjunte en la solicitud. La solicitud sigue sujeta a confirmación.`,
    };
  }
  return {
    title: "La residencia te pidió el comprobante",
    body: `${residenceName} pidió una prueba de tu pago. Adjuntala en la solicitud para que lo puedan confirmar. La solicitud sigue sujeta a confirmación.`,
  };
}

export async function requestPaymentProofCore(
  admin: SupabaseClient,
  params: { actorUserId: string; applicationId: string; now?: Date },
): Promise<RequestProofResult> {
  const now = params.now ?? new Date();
  const { data: app, error: appError } = await admin
    .from("application_requests")
    .select("id, status, residence_id, student_profile_id, contact_target, residences(name)")
    .eq("id", params.applicationId)
    .maybeSingle();
  if (appError) console.error("[request-proof] application read failed:", appError.code, appError.message);
  if (!app) return { ok: false, error: NOT_FOUND };

  const access = await assertResidencePermission(admin, params.actorUserId, app.residence_id as string, "payments.residence");
  if (!access.ok) return { ok: false, error: access.error };
  if (app.status !== "residence_payment_pending") return { ok: false, error: NOT_PENDING };

  const { data: payment, error: paymentError } = await admin
    .from("external_residence_payments")
    .select("id, status, student_proof_file_id, proof_requested_at")
    .eq("application_request_id", params.applicationId)
    .maybeSingle();
  if (paymentError) {
    console.error("[request-proof] payment read failed:", paymentError.code, paymentError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!payment || payment.status !== "student_reported_paid") {
    return { ok: false, error: "Solo podés pedir el comprobante de un pago que el estudiante avisó como hecho." };
  }
  if (payment.student_proof_file_id) return { ok: false, error: "El estudiante ya adjuntó un comprobante." };

  const availableAt = proofRequestAvailableAt(payment.proof_requested_at as string | null, now);
  if (availableAt) return { ok: false, error: capMessage(availableAt, now) };

  const cutoff = new Date(now.getTime() - PROOF_REQUEST_COOLDOWN_MS).toISOString();
  const { data: claimed, error: claimError } = await admin
    .from("external_residence_payments")
    .update({ proof_requested_at: now.toISOString() })
    .eq("id", payment.id)
    .eq("status", "student_reported_paid")
    .is("student_proof_file_id", null)
    .or(`proof_requested_at.is.null,proof_requested_at.lt.${cutoff}`)
    .select("id");
  if (claimError) {
    console.error("[request-proof] claim failed:", claimError.code, claimError.message);
    return { ok: false, error: SAVE_FAILED };
  }
  if (!claimed || claimed.length === 0) {
    return { ok: false, error: "Ya pediste el comprobante hace poco. Esperá la respuesta del estudiante." };
  }

  await createAuditLog(admin, {
    actorUserId: params.actorUserId,
    actorRole: access.actorRole,
    action: "residence_payment_proof_requested",
    entityType: "application_requests",
    entityId: params.applicationId,
    newValue: { payment_status: "student_reported_paid" },
    source: "user",
  });

  const residenceName = (app.residences as unknown as { name: string } | null)?.name ?? "La residencia";
  await deliverStudentSideNotice(admin, {
    applicationId: params.applicationId,
    studentProfileId: app.student_profile_id as string,
    isMinor: app.contact_target === "family_member",
    build: (audience) => proofRequestCopy(audience, residenceName),
  });
  return { ok: true };
}

function capMessage(availableAt: Date, now: Date): string {
  const hours = Math.max(1, Math.ceil((availableAt.getTime() - now.getTime()) / 3_600_000));
  return `Ya pediste el comprobante. Podés volver a pedirlo en ${hours} ${hours === 1 ? "hora" : "horas"}.`;
}
