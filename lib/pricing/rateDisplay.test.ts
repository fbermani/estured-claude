import { describe, expect, it } from "vitest";
import {
  adjustmentEveryLabel,
  adjustmentState,
  arsToUsdExact,
  arsToUsdRounded,
  displayRate,
  formatAdjustmentMonth,
  parseRateCurrency,
  parseRateAdjustmentIndex,
  rateAdjustmentIndexLabel,
  monthYearToIso,
  adjustmentSummaryLine,
  rateNoticeBullets,
} from "./rateDisplay";

describe("displayRate", () => {
  it("tarifa en USD: deriva pesos redondeados a 500", () => {
    const r = displayRate({ currency: "USD", amount: 320, arsPerUsd: 1480 });
    expect(r).toEqual({ usd: 320, ars: 473_500, currency: "USD", usdDerived: false, arsDerived: true });
  });

  it("tarifa en ARS: deriva USD redondeados a 5", () => {
    const r = displayRate({ currency: "ARS", amount: 480_000, arsPerUsd: 1480 });
    expect(r.ars).toBe(480_000);
    expect(r.usd).toBe(325);
    expect(r.usdDerived).toBe(true);
    expect(r.arsDerived).toBe(false);
  });

  it("redondea el monto en pesos a múltiplos de 500", () => {
    expect(displayRate({ currency: "ARS", amount: 480_120, arsPerUsd: 1480 }).ars).toBe(480_000);
  });

  it("cotización inválida no rompe", () => {
    expect(arsToUsdRounded(480_000, 0)).toBe(0);
    expect(arsToUsdExact(480_000, 0)).toBe(0);
  });
});

describe("arsToUsdExact", () => {
  it("2 decimales sin redondear a 5", () => {
    expect(arsToUsdExact(480_000, 1480)).toBe(324.32);
  });
});

describe("adjustmentState", () => {
  const base = { currency: "ARS" as const, policy: "quarterly", today: "2026-12-06" };
  it("USD o sin política: none", () => {
    expect(adjustmentState({ ...base, currency: "USD", nextOn: "2027-03-01" })).toBe("none");
    expect(adjustmentState({ ...base, policy: "none", nextOn: null })).toBe("none");
  });
  it("sin fecha: ok", () => {
    expect(adjustmentState({ ...base, nextOn: null })).toBe("ok");
  });
  it("fecha pasada: overdue", () => {
    expect(adjustmentState({ ...base, nextOn: "2026-10-01" })).toBe("overdue");
  });
  it("fecha dentro de 45 días: soon; más lejos: ok", () => {
    expect(adjustmentState({ ...base, nextOn: "2027-01-10" })).toBe("soon");
    expect(adjustmentState({ ...base, nextOn: "2027-03-01" })).toBe("ok");
  });
});

describe("etiquetas", () => {
  it("periodicidad", () => {
    expect(adjustmentEveryLabel("monthly")).toBe("cada mes");
    expect(adjustmentEveryLabel("quarterly")).toBe("cada 3 meses");
    expect(adjustmentEveryLabel("semiannual")).toBe("cada 6 meses");
    expect(adjustmentEveryLabel("annual")).toBe("cada año");
    expect(adjustmentEveryLabel("none")).toBeNull();
  });
  it("mes de ajuste", () => {
    expect(formatAdjustmentMonth("2027-03-15")).toBe("mar 2027");
    expect(formatAdjustmentMonth(null)).toBeNull();
  });
  it("parseRateCurrency", () => {
    expect(parseRateCurrency("ARS")).toBe("ARS");
    expect(parseRateCurrency("otra")).toBe("USD");
  });
});

describe("DR92: índice de ajuste", () => {
  it("whitelist: solo ipc/icl, el resto cae en IPC", () => {
    expect(parseRateAdjustmentIndex("icl")).toBe("icl");
    expect(parseRateAdjustmentIndex("ipc")).toBe("ipc");
    expect(parseRateAdjustmentIndex("ICL")).toBe("ipc");
    expect(parseRateAdjustmentIndex(null)).toBe("ipc");
    expect(parseRateAdjustmentIndex("x'; drop")).toBe("ipc");
  });
  it("etiqueta", () => {
    expect(rateAdjustmentIndexLabel("icl")).toBe("ICL");
    expect(rateAdjustmentIndexLabel(undefined)).toBe("IPC");
  });
  it("monthYearToIso guarda el día 1 y valida", () => {
    expect(monthYearToIso(3, 2027)).toBe("2027-03-01");
    expect(monthYearToIso("12", "2026")).toBe("2026-12-01");
    expect(monthYearToIso(13, 2027)).toBeNull();
    expect(monthYearToIso(3, 1999)).toBeNull();
  });
  it("línea pública", () => {
    expect(adjustmentSummaryLine({ policy: "quarterly", index: "icl", nextOn: "2027-03-01" })).toBe("Ajusta por ICL cada 3 meses · próximo ajuste: mar 2027");
    expect(adjustmentSummaryLine({ policy: "semiannual" })).toBe("Ajusta por IPC cada 6 meses");
    expect(adjustmentSummaryLine({ policy: "none" })).toBeNull();
  });
  it("aviso usa el índice y sigue nulo en USD", () => {
    const n = rateNoticeBullets({ currency: "ARS", policy: "quarterly", nextOn: "2027-03-01", today: "2026-12-09", index: "icl" });
    expect(n?.label).toBe("Ajusta por ICL");
    expect(n?.bullets).toContain("Ajusta por ICL cada 3 meses.");
    expect(rateNoticeBullets({ currency: "USD", policy: "quarterly", nextOn: null, today: "2026-12-09", index: "icl" })).toBeNull();
  });
});
