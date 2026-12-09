import { describe, expect, it } from "vitest";
import { checkStudentCanCancel, isPaymentInformed, isStudentCancellableStatus, STUDENT_CANCELLABLE_STATUSES } from "@/lib/applications/studentCancellation";

describe("studentCancellation", () => {
  it("permite los estados de docs/04 §5.5", () => {
    for (const status of STUDENT_CANCELLABLE_STATUSES) expect(checkStudentCanCancel({ status, paymentInformed: false }).ok).toBe(true);
  });

  it("rechaza estados posteriores o terminales", () => {
    for (const status of ["conditions_accepted", "residence_payment_reported", "converted_to_reservation", "rejected", "cancelled_by_student", "paused_due_to_other_active_request"]) {
      expect(isStudentCancellableStatus(status)).toBe(false);
      expect(checkStudentCanCancel({ status, paymentInformed: false }).ok).toBe(false);
    }
  });

  it("rechaza con un pago informado", () => {
    const r = checkStudentCanCancel({ status: "residence_payment_pending", paymentInformed: true });
    expect(r.ok).toBe(false);
  });

  it("detecta el pago informado", () => {
    expect(isPaymentInformed(null)).toBe(false);
    expect(isPaymentInformed({ status: "pending" })).toBe(false);
    expect(isPaymentInformed({ status: "pending", student_reported_paid_at: "2026-12-01T00:00:00Z" })).toBe(true);
    expect(isPaymentInformed({ status: "pending", student_proof_file_id: "x" })).toBe(true);
    expect(isPaymentInformed({ status: "student_reported_paid" })).toBe(true);
    expect(isPaymentInformed({ status: "disputed" })).toBe(true);
  });
});
