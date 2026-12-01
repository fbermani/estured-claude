/**
 * Seed SOLO DEV (estured-dev): deja estados positivos para las capturas de Instagram (pieza CAP).
 *   - 2 propuestas del familiar de Lucía (Martín) pendientes de aprobación: Residencia Norte y Río de la Plata.
 *   - La solicitud de Camila en «Contacto establecido» con plazo de pago vigente (48 h desde ahora), sin «Plazo vencido».
 * Correrlo justo antes de capturar: los plazos se cuentan desde ahora.
 * Guarda lo que cambió en `marketing/instagram/produccion/CAP/estados-seed.json` para poder deshacerlo.
 *
 * Uso:
 *   node --env-file=.env.local scripts/seed-demo-instagram-estados.mjs           (aplica)
 *   node --env-file=.env.local scripts/seed-demo-instagram-estados.mjs --remove  (borra las propuestas y restaura los plazos)
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan env vars. Correr con --env-file=.env.local");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const STATE = join(process.cwd(), "marketing/instagram/produccion/CAP/estados-seed.json");
const MODELO = "2f9cdee2-7719-416d-9704-bc8c31658492"; // propuesta vieja de Martín a Lucía: de ahí salen vínculo y familiar
const CONTACTO = "52c9e6c9-c97e-43ff-814b-7569a9ccb74a"; // solicitud de Camila en contact_established
const must = (r, msg) => {
  if (r.error) {
    console.error("✗", msg, r.error.message);
    process.exit(1);
  }
  return r.data;
};

if (process.argv.includes("--remove")) {
  if (!existsSync(STATE)) {
    console.log("• no hay nada que deshacer");
    process.exit(0);
  }
  const st = JSON.parse(readFileSync(STATE, "utf8"));
  must(await admin.from("family_application_proposals").delete().in("id", st.proposals), "borrar propuestas");
  must(await admin.from("application_requests").update(st.contacto).eq("id", CONTACTO), "restaurar plazos");
  writeFileSync(STATE, "{}\n");
  console.log("✓ deshecho");
  process.exit(0);
}

const prev = existsSync(STATE) ? JSON.parse(readFileSync(STATE, "utf8")) : {};
const modelo = must(await admin.from("family_application_proposals").select("*").eq("id", MODELO).single(), "leer modelo");
const rio = must(await admin.from("residences").select("id").eq("slug", "residencia-rio-de-la-plata-demo").single(), "leer Río de la Plata");
const rioType = must(await admin.from("room_types").select("id").eq("residence_id", rio.id).eq("is_active", true).order("created_at").limit(1).single(), "tipo Río");
const vence = new Date(Date.now() + 47 * 3600e3).toISOString();

let proposals = prev.proposals ?? [];
if (proposals.length === 0) {
  const base = {
    family_link_id: modelo.family_link_id,
    family_member_id: modelo.family_member_id,
    student_profile_id: modelo.student_profile_id,
    initial_duration_months: 6,
    status: "pending_student_approval",
    expires_at: vence,
  };
  const rows = must(
    await admin
      .from("family_application_proposals")
      .insert([
        { ...base, residence_id: modelo.residence_id, room_type_id: modelo.room_type_id, desired_start_date: "2027-08-01", message_to_student: "Mirá esta, queda cerca de tu facultad. ¿La vemos juntos?" },
        { ...base, residence_id: rio.id, room_type_id: rioType.id, desired_start_date: "2027-08-01", message_to_student: "Esta tiene sala de estudio y terraza. Fijate si te gusta." },
      ])
      .select("id"),
    "crear propuestas",
  );
  proposals = rows.map((r) => r.id);
} else {
  must(await admin.from("family_application_proposals").update({ expires_at: vence }).in("id", proposals), "renovar propuestas");
}

const contactoAntes = prev.contacto ?? must(await admin.from("application_requests").select("payment_deadline_at, expires_at").eq("id", CONTACTO).single(), "leer contacto");
must(await admin.from("application_requests").update({ payment_deadline_at: vence, expires_at: vence }).eq("id", CONTACTO), "plazo de contacto");

writeFileSync(STATE, JSON.stringify({ proposals, contacto: contactoAntes }, null, 2) + "\n");
console.log("✓ propuestas pendientes:", proposals.join(", "));
console.log("✓ plazo de pago de Camila hasta", vence);
