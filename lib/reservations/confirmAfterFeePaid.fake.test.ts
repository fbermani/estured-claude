import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Ciclo 71 (DR8) — `confirmReservationAfterFeePaid` idempotente y seguro, con un cliente falso (sin base real: el test de
 * integración vive en confirmAfterFeePaid.test.ts y toca datos demo). Las dependencias laterales se mockean para contar efectos.
 */
const sideEffects = {
  receipts: 0,
  waitlist: 0,
  stayChange: 0,
  milestone: 0,
  promote: 0,
  audit: [] as string[],
  withReceipt: [] as boolean[],
  residenceEvents: [] as string[],
  lifecycle: [] as string[],
};
vi.mock("@/lib/audit", () => ({
  createAuditLog: vi.fn(async (_admin: unknown, entry: { action: string }) => {
    sideEffects.audit.push(entry.action);
    return true;
  }),
  alertAdminsOfAuditFailure: vi.fn(async () => {}),
}));
const adminAlerts: Array<Record<string, unknown>> = [];
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({
  notifyAdminsSafe: vi.fn(async (_admin: unknown, p: Record<string, unknown>) => {
    adminAlerts.push(p);
  }),
}));
vi.mock("@/lib/payments/feeOutcomeNotices", () => ({
  notifyFeeOutcome: vi.fn(async (_admin: unknown, p: { withReceipt?: boolean }) => {
    sideEffects.milestone += 1;
    sideEffects.withReceipt.push(Boolean(p.withReceipt));
  }),
}));
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({
  notifyResidenceTeam: vi.fn(async (_admin: unknown, p: { event: string; entityId: string }) => {
    sideEffects.residenceEvents.push(`${p.event}:${p.entityId}`);
  }),
}));
vi.mock("@/lib/applications/lifecycleNotices", () => ({
  notifyApplicationLifecycle: vi.fn(async (_admin: unknown, applicationId: string, event: string) => {
    sideEffects.lifecycle.push(`${event}:${applicationId}`);
  }),
}));
vi.mock("@/lib/waitlist-entries/removeWaitlistEntriesOnConfirmedReservation", () => ({
  removeWaitlistEntriesOnConfirmedReservation: vi.fn(async () => {
    sideEffects.waitlist += 1;
  }),
}));
vi.mock("@/lib/applications/roomTypeQueue", () => ({
  promoteNextQueuedApplication: vi.fn(async () => {
    sideEffects.promote += 1;
  }),
}));
vi.mock("@/lib/stayChange/resolveStayChangeIntent", () => ({
  resolveStayChangeIntentOnReservation: vi.fn(async () => {
    sideEffects.stayChange += 1;
  }),
}));
vi.mock("@/lib/receipts/receiptNumber", () => ({
  insertReceiptWithRetry: vi.fn(async () => {
    sideEffects.receipts += 1;
    return { data: { id: "rc-new" }, error: null, verificationCode: "code-1", attempts: 1 };
  }),
}));

import { confirmReservationAfterFeePaid } from "@/lib/reservations/confirmAfterFeePaid";

type Db = {
  feeStatus: string;
  reservationStatus: string;
  bookingReceiptId?: string | null;
  residencePaymentStatus?: string;
  /** Filas que devuelve el UPDATE condicional de la reserva (0 = otro la confirmó primero). */
  confirmRows: number;
  siblings?: Array<{ id: string; status: string; room_type_id: string | null }>;
  /** Filas que devuelve el UPDATE condicional de cada solicitud hermana (0 = otra llamada ya la cerró). Por defecto 1. */
  siblingClaimRows?: number;
};

type Rpc = { fn: string; args: Record<string, unknown> };
type Write = { table: string; patch: Record<string, unknown>; filters: Array<[string, unknown[]]> };

function fakeAdmin(db: Db) {
  const writes: Write[] = [];
  const rpcs: Rpc[] = [];
  const rowFor = (table: string): Record<string, unknown> | null => {
    switch (table) {
      case "estured_fee_payments":
        return { id: "fee-1", status: db.feeStatus, reservation_id: "r1", payer_user_id: "u1", beneficiary_student_profile_id: "sp1", fee_amount_ars: 140500, fee_amount_usd: null, payment_currency: "ARS", payer_billing_name: "X", paid_at: "2026-10-24T15:00:00Z" };
      case "reservations":
        return {
          id: "r1",
          status: db.reservationStatus,
          booking_receipt_id: db.bookingReceiptId ?? null,
          application_request_id: "a1",
          student_profile_id: "sp1",
          residence_id: "res1",
          room_type_id: "rt1",
          snapshot_id: "s1",
          external_residence_payment_id: "p1",
          start_date: "2026-11-01",
        };
      case "external_residence_payments":
        return { status: db.residencePaymentStatus ?? "reported_received_by_residence", amount_reported_usd: 350, amount_reported_ars: 532000, reported_received_at: "2026-10-23T10:00:00Z" };
      case "profile_availability":
        return { id: "pa1", available_count: 2, status: "available_to_confirm" };
      default:
        return { id: `${table}-1`, first_name: "Lucía", last_initial: "F", name: "N" };
    }
  };
  const admin = {
    rpc: (fn: string, args: Record<string, unknown>) => {
      rpcs.push({ fn, args });
      return Promise.resolve({ data: null, error: null });
    },
    from(table: string) {
      const state = { op: "select", patch: {} as Record<string, unknown>, filters: [] as Array<[string, unknown[]]> };
      const record = (name: string) => (...args: unknown[]) => {
        state.filters.push([name, args]);
        return builder;
      };
      const builder: Record<string, unknown> = {
        select: () => builder,
        insert: (patch: Record<string, unknown>) => {
          state.op = "insert";
          writes.push({ table, patch, filters: [] });
          return builder;
        },
        update: (patch: Record<string, unknown>) => {
          state.op = "update";
          state.patch = patch;
          return builder;
        },
        eq: record("eq"),
        neq: record("neq"),
        in: record("in"),
        single: () => Promise.resolve({ data: rowFor(table), error: null }),
        maybeSingle: () => Promise.resolve({ data: rowFor(table), error: null }),
        then: (res: (v: unknown) => unknown, rej?: (e: unknown) => unknown) => {
          let result: { data: unknown; error: null };
          if (state.op === "update") {
            writes.push({ table, patch: state.patch, filters: state.filters });
            const conditional = state.filters.some(([n, a]) => n === "eq" && a[0] === "status" && a[1] === "pending_estured_fee");
            const siblingClaim = table === "application_requests" && state.filters.some(([n, a]) => n === "eq" && a[0] === "status" && a[1] === "paused_due_to_other_active_request");
            result = {
              data: table === "reservations" && conditional
                ? Array.from({ length: db.confirmRows }, () => ({ id: "r1" }))
                : siblingClaim
                  ? Array.from({ length: db.siblingClaimRows ?? 1 }, () => ({ id: "sib1" }))
                  : [],
              error: null,
            };
          } else if (state.op === "insert") {
            result = { data: null, error: null };
          } else {
            result = { data: table === "application_requests" ? (db.siblings ?? []) : [], error: null };
          }
          return Promise.resolve(result).then(res, rej);
        },
      };
      return builder;
    },
  } as unknown as SupabaseClient;
  return { admin, writes, rpcs };
}

const run = (admin: SupabaseClient) => confirmReservationAfterFeePaid(admin, { feePaymentId: "fee-1", actorUserId: "admin-1", actorRole: "admin" });
const noSideEffects = () => {
  expect(sideEffects.receipts).toBe(0);
  expect(sideEffects.waitlist).toBe(0);
  expect(sideEffects.stayChange).toBe(0);
  expect(sideEffects.milestone).toBe(0);
  expect(sideEffects.promote).toBe(0);
  expect(sideEffects.audit).toEqual([]);
  expect(sideEffects.residenceEvents).toEqual([]);
};

beforeEach(() => {
  Object.assign(sideEffects, { receipts: 0, waitlist: 0, stayChange: 0, milestone: 0, promote: 0, audit: [], withReceipt: [], residenceEvents: [], lifecycle: [] });
  adminAlerts.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("confirmReservationAfterFeePaid (cliente falso)", () => {
  it("fee paid + reserva pending_estured_fee: confirma con UPDATE condicional, emite UN comprobante y deja la factura pendiente", async () => {
    const { admin, writes, rpcs } = fakeAdmin({ feeStatus: "paid", reservationStatus: "pending_estured_fee", confirmRows: 1 });
    const result = await run(admin);
    expect(result).toEqual({ ok: true, reservationId: "r1", receiptId: "rc-new", verificationCode: "code-1" });

    const confirmUpdate = writes.find((w) => w.table === "reservations" && w.patch.status === "confirmed");
    expect(confirmUpdate).toBeDefined();
    expect(confirmUpdate!.filters).toEqual(expect.arrayContaining([["eq", ["id", "r1"]], ["eq", ["status", "pending_estured_fee"]]]));
    expect(sideEffects.receipts).toBe(1);
    expect(writes.some((w) => w.table === "reservations" && w.patch.booking_receipt_id === "rc-new")).toBe(true);
    expect(writes.some((w) => w.table === "estured_fee_payments" && w.patch.fiscal_invoice_status === "pending_issue")).toBe(true);
    expect(rpcs.filter((r) => r.fn === "decrement_profile_availability")).toHaveLength(1);
    expect(sideEffects.audit).toEqual(["reservation_confirmed"]);
    expect(sideEffects.milestone).toBe(1);
    expect(sideEffects.withReceipt).toEqual([true]);
    // DR80 (a): la residencia recibe UN aviso, sobre la solicitud.
    expect(sideEffects.residenceEvents).toEqual(["reservation_fee_confirmed:a1"]);
  });

  it("DR80: si falla el comprobante, la reserva queda confirmada y los avisos salen igual (sin mencionar comprobante)", async () => {
    const receipts = await import("@/lib/receipts/receiptNumber");
    vi.mocked(receipts.insertReceiptWithRetry).mockResolvedValueOnce({ data: null, error: { code: "x" }, verificationCode: "", attempts: 3 } as never);
    const { admin } = fakeAdmin({ feeStatus: "paid", reservationStatus: "pending_estured_fee", confirmRows: 1 });
    expect(await run(admin)).toMatchObject({ ok: true, receiptId: "" });
    expect(sideEffects.milestone).toBe(1);
    expect(sideEffects.withReceipt).toEqual([false]);
    expect(sideEffects.residenceEvents).toEqual(["reservation_fee_confirmed:a1"]);
    // F-11: el admin se entera para regenerar el comprobante; el aviso no menciona montos ni personas.
    expect(adminAlerts).toHaveLength(1);
    expect(adminAlerts[0]).toMatchObject({ entityType: "reservations", entityId: "r1" });
  });

  it("F-11: con comprobante generado no avisa al admin", async () => {
    const { admin } = fakeAdmin({ feeStatus: "paid", reservationStatus: "pending_estured_fee", confirmRows: 1 });
    await run(admin);
    expect(adminAlerts).toHaveLength(0);
  });

  it("DR80: una segunda llamada (reserva ya confirmada) no avisa de nuevo", async () => {
    const first = fakeAdmin({ feeStatus: "paid", reservationStatus: "pending_estured_fee", confirmRows: 1 });
    await run(first.admin);
    const second = fakeAdmin({ feeStatus: "paid", reservationStatus: "confirmed", bookingReceiptId: "rc-new", confirmRows: 1 });
    await run(second.admin);
    expect(sideEffects.milestone).toBe(1);
    expect(sideEffects.residenceEvents).toHaveLength(1);
  });

  it("un fee que no está paid no confirma nada (ni lee más ni escribe)", async () => {
    for (const feeStatus of ["pending_manual_payment", "pending_payment_method", "expired", "refunded"]) {
      const { admin, writes } = fakeAdmin({ feeStatus, reservationStatus: "pending_estured_fee", confirmRows: 1 });
      const result = await run(admin);
      expect(result, feeStatus).toMatchObject({ ok: false });
      expect(writes, feeStatus).toHaveLength(0);
    }
    noSideEffects();
  });

  it("reserva ya confirmada: devuelve ok SIN duplicar comprobante, factura, disponibilidad ni avisos (reintento idempotente)", async () => {
    const { admin, writes } = fakeAdmin({ feeStatus: "paid", reservationStatus: "confirmed", bookingReceiptId: "rc-existente", confirmRows: 1 });
    const result = await run(admin);
    expect(result).toMatchObject({ ok: true, reservationId: "r1", receiptId: "rc-existente" });
    expect(writes).toHaveLength(0);
    noSideEffects();
  });

  it("la reserva cambió de estado entre la lectura y el UPDATE (0 filas): no descuenta disponibilidad, no cierra hermanas ni emite comprobante", async () => {
    const { admin, writes } = fakeAdmin({
      feeStatus: "paid",
      reservationStatus: "pending_estured_fee",
      confirmRows: 0,
      siblings: [{ id: "sib1", status: "paused_due_to_other_active_request", room_type_id: "rt2" }],
    });
    const result = await run(admin);
    expect(result).toMatchObject({ ok: false });
    if (!result.ok) expect(result.error).toMatch(/cambió de estado/);
    expect(writes.filter((w) => w.table !== "reservations")).toHaveLength(0);
    noSideEffects();
  });

  it("DR81 F-16: la solicitud pausada se cierra con UPDATE condicional y avisa UNA vez (estudiante y familiar)", async () => {
    const { admin, writes } = fakeAdmin({
      feeStatus: "paid",
      reservationStatus: "pending_estured_fee",
      confirmRows: 1,
      siblings: [{ id: "sib1", status: "paused_due_to_other_active_request", room_type_id: "rt2" }],
    });
    await run(admin);
    const closing = writes.find((w) => w.table === "application_requests" && w.patch.status === "closed_due_to_other_confirmed_reservation");
    expect(closing!.filters).toEqual(expect.arrayContaining([["eq", ["id", "sib1"]], ["eq", ["status", "paused_due_to_other_active_request"]]]));
    expect(sideEffects.lifecycle).toEqual(["closed_other_confirmed:sib1"]);
    expect(sideEffects.promote).toBe(1);
  });

  it("DR81 F-16: si otra llamada ya cerró la solicitud pausada (0 filas), no repite evento, cola ni aviso", async () => {
    const { admin, writes } = fakeAdmin({
      feeStatus: "paid",
      reservationStatus: "pending_estured_fee",
      confirmRows: 1,
      siblings: [{ id: "sib1", status: "paused_due_to_other_active_request", room_type_id: "rt2" }],
      siblingClaimRows: 0,
    });
    await run(admin);
    expect(sideEffects.lifecycle).toEqual([]);
    expect(sideEffects.promote).toBe(0);
    expect(writes.filter((w) => w.table === "application_status_events" && w.patch.to_status === "closed_due_to_other_confirmed_reservation")).toHaveLength(0);
  });

  it("una reserva en otro estado (cancelada, vencida) no se confirma", async () => {
    for (const reservationStatus of ["cancelled", "expired", "pending_residence_payment"]) {
      const { admin, writes } = fakeAdmin({ feeStatus: "paid", reservationStatus, confirmRows: 1 });
      expect(await run(admin), reservationStatus).toMatchObject({ ok: false });
      expect(writes, reservationStatus).toHaveLength(0);
    }
  });

  it("sin el pago a la residencia confirmado no confirma", async () => {
    const { admin, writes } = fakeAdmin({ feeStatus: "paid", reservationStatus: "pending_estured_fee", residencePaymentStatus: "pending", confirmRows: 1 });
    expect(await run(admin)).toMatchObject({ ok: false });
    expect(writes).toHaveLength(0);
  });
});
