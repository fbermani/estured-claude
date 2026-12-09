import { describe, expect, it } from "vitest";
import { estimateRenewal, type RenewalQuote } from "@/lib/renewals/renewalQuote";
import { calculateFeeEstimate } from "@/lib/applications/fee";

const usdQuote = (over: Partial<RenewalQuote> = {}): RenewalQuote => ({
  currency: "USD",
  monthlyUsd: 500,
  monthlyArs: null,
  enrollmentUsd: 300,
  enrollmentArs: null,
  previousMonths: 12,
  arsPerUsd: 1000,
  methods: [],
  ...over,
});

describe("estimateRenewal (DR93 (c))", () => {
  it("12 + 6 en USD: renta + una matrícula y fee con la fórmula de la reserva inicial", () => {
    const e = estimateRenewal(usdQuote(), 6)!;
    expect(e.enrollmentCount).toBe(1);
    expect(e.rentUsd).toBe(3000);
    expect(e.totalUsd).toBe(3300);
    expect(e.totalArs).toBe(3_300_000);
    expect(e.feeArs).toBe(calculateFeeEstimate({ monthlyPriceUsd: 500, durationMonths: 6, enrollmentFeeUsd: 300, arsPerUsd: 1000 }).estimatedFeeArs);
  });

  it("6 + 6: sin matrícula; el fee no la incluye", () => {
    const e = estimateRenewal(usdQuote({ previousMonths: 6 }), 6)!;
    expect(e.enrollmentCount).toBe(0);
    expect(e.totalUsd).toBe(3000);
    expect(e.feeArs).toBe(calculateFeeEstimate({ monthlyPriceUsd: 500, durationMonths: 6, arsPerUsd: 1000 }).estimatedFeeArs);
  });

  it("residencia sin matrícula: nunca suma matrícula", () => {
    expect(estimateRenewal(usdQuote({ enrollmentUsd: null }), 12)!.enrollmentCount).toBe(0);
  });

  it("tarifa en pesos: usa los pesos nativos y redondea a 500", () => {
    const quote = usdQuote({ currency: "ARS", monthlyArs: 600_250, monthlyUsd: 600.25, enrollmentArs: 600_250, enrollmentUsd: 600.25 });
    const e = estimateRenewal(quote, 6)!;
    expect(e.currency).toBe("ARS");
    expect(e.rentArs).toBe(3_601_500);
    expect(e.totalArs % 500).toBe(0);
    expect(e.totalUsd % 5).toBe(0);
  });

  it("sin tarifa o con meses inválidos no estima", () => {
    expect(estimateRenewal(usdQuote({ monthlyUsd: null }), 6)).toBeNull();
    expect(estimateRenewal(usdQuote(), 0)).toBeNull();
    expect(estimateRenewal(usdQuote(), 2.5)).toBeNull();
  });
});
