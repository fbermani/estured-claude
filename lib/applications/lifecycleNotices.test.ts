import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { deleteResidenceCascade } from "@/lib/testing/deleteResidenceCascade";
import { createTestStudent, deleteTestStudent, type TestStudent } from "@/lib/testing/testStudent";
import { expireApplicationRequests } from "@/lib/jobs/expireApplicationRequests";
import { pauseOtherApplications } from "@/lib/applications/pauseOtherApplications";
import { remindContactExpiring } from "@/lib/jobs/remindContactExpiring";

/**
 * DR81 (e), (f), (g): S12 (vence sin respuesta) y S13 (contacto por vencer) avisan al estudiante una sola vez, aunque el job corra de nuevo.
 * Integración contra `estured-dev` (requiere la migración 0114 para S13).
 */
const hasCreds = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const HOUR_MS = 3_600_000;

describe.skipIf(!hasCreds)("avisos del ciclo de la solicitud (integración)", () => {
  let admin: SupabaseClient;
  let residenceId: string;
  let roomTypeId: string;
  let student: TestStudent;

  async function insertApplication(fields: Record<string, unknown>): Promise<string> {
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
        desired_start_date: "2026-08-15",
        initial_duration_months: 6,
        academic_objective: "Objetivo académico de prueba (test de integración).",
        snapshot_original_id: snapshot!.id,
        created_by_user_id: student.userId,
        ...fields,
      })
      .select("id")
      .single();
    if (error || !application) throw new Error(`fixture solicitud: ${error?.message}`);
    await admin.from("application_snapshots").update({ application_request_id: application.id }).eq("id", snapshot!.id);
    return application.id as string;
  }

  async function notificationTitles(applicationId: string): Promise<string[]> {
    const { data } = await admin.from("notifications").select("title").eq("user_id", student.userId).eq("related_entity_id", applicationId);
    return (data ?? []).map((n) => n.title as string);
  }

  beforeAll(async () => {
    admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const { data: owner } = await admin.from("users").select("id").eq("email", "owner.residencia.norte@example.com").single();
    student = await createTestStudent(admin, "lifecycle");
    const { data: residence } = await admin
      .from("residences")
      .insert({
        name: "Residencia Test Integración (DR81 — avisos del ciclo)",
        slug: `residencia-test-lifecycle-${Date.now()}`,
        property_type: "residencia_estudiantil",
        status: "verified_active",
        operating_mode: "verified_profile",
        public_area: "Palermo",
        total_capacity: 5,
        created_by: owner!.id,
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
    await admin.from("notifications").delete().eq("user_id", student.userId);
    await admin.from("application_snapshots").delete().eq("room_type_id", roomTypeId);
    await admin.from("application_requests").delete().eq("residence_id", residenceId);
    await deleteResidenceCascade(admin, residenceId);
    await deleteTestStudent(admin, student);
  });

  it("S12: al vencer sin respuesta el estudiante recibe un solo aviso, aunque el job corra de nuevo", async () => {
    const id = await insertApplication({ status: "submitted", expires_at: new Date(Date.now() - HOUR_MS).toISOString() });
    await expireApplicationRequests(admin);
    await expireApplicationRequests(admin);
    const titles = (await notificationTitles(id)).filter((t) => t.includes("se cerró por plazo"));
    expect(titles).toHaveLength(1);
  });

  it("S13: el aviso de 24 h sale una sola vez por plazo y vuelve a salir si el plazo cambia", async () => {
    const deadline = new Date(Date.now() + 12 * HOUR_MS).toISOString();
    const id = await insertApplication({ status: "contact_established", contact_established_at: new Date(Date.now() - 36 * HOUR_MS).toISOString(), payment_deadline_at: deadline });
    await remindContactExpiring(admin);
    await remindContactExpiring(admin);
    expect((await notificationTitles(id)).filter((t) => t.includes("vence pronto"))).toHaveLength(1);

    await admin.from("application_requests").update({ payment_deadline_at: new Date(Date.now() + 10 * HOUR_MS).toISOString() }).eq("id", id);
    await remindContactExpiring(admin);
    expect((await notificationTitles(id)).filter((t) => t.includes("vence pronto"))).toHaveLength(2);
  });

  it("S13: no avisa si el plazo todavía está lejos", async () => {
    const id = await insertApplication({ status: "contact_established", contact_established_at: new Date().toISOString(), payment_deadline_at: new Date(Date.now() + 40 * HOUR_MS).toISOString() });
    await remindContactExpiring(admin);
    expect(await notificationTitles(id)).toHaveLength(0);
  });

  it("S9: dos pausas simultáneas avisan una sola vez", async () => {
    // Tope de 2 activas por estudiante (0093): se cierran las de los tests anteriores.
    await admin.from("application_requests").update({ status: "rejected" }).eq("student_profile_id", student.profileId);
    const other = await insertApplication({ status: "submitted" });
    const winnerId = await insertApplication({ status: "contact_established", contact_established_at: new Date().toISOString(), payment_deadline_at: new Date(Date.now() + 40 * HOUR_MS).toISOString() });
    await Promise.all([pauseOtherApplications(admin, student.profileId, winnerId), pauseOtherApplications(admin, student.profileId, winnerId)]);
    expect((await notificationTitles(other)).filter((t) => t.includes("quedó en pausa"))).toHaveLength(1);
    const { data: events } = await admin.from("application_status_events").select("id").eq("application_request_id", other).eq("to_status", "paused_due_to_other_active_request");
    expect(events).toHaveLength(1);
  });
});
