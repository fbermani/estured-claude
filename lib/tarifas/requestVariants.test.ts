import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { withVariantNames } from "@/lib/tarifas/requestVariants";

const client = (result: { data: unknown; error: unknown }) =>
  ({ from: () => ({ select: () => ({ in: () => ({ not: async () => result }) }) }) }) as unknown as SupabaseClient;
const rows = [
  { id: "a", room_types: { name: "Doble" } },
  { id: "b", room_types: { name: "Doble" } },
  { id: "c", room_types: null },
];

describe("withVariantNames (DR94 c)", () => {
  it("suma la variante elegida solo a las solicitudes que la tienen", async () => {
    const out = await withVariantNames(client({ data: [{ id: "a", rate_variant_label: "Cama de abajo" }], error: null }), rows);
    expect(out.map((r) => r.room_types?.name ?? null)).toEqual(["Doble, Cama de abajo", "Doble", null]);
  });
  it("sin la migración 0126 deja los nombres como estaban", async () => {
    const out = await withVariantNames(client({ data: null, error: { code: "42703", message: "column does not exist" } }), rows);
    expect(out).toBe(rows);
  });
});
