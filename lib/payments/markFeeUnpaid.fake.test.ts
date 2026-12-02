import { beforeEach, describe, expect, it, vi } from "vitest";

const effects = vi.hoisted(() => [] as { fee: unknown; cause: unknown }[]);
const effectsResult = vi.hoisted(() => ({ failed: false }));
vi.mock("@/lib/payments/expireFeeEffects", () => ({
  applyFeeExpiryEffects: async (_a: unknown, fee: unknown, cause: unknown) => {
    effects.push({ fee, cause });
    return { failed: effectsResult.failed };
  },
}));

import { createInMemorySupabase, type Row } from "@/lib/testing/inMemorySupabase";
import { markFeeUnpaidCore } from "@/lib/payments/markFeeUnpaid";

const NOW = new Date("2026-12-02T12:00:00.000Z");
const OLD = "2026-11-30T11:00:00.000Z"; // hace más de 48 h
const ADMIN = { actorUserId: "u-admin", actorRole: "admin" as const };
let db: ReturnType<typeof createInMemorySupabase>;
const boot = (fee: Row = {}) => {
  db = createInMemorySupabase({
    reservations: [{ id: "r1", status: "pending_estured_fee" }],
    estured_fee_payments: [
      { id: "fee-1", status: "pending_manual_payment", reservation_id: "r1", renewal_offer_id: null, payer_user_id: "u-payer", admin_disputed_at: OLD, admin_dispute_reason: "x", admin_disputed_by_user_id: "u-admin", manual_payment_file_id: "f1", ...fee },
    ],
  });
};
const run = (over: Record<string, unknown> = {}) => markFeeUnpaidCore(db.client, { ...ADMIN, feePaymentId: "fee-1", reason: "No apareció el pago en 48 horas", now: NOW, ...over });
const fee = () => db.tables.estured_fee_payments[0];

beforeEach(() => {
  effects.length = 0;
  effectsResult.failed = false;
  boot();
});

describe("markFeeUnpaidCore (DR80 f, g)", () => {
  it("cierra, limpia la disputa, conserva el comprobante y delega los efectos con el motivo", async () => {
    expect(await run()).toEqual({ ok: true });
    expect(fee()).toMatchObject({ status: "expired", admin_disputed_at: null, admin_dispute_reason: null, admin_disputed_by_user_id: null, manual_payment_file_id: "f1" });
    expect(effects).toHaveLength(1);
    expect(effects[0].cause).toMatchObject({ source: "admin", actorUserId: "u-admin", reason: "No apareció el pago en 48 horas" });
  });
  it("rechaza un fee de renovación", async () => {
    boot({ reservation_id: null, renewal_offer_id: "o1" });
    expect(await run()).toMatchObject({ ok: false });
    expect(effects).toHaveLength(0);
  });
  it("rechaza un motivo de 9 caracteres", async () => {
    expect(await run({ reason: "123456789" })).toMatchObject({ ok: false });
    expect(fee().status).toBe("pending_manual_payment");
  });
  it("rechaza pending_payment_method con plazo vigente", async () => {
    boot({ status: "pending_payment_method", admin_disputed_at: null });
    expect(await run()).toMatchObject({ ok: false });
    expect(effects).toHaveLength(0);
  });
  it("rechaza pending_manual_payment sin disputa", async () => {
    boot({ admin_disputed_at: null });
    expect(await run()).toMatchObject({ ok: false });
    expect(fee().status).toBe("pending_manual_payment");
  });
  it("rechaza una disputa de menos de 48 horas", async () => {
    boot({ admin_disputed_at: "2026-12-01T12:00:00.000Z" });
    expect(await run()).toMatchObject({ ok: false });
    expect(fee().status).toBe("pending_manual_payment");
  });
  it("dos llamadas simultáneas dan un solo cierre", async () => {
    const [a, b] = await Promise.all([run(), run()]);
    expect([a.ok, b.ok].filter(Boolean)).toHaveLength(1);
    expect(effects).toHaveLength(1);
  });
  it("pasa a los efectos cómo revertir el fee (estado y marcas de disputa previos)", async () => {
    await run();
    expect(effects[0].fee).toMatchObject({
      revertTo: { status: "pending_manual_payment", admin_disputed_at: OLD, admin_dispute_reason: "x", admin_disputed_by_user_id: "u-admin" },
    });
  });
  it("si los efectos fallan (la reserva no se cerró), devuelve el error de guardado", async () => {
    effectsResult.failed = true;
    expect(await run()).toEqual({ ok: false, error: "No pudimos guardar el cambio. Intentá de nuevo en unos minutos." });
  });
  it("si falla la lectura de la reserva, devuelve el error de guardado y no toca el fee", async () => {
    db = createInMemorySupabase(
      { estured_fee_payments: [{ id: "fee-1", status: "pending_manual_payment", reservation_id: "r1", renewal_offer_id: null, payer_user_id: "u-payer", admin_disputed_at: OLD, admin_dispute_reason: "x", admin_disputed_by_user_id: "u-admin" }] },
      { missingTables: ["reservations"] },
    );
    expect(await run()).toEqual({ ok: false, error: "No pudimos guardar el cambio. Intentá de nuevo en unos minutos." });
    expect(fee().status).toBe("pending_manual_payment");
    expect(effects).toHaveLength(0);
  });
});
