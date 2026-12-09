import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

const audits: Array<Record<string, unknown>> = [];
const residenceCalls: Array<Record<string, unknown>> = [];
vi.mock("server-only", () => ({}));
vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    audits.push(p);
    return true;
  }),
}));
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({
  notifyResidenceTeam: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    residenceCalls.push(p);
  }),
}));

import { reportRenewalResidencePaymentPaid } from "@/lib/renewals/reportRenewalResidencePaymentPaid";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

/** DR93 (d): «Ya pagué» de la renovación. Cliente en memoria (sin base real). */
const world = (offerStatus = "residence_payment_pending", paymentStatus = "pending") =>
  createInMemorySupabase({
    renewal_offers: [{ id: "o1", status: offerStatus, student_profile_id: "sp-1", residence_id: "res-1" }],
    student_profiles: [
      { id: "sp-1", user_id: "u-student" },
      { id: "sp-2", user_id: "u-other" },
    ],
    external_residence_payments: [{ id: "p1", renewal_offer_id: "o1", status: paymentStatus, student_reported_paid_at: null }],
  });

const run = (client: unknown, actorUserId = "u-student") =>
  reportRenewalResidencePaymentPaid(client as SupabaseClient, { actorUserId, renewalOfferId: "o1" });

beforeEach(() => {
  audits.length = 0;
  residenceCalls.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("reportRenewalResidencePaymentPaid", () => {
  it("marca el pago como avisado, NO cambia la oferta, audita y avisa a la residencia", async () => {
    const { client, tables } = world();
    expect(await run(client)).toEqual({ ok: true, alreadyReported: false });
    expect(tables.external_residence_payments[0]).toMatchObject({ status: "student_reported_paid" });
    expect(tables.external_residence_payments[0].student_reported_paid_at).toBeTruthy();
    expect(tables.renewal_offers[0].status).toBe("residence_payment_pending");
    expect(audits).toHaveLength(1);
    expect(audits[0]).toMatchObject({ action: "renewal_residence_payment_reported_paid", entityId: "o1" });
    expect(residenceCalls).toEqual([{ residenceId: "res-1", event: "renewal_payment_reported", entityId: "o1" }]);
  });

  it("es idempotente: un segundo toque no repite auditoría ni aviso", async () => {
    const { client } = world();
    await run(client);
    expect(await run(client)).toEqual({ ok: true, alreadyReported: true });
    expect(audits).toHaveLength(1);
    expect(residenceCalls).toHaveLength(1);
  });

  it("otro estudiante recibe «no encontramos» y no toca nada", async () => {
    const { client, tables } = world();
    expect(await run(client, "u-other")).toEqual({ ok: false, error: "No encontramos esa renovación." });
    expect(tables.external_residence_payments[0].status).toBe("pending");
    expect(residenceCalls).toHaveLength(0);
  });

  it("con la oferta en otro estado (p. ej. ya en el fee) no se puede avisar", async () => {
    const { client, tables } = world("estured_fee_pending", "reported_received_by_residence");
    const r = await run(client);
    expect(r.ok).toBe(false);
    expect(tables.external_residence_payments[0].status).toBe("reported_received_by_residence");
  });

  it("con el pago ya confirmado por la residencia no se puede avisar", async () => {
    const { client } = world("residence_payment_pending", "reported_received_by_residence");
    expect((await run(client)).ok).toBe(false);
    expect(audits).toHaveLength(0);
  });

  it("si la oferta cambia de estado durante el aviso, se deshace", async () => {
    const fake = world();
    const realFrom = fake.client.from.bind(fake.client);
    (fake.client as unknown as { from: (t: string) => unknown }).from = (table: string) => {
      const q = realFrom(table) as unknown as { update: (p: Record<string, unknown>) => unknown };
      if (table === "external_residence_payments") {
        const original = q.update.bind(q);
        q.update = (p: Record<string, unknown>) => {
          if (p.status === "student_reported_paid") fake.tables.renewal_offers[0].status = "estured_fee_pending";
          return original(p);
        };
      }
      return q;
    };
    const r = await run(fake.client);
    expect(r.ok).toBe(false);
    expect(fake.tables.external_residence_payments[0]).toMatchObject({ status: "pending", student_reported_paid_at: null });
    expect(residenceCalls).toHaveLength(0);
  });
});
