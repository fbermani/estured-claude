import { afterAll, describe, expect, it } from "vitest";
import { createClient } from "@supabase/supabase-js";
import { computeQualitySignals } from "@/lib/residences/qualitySignals";

/** Integración acotada contra estured-dev: la tabla de marcas de la 0117 existe, está cerrada a anon y las señales se leen sin error. */
const hasCreds = Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

describe.skipIf(!hasCreds)("señales de calidad y marcas de alerta (integración, 0117)", () => {
  const admin = hasCreds
    ? createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, { auth: { persistSession: false } })
    : null!;
  let residenceId: string | null = null;

  afterAll(async () => {
    if (residenceId) await admin.from("residence_quality_alert_marks").delete().eq("residence_id", residenceId);
  });

  it("computeQualitySignals lee la base real sin lanzar", async () => {
    const res = await computeQualitySignals(admin);
    for (const s of res.values()) expect(s.cases).toBeLessThanOrEqual(s.contacts);
  });

  it("la marca es única por residencia y anon no la lee", async () => {
    const { data: r } = await admin.from("residences").select("id").limit(1).single();
    residenceId = r!.id as string;
    await admin.from("residence_quality_alert_marks").delete().eq("residence_id", residenceId);
    expect((await admin.from("residence_quality_alert_marks").insert({ residence_id: residenceId })).error).toBeNull();
    expect((await admin.from("residence_quality_alert_marks").insert({ residence_id: residenceId })).error?.code).toBe("23505");
    const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, { auth: { persistSession: false } });
    const { data, error } = await anon.from("residence_quality_alert_marks").select("residence_id");
    expect(error !== null || (data ?? []).length === 0).toBe(true);
  });
});
