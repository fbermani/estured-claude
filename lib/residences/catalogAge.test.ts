import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

type Res = { data: unknown; error: { code?: string; message: string } | null };
let responses: Record<string, Res[]> = {};

function builder(table: string, cols?: string) {
  const b: Record<string, unknown> = {};
  const done = () => {
    const key = table === "residences" ? `residences:${cols?.includes("rate_currency") ? "age" : cols?.includes("min_resident_age") ? "norate" : "legacy"}` : table;
    // El reintento sin columnas de tarifa (DR89) falla por defecto con columna inexistente: así los tests de legacy siguen igual.
    const fallback = key === "residences:norate" ? { data: null, error: { code: "42703", message: "column does not exist" } } : { data: [], error: null };
    return Promise.resolve(responses[key]?.shift() ?? fallback);
  };
  for (const m of ["eq", "neq", "in", "order", "limit"]) b[m] = () => b;
  b.then = (ok: (v: unknown) => unknown, ko: (e: unknown) => unknown) => done().then(ok, ko);
  return b;
}
vi.mock("@/lib/supabase/admin", () => ({
  getSupabaseAdmin: () => ({ from: (t: string) => ({ select: (c: string) => builder(t, c) }) }),
}));

import { getCatalogResidencesWithTotal } from "@/lib/residences/catalog";

const row = (id: string, min: number, max: number | null, minors = false) => ({
  id, slug: id, name: id, public_area: null, description: null, min_resident_age: min, max_resident_age: max, accepts_minors: minors,
});

beforeEach(() => {
  responses = {};
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("getCatalogResidencesWithTotal (filtro por edad)", () => {
  it("filtra por edad y devuelve el total sin filtrar", async () => {
    responses["residences:age"] = [{ data: [row("a", 18, 25), row("b", 18, null), row("c", 30, null)], error: null }];
    const r = await getCatalogResidencesWithTotal({ studentAge: 27 });
    expect(r.total).toBe(3);
    expect(r.residences.map((x) => x.slug)).toEqual(["b"]);
  });
  it("sin edad no filtra", async () => {
    responses["residences:age"] = [{ data: [row("a", 18, 25), row("c", 30, null)], error: null }];
    expect((await getCatalogResidencesWithTotal()).residences).toHaveLength(2);
  });
  it("cae al select legacy solo ante columna inexistente", async () => {
    responses["residences:age"] = [{ data: null, error: { code: "42703", message: "column x does not exist" } }];
    responses["residences:legacy"] = [{ data: [{ id: "z", slug: "z", name: "z", public_area: null, description: null }], error: null }];
    const r = await getCatalogResidencesWithTotal({ studentAge: 40 });
    expect(r.total).toBe(1);
    expect(r.residences).toHaveLength(1);
  });
  it("sin la migración de tarifa (DR89) conserva la edad", async () => {
    responses["residences:age"] = [{ data: null, error: { code: "42703", message: "column rate_currency does not exist" } }];
    responses["residences:norate"] = [{ data: [row("a", 18, 30), row("c", 30, null)], error: null }];
    const r = await getCatalogResidencesWithTotal({ studentAge: 27 });
    expect(r.total).toBe(2);
    expect(r.residences.map((x) => x.slug)).toEqual(["a"]);
  });
  it("ante otro error no reintenta y devuelve vacío", async () => {
    responses["residences:age"] = [{ data: null, error: { code: "57014", message: "timeout" } }];
    responses["residences:legacy"] = [{ data: [row("a", 18, null)], error: null }];
    expect(await getCatalogResidencesWithTotal()).toEqual({ residences: [], total: 0, reducedSlugs: [] });
  });
  it("error en el select legacy devuelve vacío", async () => {
    responses["residences:age"] = [{ data: null, error: { code: "42703", message: "x" } }];
    responses["residences:legacy"] = [{ data: null, error: { message: "boom" } }];
    expect(await getCatalogResidencesWithTotal()).toEqual({ residences: [], total: 0, reducedSlugs: [] });
  });
});
