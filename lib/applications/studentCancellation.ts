/**
 * Cancelación de la solicitud por el estudiante (docs/04 §5.5: `cancelled_by_student` antes de confirmar). Lógica PURA, sin acceso a datos.
 * Estados desde los que docs/04 lo permite. `residence_payment_pending` solo mientras no haya un pago informado.
 */
export const STUDENT_CANCELLABLE_STATUSES = [
  "submitted",
  "under_review",
  "queued_for_place",
  "offer_pending_student_acceptance",
  "contact_established",
  "residence_payment_pending",
] as const;

/** Valor de `application_requests.cancelled_reason` (texto libre, mismo uso que `stay_change_cancelled`). */
export const STUDENT_CANCELLED_REASON = "student_cancelled";

export function isStudentCancellableStatus(status: string): boolean {
  return (STUDENT_CANCELLABLE_STATUSES as readonly string[]).includes(status);
}

export type StudentCancellationCheck = { ok: true } | { ok: false; error: string };

/** `paymentInformed`: hay un «Ya pagué», un comprobante o un pago ya resuelto (confirmado, en disputa) de la reserva. */
export function checkStudentCanCancel(input: { status: string; paymentInformed: boolean }): StudentCancellationCheck {
  if (!isStudentCancellableStatus(input.status)) {
    return { ok: false, error: "Esta solicitud ya no se puede cancelar desde acá. Si necesitás ayuda, escribile a Soporte." };
  }
  if (input.paymentInformed) {
    return { ok: false, error: "Ya informaste un pago para esta solicitud, por eso no se puede cancelar desde acá. Escribile a Soporte." };
  }
  return { ok: true };
}

/** ¿Una fila de `external_residence_payments` cuenta como pago informado? Cualquier avance más allá de «pendiente» lo cuenta. */
export function isPaymentInformed(row: { status: string; student_reported_paid_at?: string | null; student_proof_file_id?: string | null } | null | undefined): boolean {
  if (!row) return false;
  if (row.student_reported_paid_at || row.student_proof_file_id) return true;
  return row.status !== "pending" && row.status !== "not_required_yet";
}
