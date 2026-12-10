import { describe, expect, it } from "vitest";
import {
  cheapestVariant,
  clampMinimumStayGrid,
  enrollmentPercentForStart,
  groupMonthRanges,
  minimumStayForStart,
  monthIndexFromIso,
  parseEnrollmentGrid,
  parseEnrollmentGridInput,
  parseMinimumStayGridInput,
  parseRoomTypeRatesInput,
  resolveVariantChoice,
  shouldRecalculateForNewStart,
  enrollmentSeasonSummary,
  formatPriceText,
  minimumStaySeasonSummary,
  parsePriceText,
} from "@/lib/tarifas/rules";
import { resolveEnrollment, resolveReservationMoney } from "@/lib/applications/reservationMoney";

const MAY_JUL_50_NOV_0 = [100, 100, 100, 100, 50, 50, 50, 100, 100, 100, 0, 100];

describe("monthIndexFromIso", () => {
  it("toma el mes del texto, sin Date", () => {
    expect(monthIndexFromIso("2027-05-01")).toBe(4);
    expect(monthIndexFromIso("2027-12-31")).toBe(11);
    expect(monthIndexFromIso("2027-13-01")).toBeNull();
    expect(monthIndexFromIso("")).toBeNull();
    expect(monthIndexFromIso(null)).toBeNull();
  });
});

describe("matrícula por mes de ingreso", () => {
  it("sin grilla es 100 %", () => {
    expect(enrollmentPercentForStart(null, "2027-05-01")).toBe(100);
  });
  it("usa el mes de la fecha de ingreso", () => {
    expect(enrollmentPercentForStart(MAY_JUL_50_NOV_0, "2027-05-01")).toBe(50);
    expect(enrollmentPercentForStart(MAY_JUL_50_NOV_0, "2027-11-15")).toBe(0);
    expect(enrollmentPercentForStart(MAY_JUL_50_NOV_0, "2027-03-01")).toBe(100);
  });
  it("lee la grilla de la base y descarta valores inválidos", () => {
    expect(parseEnrollmentGrid(MAY_JUL_50_NOV_0)).toEqual(MAY_JUL_50_NOV_0);
    expect(parseEnrollmentGrid([1, 2, 3])).toBeNull();
    expect(parseEnrollmentGrid(Array(12).fill(120))).toBeNull();
    expect(parseEnrollmentGrid(null)).toBeNull();
  });

  const oneMonth = { enrollmentFeeMode: "one_month" as const, enrollmentFeeUsd: null };
  it("con la grilla, 1 mes de renta de la variante elegida y el % del mes de ingreso", () => {
    const r = resolveEnrollment(
      { ...oneMonth, enrollmentByMonthReady: true, enrollmentPercentByMonth: MAY_JUL_50_NOV_0 },
      350,
      "2026-12-09",
      "2027-05-01",
    );
    expect(r).toEqual({ listUsd: 350, discountPercent: 50, netUsd: 175 });
  });
  it("con la grilla ignora el descuento viejo (DR94 d)", () => {
    const r = resolveEnrollment(
      { ...oneMonth, enrollmentDiscountPercent: 50, enrollmentByMonthReady: true, enrollmentPercentByMonth: null },
      400,
      "2026-12-09",
      "2027-03-01",
    );
    expect(r).toEqual({ listUsd: 400, discountPercent: 0, netUsd: 400 });
  });
  it("sin la migración sigue el descuento viejo vigente hoy", () => {
    const r = resolveEnrollment({ ...oneMonth, enrollmentDiscountPercent: 50, enrollmentDiscountUntil: "2026-12-31" }, 400, "2026-12-09", "2027-03-01");
    expect(r).toEqual({ listUsd: 400, discountPercent: 50, netUsd: 200 });
  });
  it("sin fecha de ingreso usa el mes de hoy", () => {
    const r = resolveEnrollment(
      { ...oneMonth, enrollmentByMonthReady: true, enrollmentPercentByMonth: MAY_JUL_50_NOV_0 },
      400,
      "2026-11-02",
    );
    expect(r.netUsd).toBe(0);
  });
  it("matrícula 0 % con pago inicial «solo matrícula» cae al primer mes", () => {
    const money = resolveReservationMoney({
      listMonthlyUsd: 400,
      conditions: {
        ...oneMonth,
        enrollmentByMonthReady: true,
        enrollmentPercentByMonth: MAY_JUL_50_NOV_0,
        depositUsd: null,
        initialPayment: { mode: "enrollment_only", customUsd: null },
      },
      arsPerUsd: 1000,
      today: "2026-12-09",
      startDate: "2027-11-01",
    });
    expect(money.enrollment.netUsd).toBe(0);
    expect(money.initialPayment.usd).toBe(400);
  });
});

describe("estadía mínima por mes de ingreso", () => {
  const grid = [null, null, null, null, null, null, null, null, 3, 2, null, null];
  it("la del mes si es menor al general; si no, el general", () => {
    expect(minimumStayForStart(6, grid, "2027-09-01")).toBe(3);
    expect(minimumStayForStart(6, grid, "2027-10-10")).toBe(2);
    expect(minimumStayForStart(6, grid, "2027-06-01")).toBe(6);
  });
  it("un mes nunca supera al general, aunque la base tenga un valor mayor", () => {
    expect(minimumStayForStart(2, grid, "2027-09-01")).toBe(2);
  });
  it("sin general no hay mínimo", () => {
    expect(minimumStayForStart(null, grid, "2027-09-01")).toBeNull();
  });
  it("valida la grilla: vacío = general, igual al general se guarda vacío, mayor es error", () => {
    const ok = parseMinimumStayGridInput(["", "", "", "", "", "", "", "", 3, 6, "", ""], 6);
    expect(ok).toEqual({ ok: true, value: [null, null, null, null, null, null, null, null, 3, null, null, null] });
    const err = parseMinimumStayGridInput(["", "", "", "", "", "", "", "", 8, "", "", ""], 6);
    expect(err.ok).toBe(false);
    expect(parseMinimumStayGridInput(Array(12).fill(""), 6)).toEqual({ ok: true, value: null });
    expect(parseMinimumStayGridInput([3, ...Array(11).fill("")], null).ok).toBe(false);
  });
  it("si baja el general, los meses mayores o iguales vuelven al general", () => {
    expect(clampMinimumStayGrid(grid, 3)).toEqual([null, null, null, null, null, null, null, null, null, 2, null, null]);
    expect(clampMinimumStayGrid(grid, 2)).toBeNull();
  });
});

describe("grilla de matrícula (input)", () => {
  it("todo al 100 % se guarda como null", () => {
    expect(parseEnrollmentGridInput(Array(12).fill(100), true)).toEqual({ ok: true, value: null });
  });
  it("valida enteros de 0 a 100", () => {
    expect(parseEnrollmentGridInput(MAY_JUL_50_NOV_0, true)).toEqual({ ok: true, value: MAY_JUL_50_NOV_0 });
    expect(parseEnrollmentGridInput([...Array(11).fill(100), 101], true).ok).toBe(false);
    expect(parseEnrollmentGridInput([...Array(11).fill(100), 50.5], true).ok).toBe(false);
    expect(parseEnrollmentGridInput(Array(11).fill(100), true).ok).toBe(false);
  });
  it("sin matrícula no se puede bajar ningún mes", () => {
    expect(parseEnrollmentGridInput(MAY_JUL_50_NOV_0, false).ok).toBe(false);
  });
  it("agrupa rangos para la ficha", () => {
    expect(groupMonthRanges(MAY_JUL_50_NOV_0)).toEqual([
      { from: 0, to: 3, value: 100 },
      { from: 4, to: 6, value: 50 },
      { from: 7, to: 9, value: 100 },
      { from: 10, to: 10, value: 0 },
      { from: 11, to: 11, value: 100 },
    ]);
  });
});

describe("variantes", () => {
  const variants = [
    { id: "a", monthlyPriceUsd: 350, monthlyPriceArs: 520000 },
    { id: "b", monthlyPriceUsd: 310, monthlyPriceArs: 460000 },
  ];
  it("el «desde» es la más barata", () => {
    expect(cheapestVariant(variants)?.id).toBe("b");
    expect(cheapestVariant([])).toBeNull();
  });
  it("el estudiante tiene que elegir si hay variantes", () => {
    expect(resolveVariantChoice(variants, "", { requireChoice: true }).ok).toBe(false);
    expect(resolveVariantChoice(variants, "a", { requireChoice: true })).toEqual({ ok: true, variant: variants[0] });
    expect(resolveVariantChoice(variants, "zzz", { requireChoice: true }).ok).toBe(false);
  });
  it("propuesta del familiar y lista de espera toman la más barata", () => {
    expect(resolveVariantChoice(variants, null, { requireChoice: false })).toEqual({ ok: true, variant: variants[1] });
  });
  it("tipo sin variantes no elige nada", () => {
    expect(resolveVariantChoice([], "a", { requireChoice: true })).toEqual({ ok: true, variant: null });
  });

  it("valida precios y nombres; redondea pesos a 500", () => {
    const ok = parseRoomTypeRatesInput(
      { roomTypeId: "t", price: 0, variants: [{ label: " Cama  de arriba ", price: 461800 }, { label: "Cama de abajo", price: 520000 }] },
      "ARS",
      10_000_000,
    );
    expect(ok).toEqual({
      ok: true,
      value: {
        roomTypeId: "t",
        fromPrice: 462000,
        variants: [
          { id: null, label: "Cama de arriba", price: 462000, sortOrder: 0 },
          { id: null, label: "Cama de abajo", price: 520000, sortOrder: 1 },
        ],
      },
    });
    const dup = parseRoomTypeRatesInput({ roomTypeId: "t", price: 0, variants: [{ label: "Arriba", price: 1 }, { label: "arriba", price: 2 }] }, "USD", 10000);
    expect(dup).toEqual({ ok: false, error: "Ya hay una variante con ese nombre." });
    const noName = parseRoomTypeRatesInput({ roomTypeId: "t", price: 0, variants: [{ label: "", price: 1 }, { label: "B", price: 2 }] }, "USD", 10000);
    expect(noName).toEqual({ ok: false, error: "Poné un nombre para la variante." });
    const zero = parseRoomTypeRatesInput({ roomTypeId: "t", price: 0, variants: [] }, "USD", 10000);
    expect(zero).toEqual({ ok: false, error: "El precio tiene que ser mayor a cero." });
    const five = parseRoomTypeRatesInput(
      { roomTypeId: "t", price: 0, variants: Array.from({ length: 5 }, (_, i) => ({ label: `V${i}x`, price: 10 })) },
      "USD",
      10000,
    );
    expect(five.ok).toBe(false);
  });
  it("una sola variante vuelve a tarifa única con ese precio", () => {
    const r = parseRoomTypeRatesInput({ roomTypeId: "t", price: 999, variants: [{ label: "Cama de abajo", price: 420 }] }, "USD", 10000);
    expect(r).toEqual({ ok: true, value: { roomTypeId: "t", fromPrice: 420, variants: [] } });
  });
});

describe("negociación que cambia la fecha (P11)", () => {
  it("recalcula si cambia el mes y la propuesta no fijó la matrícula", () => {
    expect(shouldRecalculateForNewStart({ originalStart: "2027-03-01", finalStart: "2027-05-01", proposedEnrollmentUsd: null })).toBe(true);
  });
  it("no recalcula si es el mismo mes o si la propuesta fijó la matrícula", () => {
    expect(shouldRecalculateForNewStart({ originalStart: "2027-03-01", finalStart: "2027-03-20", proposedEnrollmentUsd: null })).toBe(false);
    expect(shouldRecalculateForNewStart({ originalStart: "2027-03-01", finalStart: "2027-05-01", proposedEnrollmentUsd: 200 })).toBe(false);
  });
});

describe("texto de los campos de precio", () => {
  it("lee formato argentino y decimal con punto", () => {
    expect(parsePriceText("367.500")).toBe(367500);
    expect(parsePriceText("1.200,5")).toBe(1200.5);
    expect(parsePriceText("260,14")).toBe(260.14);
    expect(parsePriceText("260.14")).toBe(260.14);
    expect(parsePriceText("$ 220")).toBe(220);
  });
  it("vacío o inválido es NaN", () => {
    expect(parsePriceText("")).toBeNaN();
    expect(parsePriceText("abc")).toBeNaN();
    expect(parsePriceText("-5")).toBeNaN();
  });
  it("ida y vuelta conserva el monto", () => {
    for (const n of [220, 260.14, 1200.5, 367500, 1000000]) expect(parsePriceText(formatPriceText(n))).toBe(n);
    expect(formatPriceText(1200.5)).toBe("1.200,50");
  });
});

describe("resúmenes para la ficha", () => {
  it("matrícula: solo los meses rebajados", () => {
    expect(enrollmentSeasonSummary([100, 100, 100, 100, 50, 50, 50, 100, 100, 100, 0, 100])).toBe("mayo a julio: 50 %, noviembre: sin matrícula");
    expect(enrollmentSeasonSummary(null)).toBeNull();
  });
  it("estadía mínima: solo los meses con menos que el general", () => {
    const grid = [null, null, null, null, null, null, null, null, 2, 1, null, 6];
    expect(minimumStaySeasonSummary(3, grid)).toBe("septiembre: 2 meses, octubre: 1 mes");
    expect(minimumStaySeasonSummary(null, grid)).toBeNull();
  });
});
