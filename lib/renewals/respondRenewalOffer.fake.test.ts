import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const circleCalls: Array<Record<string, unknown>> = [];
const residenceCalls: Array<Record<string, unknown>> = [];
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => true) }));
vi.mock("@/lib/renewals/createPendingRenewalResidencePayment", () => ({ createPendingRenewalResidencePayment: vi.fn(async () => undefined) }));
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
    renewal_offers: [{ id: "o1", status, student_profile_id: "sp-1", residence_id: "res-1", reservation_id: "r1", acceptance_deadline_at: future }],
    student_profiles: [{ id: "sp-1", user_id: "u-student" }],
  });

beforeEach(() => {
  circleCalls.length = 0;
  residenceCalls.length = 0;
});

describe("respondRenewalOffer: avisos R5", () => {
  it("aceptar avisa solo al familiar (no al estudiante, que ya lo sabe) y a la residencia, con mail", async () => {
    const { client, tables } = world();
    expect(await respondRenewalOffer(client as unknown as SupabaseClient, { renewalOfferId: "o1", response: "accepted", actorUserId: "u-student" })).toEqual({ ok: true });
    expect(tables.renewal_offers[0].status).toBe("residence_payment_pending");
    expect(circleCalls).toHaveLength(1);
    expect(circleCalls[0]).toMatchObject({ studentProfileId: "sp-1", student: false, entity: { type: "renewal_offers", id: "o1" } });
    expect(circleCalls[0].mail).toBeTruthy();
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
    expect(circleCalls).toHaveLength(0);
    expect(residenceCalls).toHaveLength(0);
  });
});
