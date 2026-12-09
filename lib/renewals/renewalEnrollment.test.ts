import { describe, expect, it } from "vitest";
import { renewalChargesEnrollment, renewalEnrollmentCount, renewalEnrollmentUsd } from "@/lib/renewals/renewalEnrollment";

describe("matrícula en renovación (DR93 (b), P2 columna B)", () => {
  it.each([
    ["12 inicial + 6", 12, 6, true],
    ["6 + 6", 6, 6, false],
    ["6 + 7", 6, 7, true],
    ["6 + 6 + 6: 1.ª renovación", 6, 6, false],
    ["6 + 6 + 6: 2.ª renovación (entra al mes 13)", 12, 6, true],
    ["12 + 12", 12, 12, true],
    ["11 + 1 (termina en el mes 12)", 11, 1, false],
    ["12 + 1 (entra al mes 13)", 12, 1, true],
    ["24 + 6 (entra al mes 25)", 24, 6, true],
    ["18 + 6 (sigue en el año 2)", 18, 6, false],
  ])("%s", (_label, previous, renewal, expected) => {
    expect(renewalChargesEnrollment(previous, renewal)).toBe(expected);
  });

  it("una renovación que cruza dos años nuevos suma dos matrículas (supuesto DR93)", () => {
    expect(renewalEnrollmentCount(6, 24)).toBe(2);
    expect(renewalEnrollmentUsd({ previousMonths: 6, renewalMonths: 24, enrollmentUsd: 300 })).toBe(600);
  });

  it("monto al 100 % cuando corresponde", () => {
    expect(renewalEnrollmentUsd({ previousMonths: 12, renewalMonths: 6, enrollmentUsd: 450.5 })).toBe(450.5);
    expect(renewalEnrollmentUsd({ previousMonths: 6, renewalMonths: 6, enrollmentUsd: 450 })).toBe(0);
  });

  it("sin matrícula en la residencia no cobra nada", () => {
    expect(renewalEnrollmentUsd({ previousMonths: 12, renewalMonths: 12, enrollmentUsd: null })).toBe(0);
    expect(renewalEnrollmentUsd({ previousMonths: 12, renewalMonths: 12, enrollmentUsd: 0 })).toBe(0);
  });

  it("datos inválidos nunca inventan un cobro", () => {
    expect(renewalEnrollmentCount(0, 12)).toBe(0);
    expect(renewalEnrollmentCount(12, 0)).toBe(0);
    expect(renewalEnrollmentCount(-1, 13)).toBe(0);
    expect(renewalEnrollmentCount(6.5, 7)).toBe(0);
    expect(renewalEnrollmentCount(Number.NaN, 7)).toBe(0);
  });
});
