import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
type AuditEntry = { actorUserId: string | null; action: string };
const audits = vi.hoisted(() => [] as AuditEntry[]);
vi.mock("@/lib/audit", () => ({
  createAuditLog: async (_a: unknown, entry: AuditEntry) => {
    audits.push(entry);
    return true;
  },
}));
const notices = vi.hoisted(() => [] as { applicationId: string; isMinor: boolean; student: { title: string; body: string } }[]);
vi.mock("@/lib/applications/paymentDeadlineNotices", () => ({
  deliverStudentSideNotice: async (
    _a: unknown,
    p: { applicationId: string; isMinor: boolean; build: (audience: "student") => { title: string; body: string } },
  ) => {
    notices.push({ applicationId: p.applicationId, isMinor: p.isMinor, student: p.build("student") });
    return true;
  },
}));

import { createInMemorySupabase, type Row } from "@/lib/testing/inMemorySupabase";
import { permissionsFromChecked } from "@/lib/residences/permissions";
import { requestPaymentProofCore } from "@/lib/applications/requestPaymentProof";

/** DR88 (f): «Pedir comprobante». Permiso `payments.residence`, solo con «Ya pagué» sin comprobante, un pedido cada 12 h. */
const NORTE = "res-norte";
const NOW = new Date("2026-12-06T12:00:00Z");

function world(over: { app?: Row; payment?: Row } = {}): Record<string, Row[]> {
  return {
    residences: [{ id: NORTE, name: "Norte" }],
    student_profiles: [{ id: "sp-1", user_id: "estu" }],
    application_requests: [
      { id: "app-1", status: "residence_payment_pending", residence_id: NORTE, student_profile_id: "sp-1", contact_target: "student", ...over.app },
    ],
    external_residence_payments: [
      { id: "pay-1", application_request_id: "app-1", status: "student_reported_paid", student_proof_file_id: null, proof_requested_at: null, ...over.payment },
    ],
    residence_users: [
      { id: "ru-owner", residence_id: NORTE, user_id: "ricardo", role: "owner", is_active: true },
      { id: "ru-ro", residence_id: NORTE, user_id: "staff-lectura", role: "staff", is_active: true, permissions: permissionsFromChecked([]) },
    ],
  };
}

let fake: ReturnType<typeof createInMemorySupabase>;
const pay = () => fake.tables.external_residence_payments[0];
const ask = (actor = "ricardo") => requestPaymentProofCore(fake.client, { actorUserId: actor, applicationId: "app-1", now: NOW });

beforeEach(() => {
  audits.length = 0;
  notices.length = 0;
  fake = createInMemorySupabase(world());
});

describe("«Pedir comprobante»", () => {
  it("marca proof_requested_at, audita y avisa al estudiante sin cambiar estados", async () => {
    expect(await ask()).toEqual({ ok: true });
    expect(pay().proof_requested_at).toBe(NOW.toISOString());
    expect(pay().status).toBe("student_reported_paid");
    expect(fake.tables.application_requests[0].status).toBe("residence_payment_pending");
    expect(audits.map((a) => a.action)).toEqual(["residence_payment_proof_requested"]);
    expect(notices).toHaveLength(1);
    expect(notices[0].student.title).toContain("comprobante");
    expect(notices[0].student.body).toContain("sujeta a confirmación");
  });

  it("niega a quien no tiene payments.residence y no escribe nada", async () => {
    const res = await ask("staff-lectura");
    expect(res.ok).toBe(false);
    expect(pay().proof_requested_at).toBeNull();
    expect(audits).toHaveLength(0);
    expect(notices).toHaveLength(0);
  });

  it("no aplica si la solicitud no espera el pago o el pago no fue avisado", async () => {
    fake = createInMemorySupabase(world({ app: { status: "under_review" } }));
    expect((await ask()).ok).toBe(false);
    fake = createInMemorySupabase(world({ payment: { status: "pending" } }));
    expect((await ask()).ok).toBe(false);
    expect(notices).toHaveLength(0);
  });

  it("no aplica si el estudiante ya adjuntó el comprobante", async () => {
    fake = createInMemorySupabase(world({ payment: { student_proof_file_id: "file-1" } }));
    const res = await ask();
    expect(res).toMatchObject({ ok: false });
    expect(notices).toHaveLength(0);
  });

  it("limita a un pedido cada 12 h y permite otro pasado el tope", async () => {
    expect((await ask()).ok).toBe(true);
    const second = await ask();
    expect(second.ok).toBe(false);
    expect(notices).toHaveLength(1);
    fake = createInMemorySupabase(world({ payment: { proof_requested_at: "2026-12-05T23:00:00Z" } }));
    expect((await ask()).ok).toBe(true);
    expect(notices).toHaveLength(2);
  });
});
