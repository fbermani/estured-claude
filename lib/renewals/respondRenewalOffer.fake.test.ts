import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const circleCalls: Array<Record<string, unknown>> = [];
const residenceCalls: Array<Record<string, unknown>> = [];
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => true) }));
const adminCalls: Array<Record<string, unknown>> = [];
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({
  notifyAdminsSafe: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    adminCalls.push(p);
  }),
}));
vi.mock("@/lib/notifications/notifyStudentCircle", () => ({
  notifyStudentCircle: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    circleCalls.push(p);
  }),
}));
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({
  notifyResidenceTeam: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    residenceCalls.push(p);
  }),
}));

import { respondRenewalOffer } from "@/lib/renewals/respondRenewalOffer";

type FakeClient = { from: (t: string) => { update: (p: Record<string, unknown>) => unknown } & Record<string, unknown> } & { __raced?: boolean };
const future = new Date(Date.now() + 48 * 3_600_000).toISOString();
const world = (status = "sent") =>
  createInMemorySupabase({
    renewal_offers: [
      {
        id: "o1",
        status,
        student_profile_id: "sp-1",
        residence_id: "res-1",
        reservation_id: "r1",
        acceptance_deadline_at: future,
        fee_base_usd: 1800,
        fee_base_ars: 2700000,
        estimated_estured_fee_ars: 135000,
        estured_fee_payment_id: null,
      },
    ],
    student_profiles: [{ id: "sp-1", user_id: "u-student" }],
    estured_fee_payments: [],
  });

beforeEach(() => {
  circleCalls.length = 0;
  residenceCalls.length = 0;
  adminCalls.length = 0;
});

describe("respondRenewalOffer: avisos R5", () => {
  it("aceptar (DR93 (e)) crea el fee, pasa directo a estured_fee_pending y avisa al familiar, al estudiante (fee 48 h), a admin y a la residencia", async () => {
    const { client, tables } = world();
    expect(await respondRenewalOffer(client as unknown as SupabaseClient, { renewalOfferId: "o1", response: "accepted", actorUserId: "u-student" })).toEqual({ ok: true });
    expect(tables.renewal_offers[0].status).toBe("estured_fee_pending");
    expect(tables.estured_fee_payments).toHaveLength(1);
    expect(tables.estured_fee_payments[0]).toMatchObject({
      renewal_offer_id: "o1",
      payer_user_id: "u-student",
      status: "pending_payment_method",
      fee_amount_ars: 135000,
    });
    expect(tables.renewal_offers[0].estured_fee_payment_id).toBe(tables.estured_fee_payments[0].id);
    expect(tables.external_residence_payments ?? []).toHaveLength(0);
    expect(circleCalls).toHaveLength(2);
    expect(circleCalls[0]).toMatchObject({ studentProfileId: "sp-1", student: false, entity: { type: "renewal_offers", id: "o1" } });
    expect(circleCalls[0].mail).toBeTruthy();
    expect(circleCalls[1]).toMatchObject({ family: false, category: "payments_fee" });
    expect(adminCalls).toHaveLength(1);
    expect(residenceCalls).toEqual([{ residenceId: "res-1", event: "renewal_offer_accepted", entityId: "o1" }]);
  });

  it("rechazar avisa a la residencia con el evento de rechazo", async () => {
    const { client } = world();
    await respondRenewalOffer(client as unknown as SupabaseClient, { renewalOfferId: "o1", response: "rejected", actorUserId: "u-student" });
    expect(residenceCalls).toEqual([{ residenceId: "res-1", event: "renewal_offer_rejected", entityId: "o1" }]);
    expect(circleCalls[0]).toMatchObject({ student: false });
  });

  it("si otra pestaña ya respondió (el UPDATE condicional no gana) no avisa ni pisa el estado", async () => {
    const { client, tables } = world();
    // Simula la carrera: entre la lectura y el update la oferta pasó a otro estado.
    const original = (client as unknown as FakeClient).from.bind(client);
    (client as unknown as FakeClient).from = (t: string) => {
      const b = original(t);
      if (t === "renewal_offers" && !(client as unknown as FakeClient).__raced) {
        const origUpdate = b.update.bind(b);
        b.update = (patch: Record<string, unknown>) => {
          tables.renewal_offers[0].status = "rejected_by_student";
          return origUpdate(patch);
        };
      }
      return b;
    };
    const result = await respondRenewalOffer(client as unknown as SupabaseClient, { renewalOfferId: "o1", response: "accepted", actorUserId: "u-student" });
    expect(result).toMatchObject({ ok: false });
    expect(tables.renewal_offers[0].status).toBe("rejected_by_student");
    // El fee creado antes del UPDATE condicional se descarta: no queda huérfano.
    expect(tables.estured_fee_payments).toHaveLength(0);
    expect(circleCalls).toHaveLength(0);
    expect(residenceCalls).toHaveLength(0);
  });
});
