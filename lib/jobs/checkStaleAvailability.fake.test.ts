import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const residenceCalls: Array<Record<string, unknown>> = [];
let failNotify = false;
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({
  notifyResidenceTeam: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    if (failNotify) throw new Error("push caído");
    residenceCalls.push(p);
  }),
}));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));

import { checkStaleAvailability } from "@/lib/jobs/checkStaleAvailability";

const mk = createInMemorySupabase;
const NOW = new Date("2026-12-02T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 24 * 3_600_000).toISOString();

const row = (id: string, over: Record<string, unknown> = {}) => ({
  id,
  residence_id: "res-1",
  room_type_id: `rt-${id}`,
  status: "available_to_confirm",
  last_confirmed_at: daysAgo(31),
  hidden_from_search_at: null,
  ...over,
});
const world = (rows: Record<string, unknown>[], extra: Record<string, Record<string, unknown>[]> = {}) => ({
  profile_availability: rows,
  residences: [{ id: "res-1", status: "verified_active" }, { id: "res-2", status: "draft" }],
  room_types: rows.map((r) => ({ id: r.room_type_id, is_active: true })),
  ...extra,
});

beforeEach(() => {
  residenceCalls.length = 0;
  failNotify = false;
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("checkStaleAvailability: avisos a la residencia (Q5, Q6)", () => {
  it("Q5: a los 30 días avisa una sola vez, aunque el job corra de nuevo", async () => {
    const admin = mk(world([row("a")])).client as unknown as SupabaseClient;
    expect((await checkStaleAvailability(admin)).markedStale).toBe(1);
    expect(residenceCalls).toEqual([{ residenceId: "res-1", event: "availability_stale", entityId: "res-1" }]);
    await checkStaleAvailability(admin);
    expect(residenceCalls).toHaveLength(1);
  });

  it("Q5: varios tipos de la misma residencia dan un solo aviso por corrida", async () => {
    const admin = mk(world([row("a"), row("b")])).client as unknown as SupabaseClient;
    await checkStaleAvailability(admin);
    expect(residenceCalls).toHaveLength(1);
  });

  it("Q5: si la residencia actualiza y vuelve a quedar vieja, el aviso sale otra vez (ciclo nuevo)", async () => {
    const { client, tables } = mk(world([row("a")]));
    const admin = client as unknown as SupabaseClient;
    await checkStaleAvailability(admin);
    // La residencia actualiza: vuelve a «available_to_confirm» con fecha nueva.
    Object.assign(tables.profile_availability[0], { status: "available_to_confirm", last_confirmed_at: daysAgo(1) });
    await checkStaleAvailability(admin);
    expect(residenceCalls).toHaveLength(1);
    // Pasan otros 30 días.
    Object.assign(tables.profile_availability[0], { last_confirmed_at: daysAgo(31) });
    await checkStaleAvailability(admin);
    expect(residenceCalls).toHaveLength(2);
    expect(residenceCalls[1]).toMatchObject({ event: "availability_stale" });
  });

  it("no avisa si la disponibilidad está al día", async () => {
    const admin = mk(world([row("a", { last_confirmed_at: daysAgo(10) })])).client as unknown as SupabaseClient;
    expect((await checkStaleAvailability(admin)).markedStale).toBe(0);
    expect(residenceCalls).toHaveLength(0);
  });

  it("no avisa si la residencia no está publicada o el tipo de habitación está inactivo", async () => {
    const admin = mk({
      profile_availability: [row("a", { residence_id: "res-2" }), row("b")],
      residences: [{ id: "res-1", status: "verified_active" }, { id: "res-2", status: "draft" }],
      room_types: [{ id: "rt-a", is_active: true }, { id: "rt-b", is_active: false }],
    }).client as unknown as SupabaseClient;
    await checkStaleAvailability(admin);
    expect(residenceCalls).toHaveLength(0);
  });

  it("Q6: a los 45 días avisa una vez que quedó oculta de las búsquedas", async () => {
    const admin = mk(world([row("a", { status: "not_updated", last_confirmed_at: daysAgo(46) })])).client as unknown as SupabaseClient;
    expect((await checkStaleAvailability(admin)).hiddenCount).toBe(1);
    expect(residenceCalls).toEqual([{ residenceId: "res-1", event: "availability_hidden", entityId: "res-1" }]);
    await checkStaleAvailability(admin);
    expect(residenceCalls).toHaveLength(1);
  });

  it("Q6: si una fila cruza los dos umbrales en la misma corrida, solo sale el aviso de ocultamiento", async () => {
    const admin = mk(world([row("a", { last_confirmed_at: daysAgo(50) })])).client as unknown as SupabaseClient;
    const result = await checkStaleAvailability(admin);
    expect(result).toEqual({ markedStale: 1, hiddenCount: 1 });
    expect(residenceCalls.map((c) => c.event)).toEqual(["availability_hidden"]);
  });

  it("un aviso que falla no rompe el job ni deshace el cambio de estado", async () => {
    failNotify = true;
    const { client, tables } = mk(world([row("a")]));
    const result = await checkStaleAvailability(client as unknown as SupabaseClient);
    expect(result.markedStale).toBe(1);
    expect(tables.profile_availability[0].status).toBe("not_updated");
  });
});
