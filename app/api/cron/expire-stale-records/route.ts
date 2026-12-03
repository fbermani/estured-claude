import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { runExpirationJobs } from "@/lib/jobs/runExpirationJobs";
import { recordOpsEventNow } from "@/lib/ops/record";

export const runtime = "nodejs";
/** La corrida encadena muchos jobs con avisos y mails: más margen que el límite por defecto. */
export const maxDuration = 60;

/** Comparación en tiempo constante; longitudes distintas se igualan con un costo equivalente. */
function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) {
    timingSafeEqual(bufB, bufB); // mismo costo, sin filtrar por longitud el contenido
    return false;
  }
  return timingSafeEqual(bufA, bufB);
}

/**
 * Endpoint interno invocado por `pg_cron` cada hora (docs/07 §31,
 * migración 0013) vía `pg_net`. Protegido por `CRON_SECRET` — sin este
 * header, cualquiera podría forzar vencimientos masivos de solicitudes
 * y fees ajenos, así que no es un endpoint público como el resto del
 * catálogo.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret) return NextResponse.json({ error: "CRON_SECRET no configurado." }, { status: 503 });

  const authHeader = request.headers.get("authorization") ?? "";
  if (!safeEqual(authHeader, `Bearer ${secret}`)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const admin = getSupabaseAdmin();
  if (!admin) return NextResponse.json({ error: "No disponible en este momento." }, { status: 503 });

  const startedAt = Date.now();
  let result: Awaited<ReturnType<typeof runExpirationJobs>>;
  try {
    result = await runExpirationJobs(admin);
  } catch (error) {
    // DR83: la corrida fallida queda en el panel (salud del sistema) y el error sigue su curso.
    await recordOpsEventNow({ kind: "cron_run", flow: "cron", code: "fallo", message: error instanceof Error ? error.message : String(error), detail: { ms: Date.now() - startedAt } });
    throw error;
  }
  // DR83: corrida registrada para «Salud del sistema» y limpieza de eventos de más de 90 días.
  const purge = await admin.from("ops_events").delete().lt("created_at", new Date(Date.now() - 90 * 86_400_000).toISOString());
  await recordOpsEventNow({
    kind: "cron_run",
    flow: "cron",
    code: "ok",
    detail: { ms: Date.now() - startedAt, resumen: JSON.stringify(result).slice(0, 1200), purgaFallo: purge.error ? purge.error.code ?? "error" : null },
  });
  return NextResponse.json({ ok: true, ...result });
}
