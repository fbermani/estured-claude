import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { deleteResidenceCascade } from "@/lib/testing/deleteResidenceCascade";
import { createTestStudent, deleteTestStudent, type TestStudent } from "@/lib/testing/testStudent";
import { promoteNextQueuedApplication } from "@/lib/applications/roomTypeQueue";
import { reopenApplication } from "@/lib/applications/reopenApplication";
import { expireApplicationRequests } from "@/lib/jobs/expireApplicationRequests";

/**
 * DR81 (c), BUG-1: una solicitud promovida desde la cola o reabierta por el admin con `expires_at` ya vencido NO puede vencer en la
 * corrida siguiente del job como «la residencia no respondió»: los dos caminos renuevan el plazo a ahora + 48 h (mismo criterio que
 * `reactivatePausedApplications`). Integración contra `estured-dev`; inserta filas directo para controlar `expires_at`.
 */
const hasCreds = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const HOUR_MS = 3_600_000;

describe.skipIf(!hasCreds)("BUG-1: la promoción y la reapertura renuevan el plazo de 48 h (integración)", () => {
  let admin: SupabaseClient;
  let residenceId: string;
  let roomTypeId: string;
  let ownerId: string;
  let adminActorId: string;
  let studentA: TestStudent;
  let studentB: TestStudent;

  async function insertApplication(student: TestStudent, status: string, expiresAt: string): Promise<string> {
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
    const { data: application, error } = await admin
      .from("application_requests")
      .insert({
        student_profile_id: student.profileId,
        initiated_by: "student",
        contact_target: "student",
        residence_id: residenceId,
        room_type_id: roomTypeId,
        status,
        expires_at: expiresAt,
        desired_start_date: "2026-08-15",
        initial_duration_months: 6,
        academic_objective: "Objetivo académico de prueba (test de integración).",
        snapshot_original_id: snapshot!.id,
        created_by_user_id: student.userId,
      })
      .select("id")
      .single();
    if (error || !application) throw new Error(`fixture solicitud: ${error?.message}`);
    await admin.from("application_snapshots").update({ application_request_id: application.id }).eq("id", snapshot!.id);
    return application.id as string;
  }

  beforeAll(async () => {
    admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const { data: owner } = await admin.from("users").select("id").eq("email", "owner.residencia.norte@example.com").single();
    ownerId = owner!.id;
    const { data: adminUser } = await admin.from("users").select("id").eq("email", "admin.operaciones@estured.test").single();
    adminActorId = adminUser!.id;
    studentA = await createTestStudent(admin, "bug1a");
    studentB = await createTestStudent(admin, "bug1b");

    const { data: residence } = await admin
      .from("residences")
      .insert({
        name: "Residencia Test Integración (DR81 — BUG-1 plazo)",
        slug: `residencia-test-bug1-${Date.now()}`,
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
      .insert({ residence_id: residenceId, name: "Individual", monthly_price_usd: 300, monthly_price_ars: 456000, is_active: true })
      .select("id")
      .single();
    roomTypeId = roomType!.id;
  });

  afterAll(async () => {
    if (!admin || !residenceId) return;
    for (const student of [studentA, studentB]) {
      if (student) await admin.from("notifications").delete().eq("user_id", student.userId);
    }
    await admin.from("application_snapshots").delete().eq("room_type_id", roomTypeId);
    await admin.from("application_requests").delete().eq("residence_id", residenceId);
    await deleteResidenceCascade(admin, residenceId);
    await deleteTestStudent(admin, studentA);
    await deleteTestStudent(admin, studentB);
  });

  it("una solicitud promovida desde la cola con el plazo vencido no vence en la corrida siguiente", async () => {
    const past = new Date(Date.now() - 72 * HOUR_MS).toISOString();
    const future = new Date(Date.now() + 40 * HOUR_MS).toISOString();
    // 3 visibles (tope) + 1 en cola con el plazo del día de envío ya vencido.
    const toReject = await insertApplication(studentA, "submitted", future);
    await insertApplication(studentA, "under_review", future);
    await insertApplication(studentB, "under_review", future);
    const queuedId = await insertApplication(studentB, "queued_for_place", past);

    // Se libera un cupo visible y se promueve la de la cola.
    await admin.from("application_requests").update({ status: "rejected" }).eq("id", toReject);
    await promoteNextQueuedApplication(admin, roomTypeId);
    const { data: promoted } = await admin.from("application_requests").select("status").eq("id", queuedId).single();
    expect(promoted?.status).toBe("submitted");

    await expireApplicationRequests(admin);
    const { data: after } = await admin.from("application_requests").select("status, expires_at").eq("id", queuedId).single();
    expect(after?.status).toBe("submitted");
    expect(new Date(after!.expires_at as string).getTime()).toBeGreaterThan(Date.now() + 47 * HOUR_MS);
  });

  it("una solicitud reabierta por el admin con el plazo vencido no vence en la corrida siguiente", async () => {
    // El estudiante B quedó con 2 activas del test anterior: se cierran para poder reabrir.
    await admin.from("application_requests").update({ status: "rejected" }).eq("residence_id", residenceId).neq("status", "rejected");
    const past = new Date(Date.now() - 72 * HOUR_MS).toISOString();
    const id = await insertApplication(studentA, "expired_no_residence_response", past);

    const result = await reopenApplication(admin, { applicationId: id, actorUserId: adminActorId, actorRole: "admin", reason: "Motivo de prueba de reapertura." });
    expect(result.status).toBe("ok");
    const { data: reopened } = await admin.from("application_requests").select("status").eq("id", id).single();
    expect(reopened?.status).toBe("submitted");

    await expireApplicationRequests(admin);
    const { data: after } = await admin.from("application_requests").select("status, expires_at").eq("id", id).single();
    expect(after?.status).toBe("submitted");
    expect(new Date(after!.expires_at as string).getTime()).toBeGreaterThan(Date.now() + 47 * HOUR_MS);
  });
});
