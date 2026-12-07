import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { quickApproveFees } from "@/lib/payments/quickApproveFees";

vi.mock("server-only", () => ({}));
const reservation = vi.fn();
const renewal = vi.fn();
vi.mock("@/lib/reservations/recordManualFeePayment", () => ({ recordManualFeePayment: (...a: unknown[]) => reservation(...a) }));
vi.mock("@/lib/renewals/recordRenewalManualFeePayment", () => ({ recordRenewalManualFeePayment: (...a: unknown[]) => renewal(...a) }));

const base = {
  status: "pending_manual_payment",
  manual_payment_file_id: "file",
  admin_disputed_at: null,
  renewal_offer_id: null,
  chosen_method: "transfer_ars",
  payment_currency: "ARS",
  fee_amount_ars: 38000,
  fee_amount_usd: null,
  fee_base_usd: 500,
  fee_base_ars: 760000,
};
const fees: Record<string, Record<string, unknown>> = {
  ok: base,
  usd: { ...base, payment_currency: "USD" },
  disputed: { ...base, admin_disputed_at: "2026-12-01T00:00:00Z" },
  unreported: { ...base, status: "pending_payment_method" },
  renewal: { ...base, renewal_offer_id: "offer" },
};
const admin = {
  from: () => ({ select: () => ({ eq: (_c: string, id: string) => ({ maybeSingle: async () => ({ data: fees[id] ?? null, error: null }) }) }) }),
} as unknown as SupabaseClient;

const run = (ids: string[], receiptFileId = "file") =>
  quickApproveFees(admin, { items: ids.map((feePaymentId) => ({ feePaymentId, receiptFileId })), actorUserId: "admin", actorRole: "superadmin" });

describe("quickApproveFees (DR91)", () => {
  beforeEach(() => {
    reservation.mockReset().mockResolvedValue({ ok: true });
    renewal.mockReset().mockResolvedValue({ ok: true });
  });

  it("usa el monto guardado en la moneda del medio, nunca uno del cliente", async () => {
    await run(["ok", "usd"]);
    expect(reservation.mock.calls[0][1]).toMatchObject({ receivedAmount: 38000, paymentCurrency: "ARS", verified: true, intent: "confirm" });
    expect(reservation.mock.calls[1][1]).toMatchObject({ receivedAmount: 25, paymentCurrency: "USD" });
  });

  it("rechaza disputados, no informados, inexistentes y comprobantes cambiados", async () => {
    const results = await run(["disputed", "unreported", "nope"]);
    expect(results.every((r) => !r.ok)).toBe(true);
    expect((await run(["ok"], "otro"))[0].ok).toBe(false);
    expect(reservation).not.toHaveBeenCalled();
  });

  it("un error no frena al resto y no repite ids", async () => {
    reservation.mockResolvedValueOnce({ ok: false, error: "falló" });
    const results = await run(["ok", "usd", "usd"]);
    expect(results.map((r) => r.ok)).toEqual([false, true]);
  });

  it("las renovaciones van por su propio núcleo", async () => {
    expect((await run(["renewal"]))[0].ok).toBe(true);
    expect(renewal).toHaveBeenCalledTimes(1);
    expect(reservation).not.toHaveBeenCalled();
  });
});
