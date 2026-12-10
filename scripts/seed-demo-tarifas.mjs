/**
 * Seed demo del módulo «Tarifas» (DR94, migración 0126) sobre `residencia-rio-de-la-plata-demo` (USD, matrícula 1 mes, mínimo 3):
 *  - Doble con dos variantes: «Cama de abajo» (precio actual del tipo) y «Cama de arriba» (USD 20 menos). El tipo queda con el «desde».
 *  - Matrícula según el mes de ingreso: mayo a julio al 50 %, noviembre sin matrícula, el resto al 100 %.
 *  - Estadía mínima según el mes: septiembre y octubre 2 meses (el general es 3).
 * Correrlo DESPUÉS de seed-demo-data.mjs (recrea la residencia) y de seed-demo-money.mjs (reescribe la grilla de matrícula).
 * Idempotente: busca el tipo por nombre (no por UUID) y reutiliza las variantes por nombre. No toca solicitudes existentes.
 *
 * Uso: node --env-file=.env.local scripts/seed-demo-tarifas.mjs
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !key) {
  console.error("Faltan env vars. Correr con --env-file=.env.local");
  process.exit(1);
}
const admin = createClient(url, key, { auth: { persistSession: false } });
const SLUG = "residencia-rio-de-la-plata-demo";

const { data: residence, error } = await admin
  .from("residences")
  .select("id, rate_currency, minimum_stay_months, enrollment_fee_mode")
  .eq("slug", SLUG)
  .maybeSingle();
if (error || !residence) {
  console.error("✗ no encontramos", SLUG, error?.message ?? "");
  process.exit(1);
}

const { data: doble } = await admin
  .from("room_types")
  .select("id, monthly_price_usd, monthly_price_ars")
  .eq("residence_id", residence.id)
  .eq("name", "Doble")
  .eq("is_active", true)
  .maybeSingle();
if (!doble) {
  console.error("✗", SLUG, "no tiene un tipo «Doble» activo");
  process.exit(1);
}

const { data: existing, error: varErr } = await admin
  .from("room_type_rate_variants")
  .select("id, label, monthly_price_usd")
  .eq("room_type_id", doble.id)
  .eq("is_active", true);
if (varErr) {
  console.error("✗ variantes:", varErr.message, "(¿aplicaste la migración 0126?)");
  process.exit(1);
}
const byLabel = new Map((existing ?? []).map((v) => [v.label, v]));
const abajoUsd = byLabel.get("Cama de abajo") ? Number(byLabel.get("Cama de abajo").monthly_price_usd) : Number(doble.monthly_price_usd);
const arribaUsd = abajoUsd - 20;
const wanted = [
  { label: "Cama de abajo", usd: abajoUsd, sort: 0 },
  { label: "Cama de arriba", usd: arribaUsd, sort: 1 },
];
for (const w of wanted) {
  if (byLabel.has(w.label)) continue;
  const { error: e } = await admin.from("room_type_rate_variants").insert({
    residence_id: residence.id,
    room_type_id: doble.id,
    label: w.label,
    monthly_price_usd: w.usd,
    monthly_price_ars: null,
    sort_order: w.sort,
  });
  if (e) {
    console.error("✗ variante", w.label, e.message);
    process.exit(1);
  }
  console.log("✓ variante", w.label, "USD", w.usd);
}
// El tipo muestra el «desde» (la más barata), como lo deja la acción de «Tarifas».
const ratio = Number(doble.monthly_price_ars) / Number(doble.monthly_price_usd) || 0;
const { error: typeErr } = await admin
  .from("room_types")
  .update({ monthly_price_usd: arribaUsd, ...(ratio > 0 ? { monthly_price_ars: Math.round((arribaUsd * ratio) / 500) * 500 } : {}) })
  .eq("id", doble.id);
if (typeErr) {
  console.error("✗ precio «desde» del tipo:", typeErr.message);
  process.exit(1);
}

const patch = {
  enrollment_percent_by_month: residence.enrollment_fee_mode ? [100, 100, 100, 100, 50, 50, 50, 100, 100, 100, 0, 100] : null,
  minimum_stay_by_month:
    residence.minimum_stay_months && residence.minimum_stay_months > 2
      ? [null, null, null, null, null, null, null, null, 2, 2, null, null]
      : null,
};
const { error: gridErr } = await admin.from("residences").update(patch).eq("id", residence.id);
if (gridErr) {
  console.error("✗ grillas:", gridErr.message);
  process.exit(1);
}
console.log("✓", SLUG, "matrícula por mes y estadía mínima por mes");
