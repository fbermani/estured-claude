/**
 * Seed ADITIVO de las señales de calidad (DR80 (i), DR81 (m)) en estured-dev. Datos FICTICIOS sobre residencias `-demo`.
 *   - Residencia Palermo Soho: 5 contactos, 3 casos (60 %): «Para revisar». Suma uno fuera de la ventana (no cuenta).
 *   - Residencia Recoleta Plaza: 8 contactos, 2 casos (25 %): sin alerta.
 *   - Casa Almagro: 2 solicitudes sin respuesta y ningún contacto (a la vista, sin alerta).
 * Usa un estudiante ficticio propio (no toca a los demo existentes). UUIDs fijos: idempotente y borrable.
 * Requiere antes seed-demo-search-residences.mjs. No envía avisos.
 *
 * Uso:   node --env-file=.env.local scripts/seed-demo-quality-signals.mjs
 * Borrar: node --env-file=.env.local scripts/seed-demo-quality-signals.mjs --clean
 */
import "./_assert-dev-project.mjs";
import { randomUUID } from "node:crypto";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan env vars. Correr con --env-file=.env.local");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const must = (r, ctx) => {
  if (r.error) throw new Error(`${ctx}: ${r.error.message}`);
  return r.data;
};

const EMAIL = "senales.calidad@estured.test";
const SLUGS = ["residencia-palermo-soho-demo", "residencia-recoleta-plaza-demo", "casa-almagro-estudiantes-demo"];
// p=sin pago, f=fee vencido, r=revocación, ok=contacto sin señal, old=fuera de los 90 días, nr=sin respuesta
const PLAN = {
  "residencia-palermo-soho-demo": ["p", "f", "r", "ok", "ok", "old"],
  "residencia-recoleta-plaza-demo": ["p", "f", "ok", "ok", "ok", "ok", "ok", "ok"],
  // Va al final: los UUID salen del orden.
  "casa-almagro-estudiantes-demo": ["nr", "nr"],
};
const TOTAL = Object.values(PLAN).flat().length;
// Prefijo propio: snapshot (a), solicitud (b), pago a la residencia (c), reserva (d), fee (e).
const uid = (kind, n) => `de008100-0000-4000-8000-${kind}${String(n).padStart(11, "0")}`;
const ids = (kind) => Array.from({ length: TOTAL }, (_, i) => uid(kind, i + 1));
const daysAgo = (d) => new Date(Date.now() - d * 86_400_000).toISOString();

const findUser = async () => must(await admin.from("users").select("id").eq("email", EMAIL).maybeSingle(), "usuario")?.id;

if (process.argv.includes("--clean")) {
  must(await admin.from("reservations").update({ estured_fee_payment_id: null }).in("id", ids("d")), "desvincular fee");
  must(await admin.from("estured_fee_payments").delete().in("id", ids("e")), "fees");
  must(await admin.from("external_residence_payments").update({ reservation_id: null }).in("id", ids("c")), "desvincular reserva");
  must(await admin.from("reservations").delete().in("id", ids("d")), "reservas");
  must(await admin.from("external_residence_payments").delete().in("id", ids("c")), "pagos a la residencia");
  must(await admin.from("application_requests").delete().in("id", ids("b")), "solicitudes");
  must(await admin.from("application_snapshots").delete().in("id", ids("a")), "snapshots");
  const res = must(await admin.from("residences").select("id").in("slug", SLUGS), "residencias");
  await admin.from("residence_quality_alert_marks").delete().in("residence_id", res.map((r) => r.id));
  const userId = await findUser();
  if (userId) {
    must(await admin.from("student_profiles").delete().eq("user_id", userId), "perfil");
    must(await admin.from("user_roles").delete().eq("user_id", userId), "rol");
    must(await admin.from("users").delete().eq("id", userId), "fila de usuario");
    must(await admin.auth.admin.deleteUser(userId), "usuario de auth");
  }
  console.log("✓ Datos de señales de calidad borrados.");
  process.exit(0);
}

let userId = await findUser();
if (!userId) {
  const created = must(await admin.auth.admin.createUser({ email: EMAIL, password: randomUUID(), email_confirm: true }), "auth");
  userId = created.user.id;
}
must(await admin.from("users").upsert({ id: userId, email: EMAIL, primary_role: "student" }), "users");
must(
  await admin.from("user_roles").upsert({ user_id: userId, role: "student", scope_type: "global", scope_id: null }, { onConflict: "user_id,role,scope_type,scope_id", ignoreDuplicates: true }),
  "rol",
);
const profile = must(
  await admin
    .from("student_profiles")
    .upsert(
      {
        user_id: userId, first_name: "Perfil", last_name: "Ficticio", last_initial: "F.", birth_date: "2003-03-15", display_age: 23,
        nationality: "Argentina", origin_city: "Rosario", career: "Carrera de ejemplo", study_institution_private: "Institución de ejemplo",
        academic_objective: "Datos de demo", is_minor: false,
      },
      { onConflict: "user_id" },
    )
    .select("id")
    .single(),
  "perfil",
);

let n = 0;
for (const slug of SLUGS) {
  const residence = must(await admin.from("residences").select("id").eq("slug", slug).single(), slug);
  const roomType = must(await admin.from("room_types").select("id").eq("residence_id", residence.id).limit(1).single(), "tipo");
  for (const kind of PLAN[slug]) {
    n += 1;
    const when = daysAgo(kind === "old" ? 120 : 5 + n * 3);
    must(
      await admin.from("application_snapshots").upsert({
        id: uid("a", n), snapshot_type: "original", residence_id: residence.id, room_type_id: roomType.id,
        monthly_price_usd: 400, monthly_price_ars: 600000, exchange_rate_ars_per_usd: 1500, exchange_rate_source: "demo",
        exchange_rate_date: when.slice(0, 10), initial_duration_months: 3, adjustment_policy: "quarterly", created_at: when,
      }),
      "snapshot",
    );
    const status = kind === "nr" ? "expired_no_residence_response" : kind === "p" || kind === "old" ? "expired_no_student_payment" : kind === "f" || kind === "r" ? "converted_to_reservation" : "cancelled_by_student";
    must(
      await admin.from("application_requests").upsert({
        id: uid("b", n), student_profile_id: profile.id, contact_target: "student", residence_id: residence.id, room_type_id: roomType.id,
        status, desired_start_date: "2027-03-01", initial_duration_months: 3, academic_objective: "Datos de demo",
        snapshot_original_id: uid("a", n), created_by_user_id: userId, contact_established_at: kind === "nr" ? null : when, created_at: when, expires_at: when,
      }),
      "solicitud",
    );
    must(await admin.from("application_snapshots").update({ application_request_id: uid("b", n) }).eq("id", uid("a", n)), "vincular snapshot");
    if (kind !== "f" && kind !== "r") continue;
    must(
      await admin.from("external_residence_payments").upsert({
        id: uid("c", n), application_request_id: uid("b", n), residence_id: residence.id, student_profile_id: profile.id,
        status: "reported_received_by_residence",
      }),
      "pago a la residencia",
    );
    must(
      await admin.from("reservations").upsert({
        id: uid("d", n), application_request_id: uid("b", n), student_profile_id: profile.id, residence_id: residence.id, room_type_id: roomType.id,
        status: kind === "f" ? "expired_fee_unpaid" : "cancelled_by_student",
        cancellation_reason_code: kind === "r" ? "student_revocation_right" : null,
        cancelled_at: kind === "r" ? when : null,
        start_date: "2027-03-01", initial_duration_months: 3, academic_objective: "Datos de demo",
        snapshot_id: uid("a", n), external_residence_payment_id: uid("c", n), created_at: when,
      }),
      "reserva",
    );
    must(
      await admin.from("estured_fee_payments").upsert({
        id: uid("e", n), reservation_id: uid("d", n), payer_user_id: userId, beneficiary_student_profile_id: profile.id,
        status: kind === "f" ? "expired" : "refunded", fee_base_usd: 1200, fee_base_ars: 1800000, fee_amount_ars: 90000,
        payment_currency: "ARS", expires_at: when, refunded_at: kind === "r" ? when : null, created_at: when,
      }),
      "fee",
    );
    must(await admin.from("reservations").update({ estured_fee_payment_id: uid("e", n) }).eq("id", uid("d", n)), "vincular fee");
    must(await admin.from("external_residence_payments").update({ reservation_id: uid("d", n) }).eq("id", uid("c", n)), "vincular reserva");
  }
  console.log(`✓ ${slug}: ${PLAN[slug].length} solicitudes de demo`);
}
