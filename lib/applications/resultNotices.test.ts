import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { deleteResidenceCascade } from "@/lib/testing/deleteResidenceCascade";
import { createTestStudent, deleteTestStudent, type TestStudent } from "@/lib/testing/testStudent";
import { expireNegotiationProposals } from "@/lib/jobs/expireNegotiationProposals";
import { remindOfferExpiring } from "@/lib/jobs/remindOfferExpiring";
import { remindResponseExpiring } from "@/lib/jobs/remindResponseExpiring";
import { notifyApplicationLifecycle } from "@/lib/applications/lifecycleNotices";

/**
 * DR81 Ola 3: S7 (plazo de respuesta por vencer, residencia), S11 (rechazada), S17 (ajuste por vencer) y S18 (ajuste vencido) avisan una
 * sola vez, aunque el job o la llamada se repitan. Integración contra `estured-dev` (requiere la migración 0115 para S7 y S17).
 */
const hasCreds = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
const HOUR_MS = 3_600_000;

describe.skipIf(!hasCreds)("avisos de resultados sin destinatario (integración)", () => {
  let admin: SupabaseClient;
  let residenceId: string;
  let roomTypeId: string;
  let student: TestStudent;
  let teamUser: TestStudent;
  const applicationIds: string[] = [];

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
    applicationIds.push(application.id as string);
    // Tope de 2 activas por estudiante (0093): las demás de este archivo se cierran antes de crear la siguiente.
    return application.id as string;
  }

  async function freshOfferApplication(expiresAt: Date): Promise<string> {
    await admin.from("application_requests").update({ status: "rejected" }).eq("student_profile_id", student.profileId);
    const id = await insertApplication({ status: "offer_pending_student_acceptance", payment_deadline_at: expiresAt.toISOString(), proposal_count: 1 });
    await admin.from("application_negotiation_proposals").insert({
      application_request_id: id,
      sent_by_user_id: teamUser.userId,
      residence_id: residenceId,
      proposed_monthly_price_usd: 280,
      expires_at: expiresAt.toISOString(),
    });
    return id;
  }

  async function titlesFor(userId: string, applicationId: string): Promise<string[]> {
    const { data } = await admin.from("notifications").select("title").eq("user_id", userId).eq("related_entity_id", applicationId);
    return (data ?? []).map((n) => n.title as string);
  }

  beforeAll(async () => {
    admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } });
    const { data: owner } = await admin.from("users").select("id").eq("email", "owner.residencia.norte@example.com").single();
    student = await createTestStudent(admin, "resultados");
    teamUser = await createTestStudent(admin, "resultados-equipo");
    const { data: residence } = await admin
      .from("residences")
      .insert({
        name: "Residencia Test Integración (DR81 — resultados)",
        slug: `residencia-test-resultados-${Date.now()}`,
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
    await admin.from("residence_users").insert({ residence_id: residenceId, user_id: teamUser.userId, role: "owner", is_active: true });
    const { data: roomType } = await admin
      .from("room_types")
      .insert({ residence_id: residenceId, name: "Individual", monthly_price_usd: 300, monthly_price_ars: 456000, is_active: true })
      .select("id")
      .single();
    roomTypeId = roomType!.id;
  });

  afterAll(async () => {
    if (!admin || !residenceId) return;
    await admin.from("notifications").delete().in("user_id", [student.userId, teamUser.userId]);
    await admin.from("application_negotiation_proposals").delete().in("application_request_id", applicationIds);
    await admin.from("application_snapshots").delete().eq("room_type_id", roomTypeId);
    await admin.from("application_requests").delete().eq("residence_id", residenceId);
    await deleteResidenceCascade(admin, residenceId);
    await deleteTestStudent(admin, student);
    await deleteTestStudent(admin, teamUser);
  });

  it("S18: al vencer la propuesta de ajuste, el estudiante y la residencia reciben un solo aviso aunque el job corra de nuevo", async () => {
    const id = await freshOfferApplication(new Date(Date.now() - HOUR_MS));
    await expireNegotiationProposals(admin);
    await expireNegotiationProposals(admin);
    expect((await titlesFor(student.userId, id)).filter((t) => t.includes("venció"))).toHaveLength(1);
    expect((await titlesFor(teamUser.userId, id)).filter((t) => t.includes("venció"))).toHaveLength(1);
  });

  it("S17: el aviso de 24 h sale una sola vez, no sale si el plazo está lejos ni si ya venció", async () => {
    const id = await freshOfferApplication(new Date(Date.now() + 10 * HOUR_MS));
    expect((await remindOfferExpiring(admin)).notifiedCount).toBeGreaterThanOrEqual(1);
    await remindOfferExpiring(admin);
    expect((await titlesFor(student.userId, id)).filter((t) => t.includes("vence pronto"))).toHaveLength(1);
    expect(await titlesFor(teamUser.userId, id)).toHaveLength(0);

    const far = await freshOfferApplication(new Date(Date.now() + 40 * HOUR_MS));
    await remindOfferExpiring(admin);
    expect(await titlesFor(student.userId, far)).toHaveLength(0);

    const past = await freshOfferApplication(new Date(Date.now() - HOUR_MS));
    await remindOfferExpiring(admin);
    expect(await titlesFor(student.userId, past)).toHaveLength(0);
  });

  it("S7: la residencia recibe el aviso de 24 h una sola vez por plazo y de nuevo si el plazo se renueva", async () => {
    await admin.from("application_requests").update({ status: "rejected" }).eq("student_profile_id", student.profileId);
    const id = await insertApplication({ status: "submitted", expires_at: new Date(Date.now() + 10 * HOUR_MS).toISOString() });
    await remindResponseExpiring(admin);
    await remindResponseExpiring(admin);
    expect((await titlesFor(teamUser.userId, id)).filter((t) => t.includes("vence en 24 horas"))).toHaveLength(1);
    expect(await titlesFor(student.userId, id)).toHaveLength(0);

    // Reactivación o reapertura renuevan el plazo (BUG-1, DR81 (c)): el nuevo plazo vuelve a avisar.
    await admin.from("application_requests").update({ expires_at: new Date(Date.now() + 8 * HOUR_MS).toISOString() }).eq("id", id);
    await remindResponseExpiring(admin);
    expect((await titlesFor(teamUser.userId, id)).filter((t) => t.includes("vence en 24 horas"))).toHaveLength(2);
  });

  it("S7: no avisa si el plazo está lejos ni si la solicitud ya no espera respuesta", async () => {
    await admin.from("application_requests").update({ status: "rejected" }).eq("student_profile_id", student.profileId);
    const far = await insertApplication({ status: "submitted", expires_at: new Date(Date.now() + 40 * HOUR_MS).toISOString() });
    const done = await insertApplication({ status: "contact_established", expires_at: new Date(Date.now() + 10 * HOUR_MS).toISOString() });
    await remindResponseExpiring(admin);
    expect(await titlesFor(teamUser.userId, far)).toHaveLength(0);
    expect(await titlesFor(teamUser.userId, done)).toHaveLength(0);
  });

  it("S11: la solicitud rechazada avisa al estudiante una sola vez por llamada y no avisa a la residencia", async () => {
    const id = await insertApplication({ status: "rejected" });
    await notifyApplicationLifecycle(admin, id, "rejected");
    expect((await titlesFor(student.userId, id)).filter((t) => t.includes("no siguió adelante"))).toHaveLength(1);
    expect(await titlesFor(teamUser.userId, id)).toHaveLength(0);
  });
});
