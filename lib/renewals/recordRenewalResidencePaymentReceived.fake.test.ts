import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const circleCalls: Array<Record<string, unknown>> = [];
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => true) }));
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({ notifyAdminsSafe: vi.fn(async () => undefined) }));
vi.mock("@/lib/residences/access", () => ({ assertResidencePermission: vi.fn(async () => ({ ok: true, actorRole: "residence_admin", permission: "renewals.manage" })) }));
vi.mock("@/lib/notifications/notifyStudentCircle", () => ({
  notifyStudentCircle: vi.fn(async (_a: unknown, p: Record<string, unknown>) => {
    circleCalls.push(p);
  }),
}));

import { recordRenewalResidencePaymentReceived } from "@/lib/renewals/recordRenewalResidencePaymentReceived";

type FakeClient = { from: (t: string) => { update: (p: Record<string, unknown>) => unknown } & Record<string, unknown> } & { __raced?: boolean };
const world = () =>
  createInMemorySupabase({
    renewal_offers: [
      { id: "o1", status: "residence_payment_pending", residence_id: "res-1", student_profile_id: "sp-1", fee_base_usd: 100, fee_base_ars: 100000, estimated_estured_fee_ars: 5000 },
    ],
    student_profiles: [{ id: "sp-1", user_id: "u-student" }],
    external_residence_payments: [{ id: "p1", renewal_offer_id: "o1", status: "pending" }],
    estured_fee_payments: [],
  });

const params = {
  renewalOfferId: "o1",
  actorUserId: "u-res",
  receivedAmountArs: 100000,
  receivedAmountUsd: null,
  paymentMethodLabel: "Transferencia",
  confirmationAccepted: true,
  receiptFile: null,
};

beforeEach(() => {
  circleCalls.length = 0;
});

describe("recordRenewalResidencePaymentReceived: aviso R7", () => {
  it("avisa solo al estudiante (con mail: hay un plazo de 48 h) tras pasar la oferta a «fee pendiente»", async () => {
    const { client, tables } = world();
    const result = await recordRenewalResidencePaymentReceived(client as unknown as SupabaseClient, params);
    expect(result).toEqual({ ok: true, residenceId: "res-1" });
    expect(tables.renewal_offers[0].status).toBe("estured_fee_pending");
    expect(circleCalls).toHaveLength(1);
    expect(circleCalls[0]).toMatchObject({ studentProfileId: "sp-1", family: false, entity: { type: "renewal_offers", id: "o1" }, category: "payments_fee" });
    expect(circleCalls[0].mail).toBeTruthy();
    const body = (circleCalls[0].copy as (a: string, n: string) => { body: string })("self", "x").body;
    expect(body).toMatch(/48 horas/);
    expect(body).not.toMatch(/\$|USD|ARS/);
  });

  it("si otra llamada ya movió la oferta (UPDATE condicional sin filas) no avisa ni deja un fee huérfano", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { client, tables } = world();
    const original = (client as unknown as FakeClient).from.bind(client);
    (client as unknown as FakeClient).from = (t: string) => {
      const b = original(t);
      if (t === "renewal_offers") {
        const u = b.update.bind(b);
        b.update = (patch: Record<string, unknown>) => {
          tables.renewal_offers[0].status = "estured_fee_pending";
          return u(patch);
        };
      }
      return b;
    };
    const result = await recordRenewalResidencePaymentReceived(client as unknown as SupabaseClient, params);
    expect(result).toMatchObject({ ok: false });
    expect(circleCalls).toHaveLength(0);
    expect(tables.estured_fee_payments).toHaveLength(0);
  });
});

describe("recordRenewalResidencePaymentReceived: falla el update del pago tras reclamar la oferta", () => {
  it("revierte la oferta, borra el fee y el recibo, devuelve error y el reintento funciona", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { client, tables } = createInMemorySupabase(
      {
        renewal_offers: [
          { id: "o1", status: "residence_payment_pending", residence_id: "res-1", student_profile_id: "sp-1", estured_fee_payment_id: null, external_residence_payment_id: "p1" },
        ],
        student_profiles: [{ id: "sp-1", user_id: "u-student" }],
        external_residence_payments: [{ id: "p1", renewal_offer_id: "o1", status: "pending" }],
        estured_fee_payments: [],
        files: [],
      },
      { failUpdate: { external_residence_payments: { code: "XX000", message: "boom" } } },
    );
    const upload = vi.fn(async () => ({ error: null }));
    const remove = vi.fn(async () => ({ error: null }));
    (client as unknown as { storage: unknown }).storage = { from: () => ({ upload, remove }) };
    const receiptFile = new File(["%PDF-1.4 demo"], "recibo.pdf", { type: "application/pdf" });

    const result = await recordRenewalResidencePaymentReceived(client, { ...params, receiptFile });

    expect(result).toEqual({ ok: false, error: "No pudimos procesar la confirmación. Intentá de nuevo." });
    expect(tables.renewal_offers[0]).toMatchObject({ status: "residence_payment_pending", estured_fee_payment_id: null, external_residence_payment_id: "p1" });
    expect(tables.estured_fee_payments).toHaveLength(0);
    expect(tables.files).toHaveLength(0);
    expect(remove).toHaveBeenCalledTimes(1);
    expect(circleCalls).toHaveLength(0);

    expect(await recordRenewalResidencePaymentReceived(client, { ...params, receiptFile })).toMatchObject({ ok: true });
  });
});
