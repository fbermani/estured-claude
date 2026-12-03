import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const adminCalls: Array<Record<string, unknown>> = [];
let delivered = 1;
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({
  notifyAdminsSafe: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    adminCalls.push(p);
    return delivered;
  }),
}));

import { notifyQualitySignalAlerts } from "@/lib/jobs/notifyQualitySignalAlerts";

const NOW = new Date("2026-12-02T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();
const bad = (n: number, residence = "r1") =>
  Array.from({ length: n }, (_, i) => ({ id: `${residence}-bad-${i}`, residence_id: residence, status: "expired_no_student_payment", contact_established_at: daysAgo(5) }));
const good = (n: number, residence = "r1") =>
  Array.from({ length: n }, (_, i) => ({ id: `${residence}-ok-${i}`, residence_id: residence, status: "converted_to_reservation", contact_established_at: daysAgo(5) }));

beforeEach(() => {
  adminCalls.length = 0;
  delivered = 1;
});

describe("notifyQualitySignalAlerts (Q8)", () => {
  it("avisa a los admins una sola vez por cruce, con texto sin nombres ni montos", async () => {
    const admin = createInMemorySupabase({
      application_requests: [...bad(3), ...good(3)],
      reservations: [],
      estured_fee_payments: [],
      residence_quality_alert_marks: [],
    }).client as unknown as SupabaseClient;
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(1);
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(0);
    expect(adminCalls).toHaveLength(1);
    expect(adminCalls[0]).toMatchObject({ entityType: "residences", entityId: "r1" });
    expect(String(adminCalls[0].body)).not.toMatch(/\$|USD|ARS/);
  });

  it("no avisa por debajo del umbral", async () => {
    const admin = createInMemorySupabase({
      application_requests: [...bad(2), ...good(1)],
      reservations: [],
      estured_fee_payments: [],
      residence_quality_alert_marks: [],
    }).client as unknown as SupabaseClient;
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(0);
    expect(adminCalls).toHaveLength(0);
  });

  it("reinicia la marca cuando deja de cumplir y vuelve a avisar en el próximo cruce", async () => {
    const mem = createInMemorySupabase({
      application_requests: [...bad(3), ...good(3)],
      reservations: [],
      estured_fee_payments: [],
      residence_quality_alert_marks: [],
    });
    const admin = mem.client as unknown as SupabaseClient;
    await notifyQualitySignalAlerts(admin, NOW);
    // Entran 4 contactos buenos: 3 de 10 = 30 % → deja de cumplir.
    await admin.from("application_requests").insert(good(4).map((r, i) => ({ ...r, id: `x${i}` })));
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(0);
    const { data: marks } = await admin.from("residence_quality_alert_marks").select("residence_id");
    expect(marks).toEqual([]);
    // Entran 6 casos más: 9 de 16 → vuelve a cruzar.
    await admin.from("application_requests").insert(bad(6).map((r, i) => ({ ...r, id: `y${i}` })));
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(1);
    expect(adminCalls).toHaveLength(2);
  });

  it("si el aviso no llega a ningún admin, libera la marca y reintenta", async () => {
    const admin = createInMemorySupabase({
      application_requests: [...bad(3), ...good(3)],
      reservations: [],
      estured_fee_payments: [],
      residence_quality_alert_marks: [],
    }).client as unknown as SupabaseClient;
    delivered = 0;
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(0);
    const { data: marks } = await admin.from("residence_quality_alert_marks").select("residence_id");
    expect(marks).toEqual([]);
    delivered = 1;
    expect((await notifyQualitySignalAlerts(admin, NOW)).notifiedCount).toBe(1);
    expect(adminCalls).toHaveLength(2);
  });
});
