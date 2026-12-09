import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

vi.mock("server-only", () => ({}));

import { createPendingRenewalResidencePayment } from "@/lib/renewals/createPendingRenewalResidencePayment";
import { createInMemorySupabase, type Row } from "@/lib/testing/inMemorySupabase";

/** DR93 (d): al aceptar la renovación se congela el MISMO medio de la reserva inicial, si sigue aceptado y con datos aprobados. */
const params = { renewalOfferId: "o1", residenceId: "res-1", studentProfileId: "sp-1", reservationId: "rsv-1" };

function world(opts: { chosen?: string | null; accepted?: string[]; details?: string | null; modes?: string[] } = {}): Record<string, Row[]> {
  return {
    reservations: [{ id: "rsv-1", application_request_id: "app-1" }],
    external_residence_payments: [
      { id: "p-initial", application_request_id: "app-1", renewal_offer_id: null, status: "reported_received_by_residence", chosen_method: opts.chosen === undefined ? "mercadopago" : opts.chosen },
    ],
    residences: [
      {
        id: "res-1",
        reservation_payment_modes: opts.modes ?? ["enabled_methods"],
        accepted_payment_methods: opts.accepted ?? ["mercadopago", "transfer_ars"],
      },
    ],
    residence_collection_accounts: [
      { residence_id: "res-1", method_key: "mercadopago", method_label: null, details: opts.details === undefined ? "Alias: residencia.mp" : opts.details },
    ],
  };
}

const renewalRow = (tables: Record<string, Row[]>) => tables.external_residence_payments.find((p) => p.renewal_offer_id === "o1");

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createPendingRenewalResidencePayment", () => {
  it("congela el medio de la reserva inicial con sus datos aprobados de hoy", async () => {
    const { client, tables } = createInMemorySupabase(world());
    await createPendingRenewalResidencePayment(client as unknown as SupabaseClient, params);
    const row = renewalRow(tables)!;
    expect(row).toMatchObject({ status: "pending", reservation_id: "rsv-1", chosen_method: "mercadopago" });
    expect(String(row.instructions_snapshot)).toContain("Alias: residencia.mp");
  });

  it("reserva coordinada por contacto directo (sin medio): la fila nace sin medio", async () => {
    const { client, tables } = createInMemorySupabase(world({ chosen: null }));
    await createPendingRenewalResidencePayment(client as unknown as SupabaseClient, params);
    const row = renewalRow(tables)!;
    expect(row.status).toBe("pending");
    expect(row.chosen_method ?? null).toBeNull();
    expect(row.instructions_snapshot ?? null).toBeNull();
  });

  it("el medio ya no se acepta o no tiene datos aprobados: no se congela nada", async () => {
    for (const opts of [{ accepted: ["transfer_ars"] }, { details: null }, { modes: ["whatsapp_direct"] }]) {
      const { client, tables } = createInMemorySupabase(world(opts));
      await createPendingRenewalResidencePayment(client as unknown as SupabaseClient, params);
      const row = renewalRow(tables)!;
      expect(row.chosen_method ?? null, JSON.stringify(opts)).toBeNull();
      expect(row.instructions_snapshot ?? null, JSON.stringify(opts)).toBeNull();
    }
  });

  it("sin la migración 0102 la fila igual se crea, como antes", async () => {
    const { client, tables } = createInMemorySupabase(world(), {
      missingColumns: { external_residence_payments: ["chosen_method", "instructions_snapshot"] },
    });
    await createPendingRenewalResidencePayment(client as unknown as SupabaseClient, params);
    expect(renewalRow(tables)).toMatchObject({ status: "pending" });
  });
});
