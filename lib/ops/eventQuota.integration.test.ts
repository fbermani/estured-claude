import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it } from "vitest";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
const enabled = Boolean(url && serviceKey && anonKey);
// Además del guard general de Vitest, estas pruebas solo escriben en el proyecto de desarrollo conocido.
if (enabled && new URL(url).hostname !== "gyfbtsuibmecefwovdgh.supabase.co") throw new Error("La prueba de cuota solo puede correr en estured-dev");
const admin = enabled ? createClient(url, serviceKey, { auth: { persistSession: false } }) : null;
const anon = enabled ? createClient(url, anonKey, { auth: { persistSession: false } }) : null;
const kind = `test_quota_${randomUUID()}`;
const day = "2099-01-01";

describe.skipIf(!enabled)("cuota de eventos en estured-dev", () => {
  afterAll(async () => {
    const { error } = await admin!.from("ops_daily_counters").delete().eq("day", day).eq("key", kind);
    if (error) throw error;
  });

  it("no supera el cupo ante pedidos simultáneos y cuenta los rechazados", async () => {
    const results = await Promise.all(Array.from({ length: 30 }, () => admin!.rpc("ops_consume_event_quota", {
      p_day: day, p_kind: kind, p_cap: 7,
    })));
    expect(results.filter((r) => r.error)).toEqual([]);
    expect(results.filter((r) => r.data === true)).toHaveLength(7);
    expect(results.filter((r) => r.data === false)).toHaveLength(23);
    const { data, error } = await admin!.from("ops_daily_counters").select("metric,count").eq("day", day).eq("key", kind);
    expect(error).toBeNull();
    expect(data).toEqual(expect.arrayContaining([{ metric: "events", count: 7 }, { metric: "capped", count: 23 }]));
  });

  it("no permite que un visitante invoque la función", async () => {
    const { error } = await anon!.rpc("ops_consume_event_quota", { p_day: day, p_kind: kind, p_cap: 7 });
    expect(error).not.toBeNull();
  });
});
