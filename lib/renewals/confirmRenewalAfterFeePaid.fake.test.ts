import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * DR80 (a2) — `confirmRenewalAfterFeePaid` idempotente con un cliente falso con estado: el UPDATE condicional
 * de `renewal_offers` cambia el estado de la oferta, así que la segunda llamada ya la ve confirmada.
 */
const fx = { receipts: 0, waitlist: 0, extend: 0, audit: [] as string[], milestone: [] as boolean[], residenceEvents: [] as string[] };
vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(async (_a: unknown, e: { action: string }) => {
    fx.audit.push(e.action);
    return true;
  }),
  alertAdminsOfAuditFailure: vi.fn(async () => {}),
}));
vi.mock("@/lib/appUrl", () => ({ getAppUrl: () => "https://test.local" }));
const adminAlerts: Array<Record<string, unknown>> = [];
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({
  notifyAdminsSafe: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    adminAlerts.push(p);
  }),
}));
vi.mock("@/lib/payments/feeOutcomeNotices", () => ({
  notifyFeeOutcome: vi.fn(async (_a: unknown, p: { withReceipt?: boolean }) => {
    fx.milestone.push(Boolean(p.withReceipt));
  }),
}));
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({
  notifyResidenceTeam: vi.fn(async (_a: unknown, p: { event: string; entityId: string }) => {
    fx.residenceEvents.push(`${p.event}:${p.entityId}`);
  }),
}));
vi.mock("@/lib/waitlist-entries/removeWaitlistEntriesOnConfirmedReservation", () => ({
  removeWaitlistEntriesOnConfirmedReservation: vi.fn(async () => {
    fx.waitlist += 1;
  }),
}));
vi.mock("@/lib/residents/extendResidentStayOnRenewal", () => ({
  extendResidentStayOnRenewal: vi.fn(async () => {
    fx.extend += 1;
  }),
}));
vi.mock("@/lib/receipts/receiptNumber", () => ({
  insertReceiptWithRetry: vi.fn(async () => {
    fx.receipts += 1;
    return { data: { id: "rr-new" }, error: null, verificationCode: "code-1", attempts: 1 };
  }),
}));

import { confirmRenewalAfterFeePaid } from "@/lib/renewals/confirmRenewalAfterFeePaid";

function fakeAdmin(initialOfferStatus: string) {
  const db = { offerStatus: initialOfferStatus };
  const offerWrites: Array<Record<string, unknown>> = [];
  const rowFor = (table: string): Record<string, unknown> => {
    switch (table) {
      case "estured_fee_payments":
        return { id: "fee-1", status: "paid", renewal_offer_id: "ro1", payer_user_id: "u1", fee_amount_ars: 140500, fee_amount_usd: null, payment_currency: "ARS", payer_billing_name: "X", paid_at: "2026-10-24T15:00:00Z" };
      case "renewal_offers":
        return { id: "ro1", status: db.offerStatus, reservation_id: "r1", student_profile_id: "sp1", residence_id: "res1", period_start_date: "2026-11-01", period_end_date: "2027-03-01", duration_months: 4, monthly_price_usd: 350, monthly_price_ars: 532000, adjustment_policy: null, external_residence_payment_id: "p1" };
      case "external_residence_payments":
        return { status: "reported_received_by_residence" };
      default:
        return { first_name: "Lucía", last_initial: "F", name: "N", public_area: "Centro" };
    }
  };
  const admin = {
    from(table: string) {
      const state = { op: "select", patch: {} as Record<string, unknown>, filters: [] as Array<[string, unknown[]]> };
      const record = (n: string) => (...a: unknown[]) => {
        state.filters.push([n, a]);
        return builder;
      };
      const builder: Record<string, unknown> = {
        select: () => builder,
        insert: () => builder,
        update: (patch: Record<string, unknown>) => {
          state.op = "update";
          state.patch = patch;
          return builder;
        },
        eq: record("eq"),
        in: record("in"),
        single: () => Promise.resolve({ data: rowFor(table), error: null }),
        maybeSingle: () => Promise.resolve({ data: rowFor(table), error: null }),
        then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => {
          let data: unknown = [];
          if (state.op === "update" && table === "renewal_offers") {
            offerWrites.push(state.patch);
            const inFilter = state.filters.find(([n, a]) => n === "in" && a[0] === "status");
            const allowed = (inFilter?.[1][1] as string[] | undefined) ?? [];
            if (state.patch.status === "confirmed" && allowed.includes(db.offerStatus)) {
              db.offerStatus = "confirmed";
              data = [{ id: "ro1" }];
            }
          }
          return Promise.resolve({ data, error: null }).then(res, rej);
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;
  return { admin, db, offerWrites };
}

const run = (admin: SupabaseClient) => confirmRenewalAfterFeePaid(admin, { feePaymentId: "fee-1", actorUserId: "admin-1", actorRole: "admin" });

beforeEach(() => {
  Object.assign(fx, { receipts: 0, waitlist: 0, extend: 0, audit: [], milestone: [], residenceEvents: [] });
  adminAlerts.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("confirmRenewalAfterFeePaid (cliente falso)", () => {
  it("dos llamadas seguidas con la misma oferta: un solo conjunto de avisos y la segunda no sobrescribe el estado", async () => {
    const { admin, db, offerWrites } = fakeAdmin("estured_fee_pending");
    const first = await run(admin);
    expect(first).toEqual({ ok: true, renewalOfferId: "ro1", receiptId: "rr-new", verificationCode: "code-1" });
    expect(db.offerStatus).toBe("confirmed");
    const writesAfterFirst = offerWrites.length;

    const second = await run(admin);
    expect(second).toMatchObject({ ok: true, renewalOfferId: "ro1" });
    expect(offerWrites).toHaveLength(writesAfterFirst);
    expect(db.offerStatus).toBe("confirmed");

    expect(fx.milestone).toEqual([true]);
    expect(fx.residenceEvents).toEqual(["renewal_fee_confirmed:ro1"]);
    expect(fx.receipts).toBe(1);
    expect(fx.waitlist).toBe(1);
    expect(fx.extend).toBe(1);
    expect(fx.audit).toEqual(["renewal_confirmed"]);
  });

  it("F-11: si falla el comprobante la renovación queda confirmada y el admin recibe un aviso; con comprobante no hay aviso", async () => {
    const ok = fakeAdmin("estured_fee_pending");
    await run(ok.admin);
    expect(adminAlerts).toHaveLength(0);

    const receipts = await import("@/lib/receipts/receiptNumber");
    vi.mocked(receipts.insertReceiptWithRetry).mockResolvedValueOnce({ data: null, error: { code: "x" }, verificationCode: "", attempts: 3 } as never);
    const { admin } = fakeAdmin("estured_fee_pending");
    expect(await run(admin)).toMatchObject({ ok: true, receiptId: "" });
    expect(adminAlerts).toHaveLength(1);
    expect(adminAlerts[0]).toMatchObject({ entityType: "renewal_offers", entityId: "ro1" });
  });

  it("quien pierde la carrera (la oferta ya no está pendiente, UPDATE con 0 filas) falla sin avisos ni comprobante", async () => {
    const { admin, db } = fakeAdmin("estured_fee_processing");
    db.offerStatus = "estured_fee_processing";
    // La lectura ve un estado pendiente, pero otro confirma/cancela antes del UPDATE.
    const real = admin.from.bind(admin);
    let reads = 0;
    (admin as unknown as { from: unknown }).from = (t: string) => {
      const b = real(t) as unknown as Record<string, unknown>;
      if (t === "renewal_offers") {
        const single = b.single as () => Promise<unknown>;
        b.single = () => {
          if (reads++ === 0) {
            const p = single();
            db.offerStatus = "cancelled";
            return p;
          }
          return single();
        };
      }
      return b;
    };
    const result = await run(admin);
    expect(result).toMatchObject({ ok: false });
    expect(fx.milestone).toEqual([]);
    expect(fx.residenceEvents).toEqual([]);
    expect(fx.receipts).toBe(0);
    expect(fx.audit).toEqual([]);
  });
});
