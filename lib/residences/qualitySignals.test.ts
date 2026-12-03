import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";
import { computeQualitySignals, isQualityAlert, QUALITY_ALERT_MIN_CASES, QUALITY_ALERT_MIN_SHARE } from "@/lib/residences/qualitySignals";

const NOW = new Date("2026-12-02T12:00:00Z");
const daysAgo = (d: number) => new Date(NOW.getTime() - d * 86_400_000).toISOString();

describe("isQualityAlert (DR80 (i))", () => {
  it("umbrales: 3 casos y 50 %", () => {
    expect(QUALITY_ALERT_MIN_CASES).toBe(3);
    expect(QUALITY_ALERT_MIN_SHARE).toBe(0.5);
  });
  it("alerta con 3 casos y 50 % exacto", () => {
    expect(isQualityAlert({ contacts: 6, cases: 3 })).toBe(true);
  });
  it("no alerta con 2 casos aunque sean 100 %", () => {
    expect(isQualityAlert({ contacts: 2, cases: 2 })).toBe(false);
  });
  it("no alerta con 3 casos pero menos de 50 %", () => {
    expect(isQualityAlert({ contacts: 7, cases: 3 })).toBe(false);
  });
  it("no alerta sin contactos", () => {
    expect(isQualityAlert({ contacts: 0, cases: 0 })).toBe(false);
  });
});

describe("computeQualitySignals", () => {
  const app = (id: string, residence_id: string, status: string, contactDaysAgo: number | null = 10) => ({
    id,
    residence_id,
    status,
    contact_established_at: contactDaysAgo === null ? null : daysAgo(contactDaysAgo),
  });

  it("cuenta cada solicitud una sola vez aunque tenga dos señales (fee vencido y revocación)", async () => {
    const admin = createInMemorySupabase({
      application_requests: [app("a1", "r1", "converted_to_reservation"), app("a2", "r1", "expired_no_student_payment")],
      reservations: [{ id: "v1", application_request_id: "a1", status: "cancelled_by_student", cancellation_reason_code: "student_revocation_right" }],
      estured_fee_payments: [{ id: "f1", reservation_id: "v1", renewal_offer_id: null, status: "expired" }],
    }).client as unknown as SupabaseClient;
    const res = await computeQualitySignals(admin, { now: NOW });
    expect(res.get("r1")).toEqual({ contacts: 2, cases: 2, withoutPayment: 1, feeOverdue: 1, revocations: 1, unanswered: 0 });
  });

  it("un fee reabierto y pagado no cuenta; renovaciones y solicitudes sin contacto o fuera de 90 días quedan fuera", async () => {
    const admin = createInMemorySupabase({
      application_requests: [
        app("a1", "r1", "converted_to_reservation"),
        app("a2", "r1", "rejected", null),
        app("a3", "r1", "expired_no_student_payment", 91),
      ],
      reservations: [{ id: "v1", application_request_id: "a1", status: "confirmed", cancellation_reason_code: null }],
      estured_fee_payments: [
        { id: "f1", reservation_id: "v1", renewal_offer_id: null, status: "paid" },
        { id: "f2", reservation_id: null, renewal_offer_id: "o1", status: "expired" },
      ],
    }).client as unknown as SupabaseClient;
    const res = await computeQualitySignals(admin, { now: NOW });
    expect(res.get("r1")).toEqual({ contacts: 1, cases: 0, withoutPayment: 0, feeOverdue: 0, revocations: 0, unanswered: 0 });
  });

  it("cuenta aparte las solicitudes sin respuesta de los últimos 90 días, sin sumarlas a contactos ni casos", async () => {
    const noResponse = (id: string, residence_id: string, days: number) => ({
      ...app(id, residence_id, "expired_no_residence_response", null),
      expires_at: daysAgo(days),
    });
    const admin = createInMemorySupabase({
      application_requests: [noResponse("a1", "r1", 5), noResponse("a2", "r1", 91), noResponse("a3", "r2", 5)],
      reservations: [],
      estured_fee_payments: [],
    }).client as unknown as SupabaseClient;
    const res = await computeQualitySignals(admin, { now: NOW });
    expect(res.get("r1")).toEqual({ contacts: 0, cases: 0, withoutPayment: 0, feeOverdue: 0, revocations: 0, unanswered: 1 });
    expect(isQualityAlert(res.get("r1")!)).toBe(false);
    const one = await computeQualitySignals(admin, { now: NOW, residenceId: "r2" });
    expect([...one.keys()]).toEqual(["r2"]);
  });

  it("agrupa por residencia", async () => {
    const admin = createInMemorySupabase({
      application_requests: [app("a1", "r1", "expired_no_student_payment"), app("a2", "r2", "contact_established")],
      reservations: [],
      estured_fee_payments: [],
    }).client as unknown as SupabaseClient;
    const res = await computeQualitySignals(admin, { now: NOW });
    expect(res.get("r1")?.cases).toBe(1);
    expect(res.get("r2")?.cases).toBe(0);
  });
});
