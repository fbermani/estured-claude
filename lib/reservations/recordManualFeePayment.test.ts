import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { deleteResidenceCascade } from "@/lib/testing/deleteResidenceCascade";
import { recordManualFeePayment } from "@/lib/reservations/recordManualFeePayment";
import { quickApproveFees } from "@/lib/payments/quickApproveFees";
import { loadFeeQueue } from "@/lib/payments/loadFeeQueue";

/**
 * Extraída del server action `markFeePaidManually` (Ciclo 19, GAPS.md —
 * gap de arquitectura detectado en el Ciclo 14: el server action original
 * dependía de `getSessionUser()`/`next/headers`, ahora la lógica de
 * negocio recibe todo por parámetro y es testeable sola).
 */
describe("recordManualFeePayment — validación server-side", () => {
  // Estas dos ramas devuelven antes de tocar `admin` — no requieren Supabase real.
  const dummyAdmin = {} as SupabaseClient;

  const base = {
    feePaymentId: "00000000-0000-0000-0000-000000000000",
    reason: "Motivo válido de prueba.",
    paymentCurrency: "ARS",
    receivedAmount: "140500",
    providerReference: null,
    intent: "confirm",
    confirmWithoutReceipt: false,
    verified: true,
    acceptAmountDifference: false,
    seenReceiptFileId: null,
    actorUserId: "00000000-0000-0000-0000-000000000000",
    actorRole: "admin" as const,
  };

  it("rechaza un motivo de menos de 5 caracteres sin tocar la DB", async () => {
    const result = await recordManualFeePayment(dummyAdmin, { ...base, reason: "abc" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/motivo/i);
  });

  it("rechaza una moneda inválida sin tocar la DB", async () => {
    const result = await recordManualFeePayment(dummyAdmin, { ...base, paymentCurrency: "EUR" });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/moneda/i);
  });

  it("rechaza sin monto recibido o sin 'Verifiqué el pago' sin tocar la DB (DR8)", async () => {
    const noAmount = await recordManualFeePayment(dummyAdmin, { ...base, receivedAmount: "" });
    expect(noAmount.ok).toBe(false);
    if (!noAmount.ok) expect(noAmount.error).toMatch(/monto/i);
    const notVerified = await recordManualFeePayment(dummyAdmin, { ...base, verified: false });
    expect(notVerified.ok).toBe(false);
    if (!notVerified.ok) expect(notVerified.error).toMatch(/verificaste/i);
  });
});

const hasCreds = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);

describe.skipIf(!hasCreds)("recordManualFeePayment (integración)", () => {
  let admin: SupabaseClient;
  let residenceId: string;
  let roomTypeId: string;
  let ownerId: string;
  let studentUserId: string;
  let studentProfileId: string;
  let mainAppId: string;
  let snapshotId: string;
  let residencePaymentId: string;
  let reservationId: string;
  let feePaymentId: string;

  beforeAll(async () => {
    admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      auth: { persistSession: false },
    });

    const { data: owner } = await admin
      .from("users")
      .select("id")
      .eq("email", "owner.residencia.norte@example.com")
      .single();
    ownerId = owner!.id;

    const { data: studentUser } = await admin
      .from("users")
      .select("id")
      .eq("email", "lucia.fernandez@example.com")
      .single();
    studentUserId = studentUser!.id;

    const { data: studentProfile } = await admin
      .from("student_profiles")
      .select("id")
      .eq("user_id", studentUserId)
      .single();
    studentProfileId = studentProfile!.id;

    const { data: residence } = await admin
      .from("residences")
      .insert({
        name: "Residencia Test Integración (Ciclo 19 — fee manual)",
        slug: `residencia-test-fee-manual-${Date.now()}`,
        property_type: "residencia_estudiantil",
        status: "verified_active",
        operating_mode: "verified_profile",
        public_area: "Palermo",
        total_capacity: 5,
        created_by: ownerId,
      })
      .select("id")
      .single();
    residenceId = residence!.id;

    const { data: roomType } = await admin
      .from("room_types")
      .insert({
        residence_id: residenceId,
        name: "Individual",
        monthly_price_usd: 300,
        monthly_price_ars: 456000,
      })
      .select("id")
      .single();
    roomTypeId = roomType!.id;

    const { data: snapshot } = await admin
      .from("application_snapshots")
      .insert({
        snapshot_type: "original",
        residence_id: residenceId,
        room_type_id: roomTypeId,
        monthly_price_usd: 300,
        monthly_price_ars: 456000,
        exchange_rate_ars_per_usd: 1520,
        exchange_rate_source: "test",
        exchange_rate_date: new Date().toISOString().slice(0, 10),
        initial_duration_months: 6,
        adjustment_policy: "quarterly",
        deposit_excluded_from_fee: true,
      })
      .select("id")
      .single();
    snapshotId = snapshot!.id;

    const { data: mainApp } = await admin
      .from("application_requests")
      .insert({
        student_profile_id: studentProfileId,
        initiated_by: "student",
        contact_target: "student",
        residence_id: residenceId,
        room_type_id: roomTypeId,
        status: "converted_to_reservation",
        desired_start_date: "2026-08-15",
        initial_duration_months: 6,
        academic_objective: "Objetivo académico de prueba (test de integración).",
        snapshot_original_id: snapshotId,
        created_by_user_id: studentUserId,
      })
      .select("id")
      .single();
    mainAppId = mainApp!.id;
    await admin.from("application_snapshots").update({ application_request_id: mainAppId }).eq("id", snapshotId);

    const { data: residencePayment } = await admin
      .from("external_residence_payments")
      .insert({
        application_request_id: mainAppId,
        residence_id: residenceId,
        student_profile_id: studentProfileId,
        status: "reported_received_by_residence",
        reported_received_by_user_id: ownerId,
        reported_received_at: new Date().toISOString(),
      })
      .select("id")
      .single();
    residencePaymentId = residencePayment!.id;

    const { data: reservation } = await admin
      .from("reservations")
      .insert({
        application_request_id: mainAppId,
        student_profile_id: studentProfileId,
        residence_id: residenceId,
        room_type_id: roomTypeId,
        status: "pending_estured_fee",
        start_date: "2026-08-15",
        initial_duration_months: 6,
        academic_objective: "Objetivo académico de prueba (test de integración).",
        snapshot_id: snapshotId,
        external_residence_payment_id: residencePaymentId,
      })
      .select("id")
      .single();
    reservationId = reservation!.id;
    await admin
      .from("external_residence_payments")
      .update({ reservation_id: reservationId })
      .eq("id", residencePaymentId);

    const { data: feePayment } = await admin
      .from("estured_fee_payments")
      .insert({
        reservation_id: reservationId,
        payer_user_id: studentUserId,
        beneficiary_student_profile_id: studentProfileId,
        status: "pending_payment_method",
        fee_base_usd: 1900,
        fee_base_ars: 2812000,
        fee_amount_ars: 140500,
        expires_at: new Date(Date.now() + 48 * 3_600_000).toISOString(),
      })
      .select("id")
      .single();
    feePaymentId = feePayment!.id;
    await admin.from("reservations").update({ estured_fee_payment_id: feePaymentId }).eq("id", reservationId);
  });

  afterAll(async () => {
    if (!admin || !residenceId) return;
    await admin
      .from("reservations")
      .update({ estured_fee_payment_id: null, booking_receipt_id: null })
      .eq("id", reservationId);
    await admin.from("booking_receipts").delete().eq("reservation_id", reservationId);
    await admin.from("estured_fee_payments").delete().eq("id", feePaymentId);
    await admin.from("external_residence_payments").update({ reservation_id: null }).eq("id", residencePaymentId);
    await admin.from("reservations").delete().eq("id", reservationId);
    await admin.from("external_residence_payments").delete().eq("id", residencePaymentId);
    await admin.from("application_requests").delete().eq("id", mainAppId);
    await deleteResidenceCascade(admin, residenceId);
  });

  const validParams = () => ({
    feePaymentId,
    reason: "Soporte confirmó el movimiento en el banco.",
    paymentCurrency: "ARS",
    receivedAmount: "140500",
    providerReference: null as string | null,
    // El fixture no tiene comprobante cargado: se usa el override explícito de DR8 (no depende de la migración 0050).
    intent: "confirm_without_receipt",
    confirmWithoutReceipt: true,
    verified: true,
    acceptAmountDifference: false,
    seenReceiptFileId: null,
    actorUserId: ownerId,
    actorRole: "admin" as const,
  });

  it("rechaza un pago que ya no está pendiente de validación", async () => {
    // El fixture arranca en `pending_payment_method` — todavía no se llamó
    // a la función real, así que forzamos el estado inválido a mano.
    await admin.from("estured_fee_payments").update({ status: "paid" }).eq("id", feePaymentId);

    const result = await recordManualFeePayment(admin, validParams());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/pendiente de validación/i);

    await admin.from("estured_fee_payments").update({ status: "pending_payment_method" }).eq("id", feePaymentId);
  });

  it("sin comprobante y sin override no se marca pagado (DR8)", async () => {
    const result = await recordManualFeePayment(admin, { ...validParams(), intent: "confirm", confirmWithoutReceipt: false });
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/comprobante/i);
    const { data: feePayment } = await admin.from("estured_fee_payments").select("status").eq("id", feePaymentId).single();
    expect(feePayment!.status).toBe("pending_payment_method");
  });

  it("un fee con el plazo vencido no se marca pagado (DR8)", async () => {
    const original = new Date(Date.now() + 48 * 3_600_000).toISOString();
    await admin
      .from("estured_fee_payments")
      .update({ expires_at: new Date(Date.now() - 3_600_000).toISOString() })
      .eq("id", feePaymentId);

    const result = await recordManualFeePayment(admin, validParams());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/plazo/i);

    await admin.from("estured_fee_payments").update({ expires_at: original }).eq("id", feePaymentId);
  });

  it("DR91: un fee informado aparece en la cola y se aprueba en un paso por el monto exacto", async () => {
    const { data: file, error: fileError } = await admin
      .from("files")
      .insert({ owner_user_id: studentUserId, related_entity_type: "estured_fee_payments", related_entity_id: feePaymentId, bucket: "payment-proofs", storage_path: `test/dr91-${Date.now()}.pdf`, filename: "dr91.pdf", mime_type: "application/pdf", size_bytes: 10, visibility: "context_shared", document_type: "other", status: "uploaded", uploaded_by_user_id: studentUserId })
      .select("id")
      .single();
    expect(fileError).toBeNull();
    await admin
      .from("estured_fee_payments")
      .update({ status: "pending_manual_payment", manual_payment_file_id: file!.id, student_reported_paid_at: new Date().toISOString() })
      .eq("id", feePaymentId);
    try {
      const queue = await loadFeeQueue(admin);
      expect(queue.failed).toBe(false);
      expect(queue.rows.find((r) => r.id === feePaymentId)).toMatchObject({ approvable: true, amount: 140500, currency: "ARS" });

      const [result] = await quickApproveFees(admin, { items: [{ feePaymentId, receiptFileId: file!.id }], actorUserId: ownerId, actorRole: "admin" });
      expect(result).toEqual({ feePaymentId, ok: true });
      const { data: reservation } = await admin.from("reservations").select("status").eq("id", reservationId).single();
      expect(reservation!.status).toBe("confirmed");
    } finally {
      // Se deja el fixture como estaba para los tests siguientes.
      await admin.from("reservations").update({ status: "pending_estured_fee", booking_receipt_id: null, confirmed_at: null }).eq("id", reservationId);
      await admin.from("booking_receipts").delete().eq("reservation_id", reservationId);
      await admin
        .from("estured_fee_payments")
        .update({ status: "pending_payment_method", manual_payment_file_id: null, student_reported_paid_at: null, paid_at: null })
        .eq("id", feePaymentId);
      await admin.from("files").delete().eq("id", file!.id);
    }
  });

  it("marca el pago como pagado y confirma la reserva (override sin comprobante)", async () => {
    const result = await recordManualFeePayment(admin, {
      ...validParams(),
      reason: "Confirmado sin comprobante: soporte vio la transferencia en el banco.",
      providerReference: "TRANSF-TEST-123",
    });
    expect(result.ok).toBe(true);

    const { data: feePayment } = await admin
      .from("estured_fee_payments")
      .select("status, payment_provider, payment_currency, provider_payment_id, paid_at")
      .eq("id", feePaymentId)
      .single();
    expect(feePayment!.status).toBe("paid");
    expect(feePayment!.payment_provider).toBe("manual");
    expect(feePayment!.provider_payment_id).toBe("TRANSF-TEST-123");
    expect(feePayment!.paid_at).not.toBeNull();

    // Columnas de la migración 0050: solo se verifican si ya está aplicada en esta base (el código degrada sin ellas).
    const extra = await admin
      .from("estured_fee_payments")
      .select("received_amount, confirmed_without_receipt, validated_by_user_id")
      .eq("id", feePaymentId)
      .single();
    if (!extra.error) {
      expect(Number(extra.data!.received_amount)).toBe(140500);
      expect(extra.data!.confirmed_without_receipt).toBe(true);
      expect(extra.data!.validated_by_user_id).toBe(ownerId);
    }

    const { data: reservation } = await admin
      .from("reservations")
      .select("status, booking_receipt_id")
      .eq("id", reservationId)
      .single();
    expect(reservation!.status).toBe("confirmed");
    expect(reservation!.booking_receipt_id).not.toBeNull();
  });

  it("una segunda confirmación del mismo pago no hace nada (DR8)", async () => {
    const result = await recordManualFeePayment(admin, validParams());
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toMatch(/pendiente de validación/i);
  });
});
