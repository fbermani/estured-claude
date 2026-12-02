import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const circleCalls: Array<Record<string, unknown>> = [];
const residenceCalls: Array<Record<string, unknown>> = [];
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

import { remindRenewalOfferExpiring } from "@/lib/jobs/remindRenewalOfferExpiring";

const mk = createInMemorySupabase;
const NOW = new Date("2026-12-02T12:00:00Z");
const inHours = (h: number) => new Date(NOW.getTime() + h * 3_600_000).toISOString();
const offer = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  status: "sent",
  student_profile_id: "sp-1",
  residence_id: "res-1",
  acceptance_deadline_at: inHours(10),
  expiry_alert_for: null,
  ...over,
});

beforeEach(() => {
  circleCalls.length = 0;
  residenceCalls.length = 0;
});

describe("remindRenewalOfferExpiring (R4)", () => {
  it("avisa a estudiante, familiar y residencia una sola vez aunque el job corra de nuevo", async () => {
    const admin = mk({ renewal_offers: [offer("o1")] }).client as unknown as SupabaseClient;
    expect((await remindRenewalOfferExpiring(admin, NOW)).notifiedCount).toBe(1);
    expect((await remindRenewalOfferExpiring(admin, NOW)).notifiedCount).toBe(0);
    expect(circleCalls).toHaveLength(1);
    expect(circleCalls[0]).toMatchObject({ studentProfileId: "sp-1", entity: { type: "renewal_offers", id: "o1" }, category: "deadlines" });
    expect(circleCalls[0].mail).toBeTruthy();
    expect(residenceCalls).toEqual([{ residenceId: "res-1", event: "renewal_offer_expiring", entityId: "o1" }]);
  });

  it("no avisa si el plazo está lejos, ya venció o la oferta ya no está abierta", async () => {
    const admin = mk({
      renewal_offers: [
        offer("far", { acceptance_deadline_at: inHours(40) }),
        offer("past", { acceptance_deadline_at: inHours(-1) }),
        offer("done", { status: "accepted" }),
      ],
    }).client as unknown as SupabaseClient;
    expect((await remindRenewalOfferExpiring(admin, NOW)).notifiedCount).toBe(0);
    expect(circleCalls).toHaveLength(0);
    expect(residenceCalls).toHaveLength(0);
  });

  it("si el plazo cambia, el aviso vuelve a salir", async () => {
    const admin = mk({ renewal_offers: [offer("o1", { expiry_alert_for: inHours(2) })] }).client as unknown as SupabaseClient;
    expect((await remindRenewalOfferExpiring(admin, NOW)).notifiedCount).toBe(1);
  });

  it("sin la migración 0116 no rompe y no avisa", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const admin = mk({ renewal_offers: [offer("o1")] }, { missingColumns: { renewal_offers: ["expiry_alert_for"] } }).client as unknown as SupabaseClient;
    expect((await remindRenewalOfferExpiring(admin, NOW)).notifiedCount).toBe(0);
    expect(circleCalls).toHaveLength(0);
  });
});
