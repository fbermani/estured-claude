import "server-only";
import { after } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { dayInBuenosAires, maskEmail, pathOnly, scrubText } from "@/lib/ops/sanitize";

/**
 * Registro de operación de la preapertura (DR83). Todo es de mejor esfuerzo: nunca lanza, nunca demora la respuesta (corre en `after()`
 * cuando hay un pedido en curso) y nunca guarda un email entero, una contraseña ni una query string.
 */

export type OpsEventKind = "failure" | "server_error" | "client_error" | "cron_run";

export type OpsEventInput = {
  kind: OpsEventKind;
  flow: string;
  code: string;
  route?: string | null;
  userId?: string | null;
  /** Email en claro: se enmascara acá antes de guardar. */
  email?: string | null;
  message?: unknown;
  detail?: Record<string, unknown> | null;
};

let busy = false;

/** Corre `task` después de responder si hay un pedido en curso; si no, en segundo plano. Nunca lanza. */
function runLater(task: () => Promise<void>): void {
  // Los tests de integración corren contra estured-dev: no ensucian el panel.
  if (process.env.VITEST) return;
  const safe = async () => {
    try {
      await task();
    } catch {
      // Silencio a propósito: un fallo del registro no puede volver a escribir en consola (lo captaría el sink y entraría en bucle).
    }
  };
  try {
    after(safe);
  } catch {
    void safe();
  }
}

function commitSha(): string | null {
  return (process.env.VERCEL_GIT_COMMIT_SHA ?? "").slice(0, 40) || null;
}

function scrubDetail(detail: Record<string, unknown> | null | undefined): Record<string, unknown> | null {
  if (!detail) return null;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(detail).slice(0, 20)) {
    if (/password|contrase|birth|nacimiento|token/i.test(key)) continue;
    if (value === null || typeof value === "number" || typeof value === "boolean") out[key] = value;
    else out[key] = scrubText(typeof value === "string" ? value : JSON.stringify(value), 1500);
  }
  return out;
}

async function insertEvent(input: OpsEventInput): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  await admin.from("ops_events").insert({
    kind: input.kind,
    flow: input.flow.slice(0, 60),
    code: input.code.slice(0, 80),
    route: input.route ? pathOnly(input.route) : null,
    user_id: input.userId ?? null,
    email_masked: maskEmail(input.email),
    message: scrubText(input.message),
    detail: scrubDetail(input.detail),
    commit_sha: commitSha(),
  });
}

async function increment(metric: string, key: string): Promise<void> {
  const admin = getSupabaseAdmin();
  if (!admin) return;
  await admin.rpc("ops_increment_counter", { p_day: dayInBuenosAires(), p_metric: metric, p_key: key.slice(0, 120), p_by: 1 });
}

/** Suma 1 al contador diario (`metric`, `key`). */
export function bumpCounter(metric: string, key = ""): void {
  runLater(() => increment(metric, key));
}

/** Guarda un evento con detalle. */
export function recordOpsEvent(input: OpsEventInput): void {
  runLater(() => insertEvent(input));
}

/**
 * Tope diario global por tipo (DR83, revisión de seguridad): pasado el tope, el evento solo suma al contador `capped`. Así un endpoint
 * público o un error provocable no llenan la tabla aunque el freno por IP sea por instancia.
 */
export async function underDailyCap(kind: string, cap: number): Promise<boolean> {
  if (process.env.VITEST) return false;
  const admin = getSupabaseAdmin();
  if (!admin) return false;
  try {
    const { data } = await admin.from("ops_daily_counters").select("count").eq("day", dayInBuenosAires()).eq("metric", "events").eq("key", kind).maybeSingle();
    const used = (data as { count: number } | null)?.count ?? 0;
    if (used >= cap) {
      await increment("capped", kind);
      return false;
    }
    await increment("events", kind);
    return true;
  } catch {
    return false;
  }
}

/** Variante que espera la escritura (la usan rutas que ya respondieron o el cron). Nunca lanza. */
export async function recordOpsEventNow(input: OpsEventInput): Promise<void> {
  if (process.env.VITEST) return;
  try {
    await insertEvent(input);
  } catch {
    // mejor esfuerzo
  }
}

/**
 * Fallo de un flujo del registro. Siempre suma al contador `fail` (`flujo:código`). Con `detailed` además crea una fila con el email
 * enmascarado y el contexto: solo para fallos que no se repiten en ráfaga (los baratos —CAPTCHA, límites, validación— solo cuentan).
 */
export function trackFailure(
  flow: string,
  code: string,
  options: { detailed?: boolean; email?: string | null; userId?: string | null; route?: string; message?: unknown; detail?: Record<string, unknown> } = {},
): void {
  bumpCounter("fail", `${flow}:${code}`);
  if (options.detailed) {
    recordOpsEvent({ kind: "failure", flow, code, email: options.email, userId: options.userId, route: options.route, message: options.message, detail: options.detail });
  }
}

/** Intento de envío de un formulario del registro (base del porcentaje de fallos). */
export function trackSubmit(flow: string): void {
  bumpCounter("submit", flow);
}

/**
 * Sink de `console.error` (lo instala `instrumentation.ts`): cada línea con etiqueta `[algo]` del servidor queda como `server_error`
 * con el mensaje limpio. Ignora sus propias líneas y evita la reentrada.
 */
const lastSeen = new Map<string, number>();
const REPEAT_WINDOW_MS = 60_000;

/** Un mismo error en ráfaga (p. ej. una falla de configuración en cada pedido) se guarda una vez por minuto y por instancia. */
export function seenRecently(fingerprint: string): boolean {
  const now = Date.now();
  const last = lastSeen.get(fingerprint);
  if (last !== undefined && now - last < REPEAT_WINDOW_MS) return true;
  if (lastSeen.size > 200) lastSeen.clear();
  lastSeen.set(fingerprint, now);
  return false;
}

export function captureConsoleError(args: unknown[]): void {
  if (busy) return;
  const first = args[0];
  if (typeof first !== "string") return;
  const tag = /^\[([a-z0-9_-]{2,40})\]/i.exec(first)?.[1];
  // `email` ya deja su propio evento con más contexto (`sendEmail`); `csp-report` es ruido del navegador.
  if (!tag || ["ops", "csp-report", "email"].includes(tag.toLowerCase())) return;
  busy = true;
  try {
    const message = args
      .map((a) => (a instanceof Error ? `${a.name}: ${a.message}` : typeof a === "string" ? a : JSON.stringify(a)))
      .join(" ");
    if (seenRecently(message.slice(0, 200))) return;
    const stack = args.find((a): a is Error => a instanceof Error)?.stack;
    recordOpsEvent({ kind: "server_error", flow: tag.toLowerCase(), code: "console_error", message, detail: stack ? { stack: stack.slice(0, 1500) } : null });
  } catch {
    // mejor esfuerzo
  } finally {
    busy = false;
  }
}
