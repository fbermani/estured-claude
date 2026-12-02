import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type Res = { data: unknown; error: { code?: string; message: string } | null };
let responses: Record<string, Res[]> = {};

function builder(table: string, cols?: string) {
  const b: Record<string, unknown> = {};
  const done = () => {
    const key = table === "residences" ? `residences:${cols?.includes("min_resident_age") ? "age" : "other"}` : table;
    return Promise.resolve(responses[key]?.shift() ?? { data: [], error: null });
  };
  for (const m of ["eq", "neq", "in", "order", "limit"]) b[m] = () => b;
  b.then = (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => done().then(ok, ko);
  return b;
}
vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: () => ({
    from: (t: string) => ({ select: (c: string) => builder(t, c) }),
    storage: { from: () => ({ getPublicUrl: () => ({ data: { publicUrl: "" } }) }) },
  }),
}));

import { getCatalogResidencesWithTotal } from "@/lib/residences/catalog";

const res = (id: string) => ({ id, slug: id, name: id, public_area: null, description: null, min_resident_age: null, max_resident_age: null, accepts_minors: false });
const rt = (id: string, residence_id: string, hidden: string | null) => ({
  id, residence_id, name: "Individual", gender_policy: null, monthly_price_usd: 500, capacity_per_room: 1,
  profile_availability: { status: "available", available_count: 1, hidden_from_search_at: hidden },
});

beforeEach(() => {
  responses = {};
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("catálogo: tipos ocultos por datos vencidos (DR81 n)", () => {
  it("excluye la residencia con tipos cuando todos están ocultos; mantiene la sin tipos y la con algún tipo visible", async () => {
    responses["residences:age"] = [{ data: [res("todos-ocultos"), res("sin-tipos"), res("mixta")], error: null }];
    responses["room_types"] = [{ data: [rt("t1", "todos-ocultos", "2026-12-01T00:00:00Z"), rt("t2", "mixta", "2026-12-01T00:00:00Z"), rt("t3", "mixta", null)], error: null }];
    const r = await getCatalogResidencesWithTotal({});
    expect(r.residences.map((x) => x.slug).sort()).toEqual(["mixta", "sin-tipos"]);
    expect(r.total).toBe(3);
    expect(r.residences.find((x) => x.slug === "mixta")?.priceFromUsd).toBe(500);
  });
});
