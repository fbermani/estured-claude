import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/exchange/rate", () => ({ getCurrentExchangeRate: async () => ({ arsPerUsd: 1500 }) }));

import { effectiveMonthlyPrice } from "./loadRequestableRoomType";

function fakeAdmin(rateCurrency: string | null, error: { message: string } | null = null) {
  return {
    from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: rateCurrency ? { rate_currency: rateCurrency } : null, error }) }) }) }),
  } as never;
}

describe("effectiveMonthlyPrice (DR89)", () => {
  it("residencia en USD: usa el USD guardado y no hay monto nativo en pesos", async () => {
    expect(await effectiveMonthlyPrice(fakeAdmin("USD"), "r", { monthly_price_usd: 320, monthly_price_ars: 473500 })).toEqual({ usd: 320, nativeArs: null });
  });
  it("residencia en pesos: deriva el USD con la cotización de hoy y conserva los pesos", async () => {
    expect(await effectiveMonthlyPrice(fakeAdmin("ARS"), "r", { monthly_price_usd: 300, monthly_price_ars: 480000 })).toEqual({ usd: 320, nativeArs: 480000 });
  });
  it("si falla la lectura de la moneda, cae al USD guardado", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await effectiveMonthlyPrice(fakeAdmin(null, { message: "x" }), "r", { monthly_price_usd: 300, monthly_price_ars: 480000 })).toEqual({ usd: 300, nativeArs: null });
  });
});
