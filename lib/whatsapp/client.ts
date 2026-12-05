import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Cloud API de Meta (DR86). Sin variables no se envía nada y nada se rompe. Interruptor: `WHATSAPP_ENABLED=on`; cualquier otro valor
 * apaga todos los envíos. Nunca se registra el teléfono ni el cuerpo en los logs.
 */
export function whatsappSendConfig(env: Record<string, string | undefined> = process.env) {
  const token = env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (env.WHATSAPP_ENABLED !== "on" || !token || !phoneNumberId) return null;
  return { token, phoneNumberId, version: env.WHATSAPP_GRAPH_VERSION?.trim() || "v25.0" };
}

export type SendResult = { ok: true; wamid: string; waId: string | null; waUserId: string | null } | { ok: false; reason: "off" | "failed"; code: number | null };

export type Outgoing =
  | { type: "template"; template: { name: string; language: { code: string }; components?: unknown[] } }
  | { type: "text"; text: { body: string } };

/**
 * El número de prueba de Meta guarda los celulares argentinos autorizados como 54 11 15 … y rechaza el 549 con 131030
 * («destinatario no autorizado»). Solo en ese caso, y para Buenos Aires, se reintenta una vez con esa forma. Un número
 * real no tiene lista de destinatarios, así que no llega a este camino.
 */
export async function sendWhatsApp(toE164: string, message: Outgoing, fetcher: typeof fetch = fetch): Promise<SendResult> {
  const digits = toE164.replace(/^\+/, "");
  const first = await post(digits, message, fetcher);
  if (first.ok || first.code !== 131030 || !/^54911\d{8}$/.test(digits)) return first;
  return post(`541115${digits.slice(5)}`, message, fetcher);
}

async function post(to: string, message: Outgoing, fetcher: typeof fetch): Promise<SendResult> {
  const config = whatsappSendConfig();
  if (!config) return { ok: false, reason: "off", code: null };
  try {
    const response = await fetcher(`https://graph.facebook.com/${config.version}/${config.phoneNumberId}/messages`, {
      method: "POST",
      headers: { Authorization: `Bearer ${config.token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to, ...message }),
      signal: AbortSignal.timeout(6_000),
    });
    const body = (await response.json().catch(() => null)) as {
      messages?: { id?: string }[];
      contacts?: { wa_id?: string; user_id?: string }[];
      error?: { code?: number };
    } | null;
    const wamid = body?.messages?.[0]?.id;
    if (!response.ok || !wamid) {
      console.error(`[whatsapp] envío rechazado: http ${response.status}, código ${body?.error?.code ?? "sin código"}`);
      return { ok: false, reason: "failed", code: body?.error?.code ?? null };
    }
    return { ok: true, wamid, waId: body?.contacts?.[0]?.wa_id ?? null, waUserId: body?.contacts?.[0]?.user_id ?? null };
  } catch (error) {
    console.error("[whatsapp] sin respuesta:", error instanceof Error ? error.name : "sin detalle");
    return { ok: false, reason: "failed", code: null };
  }
}

/** Firma `X-Hub-Signature-256` sobre el cuerpo crudo. Sin secreto configurado, todo se rechaza. */
export function isValidSignature(rawBody: string, header: string | null, secret: string | undefined): boolean {
  if (!secret || !header?.startsWith("sha256=")) return false;
  const expected = Buffer.from(createHmac("sha256", secret).update(rawBody, "utf8").digest("hex"));
  const received = Buffer.from(header.slice("sha256=".length));
  return expected.length === received.length && timingSafeEqual(expected, received);
}
