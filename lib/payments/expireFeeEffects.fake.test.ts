import { beforeEach, describe, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ outcome: [] as unknown[], residence: [] as unknown[], audit: [] as { action: string; reasonText?: string; actorRole: string }[], reactivated: [] as string[] }));
vi.mock("@/lib/audit", () => ({ createAuditLog: async (_a: unknown, e: (typeof calls.audit)[number]) => (calls.audit.push(e), true) }));
vi.mock("@/lib/applications/reactivatePausedApplications", () => ({ reactivatePausedApplications: async (_a: unknown, id: string) => void calls.reactivated.push(id) }));
vi.mock("@/lib/payments/feeOutcomeNotices", () => ({ notifyFeeOutcome: async (_a: unknown, p: unknown) => void calls.outcome.push(p) }));
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({ notifyResidenceTeam: async (_a: unknown, p: unknown) => void calls.residence.push(p) }));
vi.mock("@/lib/notifications/createNotification", () => ({ createNotification: async () => undefined }));

import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";
import { applyFeeExpiryEffects } from "@/lib/payments/expireFeeEffects";

const fee = { id: "fee-1", reservation_id: "r1", payer_user_id: "u-payer" };
const world = (status = "pending_estured_fee", options: Parameters<typeof createInMemorySupabase>[1] = {}) =>
  createInMemorySupabase(
    { reservations: [{ id: "r1", status, student_profile_id: "sp-1", application_request_id: "a1", residence_id: "res-1" }], estured_fee_payments: [{ id: "fee-1", status: "expired", admin_disputed_at: null }] },
    options,
  );

beforeEach(() => {
  calls.outcome.length = calls.residence.length = calls.audit.length = calls.reactivated.length = 0;
});

describe("applyFeeExpiryEffects (DR80)", () => {
  it("job: cierra la reserva, audita como sistema y avisa a las partes y a la residencia", async () => {
    const w = world();
    await applyFeeExpiryEffects(w.client, fee, { source: "job" });
    expect(w.tables.reservations[0].status).toBe("expired_fee_unpaid");
    expect(calls.audit).toMatchObject([{ action: "estured_fee_expired", actorRole: "system" }]);
    expect(calls.outcome).toMatchObject([{ outcome: "expired", payerUserId: "u-payer", studentProfileId: "sp-1" }]);
    expect(calls.residence).toEqual([{ residenceId: "res-1", event: "reservation_fee_expired", entityId: "a1" }]);
    expect(calls.reactivated).toEqual(["sp-1"]);
  });
  it("admin: audita con el motivo y avisa con el texto «no pudimos confirmar»", async () => {
    const w = world();
    await applyFeeExpiryEffects(w.client, fee, { source: "admin", actorUserId: "u-admin", actorRole: "admin", reason: "Sin pago visible" });
    expect(calls.audit).toMatchObject([{ action: "estured_fee_marked_unpaid_by_admin", reasonText: "Sin pago visible", actorRole: "admin" }]);
    expect(calls.outcome).toMatchObject([{ outcome: "unconfirmed_by_admin" }]);
    // El aviso a la residencia no lleva el motivo del admin.
    expect(JSON.stringify(calls.residence)).not.toContain("Sin pago visible");
  });
  it("no avisa si la reserva ya no está en pending_estured_fee (reintento o carrera)", async () => {
    const w = world("confirmed");
    await applyFeeExpiryEffects(w.client, fee, { source: "job" });
    expect(w.tables.reservations[0].status).toBe("confirmed");
    expect(calls.outcome).toEqual([]);
    expect(calls.residence).toEqual([]);
    expect(calls.reactivated).toEqual([]);
  });
  it("dos llamadas seguidas dan un solo juego de avisos", async () => {
    const w = world();
    await applyFeeExpiryEffects(w.client, fee, { source: "job" });
    await applyFeeExpiryEffects(w.client, fee, { source: "job" });
    expect(calls.outcome).toHaveLength(1);
    expect(calls.residence).toHaveLength(1);
  });
  it("no audita si la reserva ya no estaba en pending_estured_fee", async () => {
    const w = world("confirmed");
    await applyFeeExpiryEffects(w.client, fee, { source: "job" });
    expect(calls.audit).toEqual([]);
  });
  it("si falla el UPDATE de la reserva, revierte el fee a su estado previo y no avisa ni audita", async () => {
    const w = world("pending_estured_fee", { failUpdate: { reservations: { code: "XX000", message: "boom" } } });
    const result = await applyFeeExpiryEffects(w.client, { ...fee, revertTo: { status: "pending_payment_method" } }, { source: "job" });
    expect(result).toEqual({ failed: true });
    expect(w.tables.estured_fee_payments[0].status).toBe("pending_payment_method");
    expect(w.tables.reservations[0].status).toBe("pending_estured_fee");
    expect(calls.audit).toEqual([]);
    expect(calls.outcome).toEqual([]);
    expect(calls.residence).toEqual([]);
    expect(calls.reactivated).toEqual([]);
  });
  it("el revert no pisa un fee que ya cambió de estado", async () => {
    const w = world("pending_estured_fee", { failUpdate: { reservations: { code: "XX000", message: "boom" } } });
    w.tables.estured_fee_payments[0].status = "paid";
    await applyFeeExpiryEffects(w.client, { ...fee, revertTo: { status: "pending_payment_method" } }, { source: "job" });
    expect(w.tables.estured_fee_payments[0].status).toBe("paid");
  });
});
