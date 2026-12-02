/**
 * Seed ADITIVO del panel de preapertura (DR83): 30 días de visitas, envíos, fallos y mails en `ops_daily_counters`, más algunos
 * eventos de ejemplo en `ops_events` (fallos, error del servidor, error del navegador y corridas del cron). Sirve para ver el panel
 * de staging con datos. No toca registros reales: los estudiantes, familiares y residencias salen de las tablas de siempre.
 *
 * Uso (con la migración 0113 aplicada en estured-dev):
 *   node --env-file=.env.local scripts/seed-demo-preapertura-panel.mjs          # suma datos
 *   node --env-file=.env.local scripts/seed-demo-preapertura-panel.mjs --clear  # borra lo sembrado (contadores y eventos `demo`)
 *
 * Guard de producción incluido.
 */
import "./_assert-dev-project.mjs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceRoleKey) {
  console.error("Faltan env vars. Correr con --env-file=.env.local");
  process.exit(1);
}
const admin = createClient(url, serviceRoleKey, { auth: { persistSession: false } });

const probe = await admin.from("ops_events").select("id").limit(1);
if (probe.error) {
  console.error("✗ Falta la migración 0113 (db/migrations/0113_preapertura_panel.sql). Aplicala en el SQL Editor de dev y reintentá.");
  process.exit(1);
}

const dayAR = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit" }).format(d);
const days = Array.from({ length: 30 }, (_, i) => dayAR(new Date(Date.now() - (29 - i) * 86_400_000)));

if (process.argv.includes("--clear")) {
  const { error: e1 } = await admin.from("ops_daily_counters").delete().in("day", days);
  const { error: e2 } = await admin.from("ops_events").contains("detail", { demo: true }).delete();
  console.log(e1 || e2 ? `✗ ${e1?.message ?? e2?.message}` : "✓ Contadores de 30 días y eventos demo borrados.");
  process.exit(0);
}

// Curva creciente con ruido: simula el arranque de Instagram y la primera semana de anuncios.
const rows = [];
days.forEach((day, i) => {
  const base = Math.round(15 + i * 6 + Math.sin(i) * 8);
  const visit = Math.max(3, base);
  const uvHome = Math.round(visit * 0.92);
  const uvReg = Math.round(uvHome * 0.45);
  const uvFam = Math.round(uvHome * 0.08);
  const uvFund = Math.round(uvHome * 0.05);
  const uvFundDatos = Math.round(uvFund * 0.5);
  const push = (metric, key, count) => count > 0 && rows.push({ day, metric, key, count });
  push("visit", "", visit);
  push("uv", "/", uvHome);
  push("uv", "/preregistro", uvReg);
  push("uv", "/preregistro/familiar", uvFam);
  push("uv", "/fundadoras", uvFund);
  push("uv", "/fundadoras/datos", uvFundDatos);
  push("pv", "/", Math.round(uvHome * 1.4));
  push("pv", "/preregistro", Math.round(uvReg * 1.6));
  push("submit", "estudiante", Math.round(uvReg * 0.5));
  push("submit", "familiar", Math.round(uvFam * 0.4));
  push("submit", "residencia", Math.round(uvFundDatos * 0.6));
  push("fail", "estudiante:captcha", i % 3 === 0 ? 1 : 0);
  push("fail", "estudiante:contrasena_invalida", Math.round(uvReg * 0.08));
  push("fail", "estudiante:menor_bloqueado", i % 4 === 0 ? 1 : 0);
  push("fail", "estudiante:email_existente", i % 5 === 0 ? 1 : 0);
  push("fail", "familiar:mismo_email", i % 6 === 0 ? 1 : 0);
  push("fail", "residencia:trampa_completa", i % 7 === 0 ? 1 : 0);
  push("email", "sent", Math.round(uvReg * 0.3) + 1);
  push("email", "failed", i === 27 ? 2 : 0);
});

for (let i = 0; i < rows.length; i += 500) {
  const { error } = await admin.from("ops_daily_counters").upsert(rows.slice(i, i + 500), { onConflict: "day,metric,key" });
  if (error) {
    console.error("✗ contadores:", error.message);
    process.exit(1);
  }
}

const ago = (h) => new Date(Date.now() - h * 3_600_000).toISOString();
const events = [
  { created_at: ago(2), kind: "failure", flow: "familiar", code: "invitacion_no_enviada_alta_deshecha", route: "/preregistro/familiar", email_masked: "m***@gmail.com", message: null, detail: { demo: true, emailHijo: "l***@hotmail.com" } },
  { created_at: ago(5), kind: "failure", flow: "estudiante", code: "email_existente", route: "/preregistro", email_masked: "j***@yahoo.com.ar", message: null, detail: { demo: true, conInvitacion: false, menorInvitado: false } },
  { created_at: ago(9), kind: "server_error", flow: "request", code: "TypeError", route: "/preregistro/listo", message: "Cannot read properties of undefined (reading 'registration_number')", detail: { demo: true, method: "GET", routePath: "/preregistro/listo", routeType: "render", digest: "1234567890", stack: "TypeError: Cannot read properties of undefined\n    at MiLugarContent (components/preapertura/MiLugarContent.tsx:42:18)" } },
  { created_at: ago(20), kind: "client_error", flow: "navegador", code: "TypeError", route: "/preregistro", message: "undefined is not an object (evaluating 'window.turnstile.reset')", detail: { demo: true, source: "https://estured.vercel.app/_next/static/chunks/app.js:1:2345", userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)" } },
  { created_at: ago(30), kind: "failure", flow: "mail", code: "validation_error", route: null, email_masked: "a***@uba.ar", message: "API key is invalid", detail: { demo: true, asunto: "¡Listo! Ya estás en EstuRed" } },
  { created_at: ago(0.5), kind: "cron_run", flow: "cron", code: "ok", detail: { demo: true, ms: 840 } },
];
const { error } = await admin.from("ops_events").insert(events.map((e) => ({ commit_sha: "demo000", ...e })));
if (error) {
  console.error("✗ eventos:", error.message);
  process.exit(1);
}
console.log(`✓ ${rows.length} contadores (30 días) y ${events.length} eventos demo.`);
