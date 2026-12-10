import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CONTACT_EMAIL } from "@/lib/constants/contact";
import { notifyAdminsSafe } from "@/lib/notifications/notifyAdminsSafe";
import { consumeRateLimit, hashRateLimitKey } from "@/lib/security/rateLimit";
import { sendWhatsApp } from "@/lib/whatsapp/client";
import { optOut } from "@/lib/whatsapp/contacts";
import { recordIncoming } from "@/lib/whatsapp/inbox";
import { SOURCE_LABEL, detectSource } from "@/lib/whatsapp/source";
import { isOptOutText, isReportedStatus, statusesBefore } from "@/lib/whatsapp/status";

export const AUTO_REPLY = `Hola. Recibimos tu mensaje y te respondemos por acá. También podés escribirnos a ${CONTACT_EMAIL}. Para no recibir más avisos, respondé BAJA.`;
export const OPT_OUT_REPLY = "Listo. No te vamos a escribir más por WhatsApp. Podés volver a sumarte desde tu cuenta de EstuRed.";

type Status = { id?: string; status?: string; errors?: { code?: number }[] };
type Incoming = { id?: string; from?: string; from_user_id?: string; timestamp?: string; type?: string; text?: { body?: string }; button?: { text?: string } };
export type WebhookPayload = { entry?: { changes?: { field?: string; value?: { statuses?: Status[]; messages?: Incoming[] } }[] }[] };

async function applyStatus(admin: SupabaseClient, item: Status): Promise<void> {
  if (!item.id || !item.status || !isReportedStatus(item.status)) return;
  const row = { status: item.status, error_code: item.errors?.[0]?.code ?? null, status_at: new Date().toISOString() };
  const { error: insertError } = await admin.from("whatsapp_messages").upsert({ wamid: item.id, ...row }, { onConflict: "wamid", ignoreDuplicates: true });
  if (insertError) throw new Error("whatsapp_status_insert");
  const { error } = await admin.from("whatsapp_messages").update(row).eq("wamid", item.id).in("status", statusesBefore(item.status));
  if (error) throw new Error("whatsapp_status_update");
  if (item.status === "failed") await releaseWelcomeLimit(admin, item.id);
}

/** Meta acepta el envío y recién después lo marca fallido: el aviso de bienvenida no llegó, así que el número queda libre para reintentar. */
async function releaseWelcomeLimit(admin: SupabaseClient, wamid: string): Promise<void> {
  try {
    const { data: message } = await admin.from("whatsapp_messages").select("user_id, kind").eq("wamid", wamid).maybeSingle();
    if (!message?.user_id || message.kind !== "welcome") return;
    const { data: contact } = await admin.from("whatsapp_contacts").select("phone_e164").eq("user_id", message.user_id).maybeSingle();
    if (!contact?.phone_e164) return;
    await admin.from("rate_limit_hits").delete().eq("bucket", "wa_welcome_phone").eq("key_hash", hashRateLimitKey(contact.phone_e164));
  } catch {
    // Liberar el límite es un extra: un fallo acá no debe hacer reintentar el webhook.
  }
}

/** Cuentas que usan el número que escribió. Meta puede omitir el número y mandar solo el identificador de usuario. */
async function accountsOf(admin: SupabaseClient, message: Incoming): Promise<string[]> {
  const found = new Set<string>();
  const lookups: [string, string][] = [];
  if (message.from && /^\d{8,15}$/.test(message.from)) lookups.push(["phone_e164", `+${message.from}`], ["wa_id", message.from]);
  if (message.from_user_id) lookups.push(["wa_user_id", message.from_user_id]);
  for (const [column, value] of lookups) {
    const { data, error } = await admin.from("whatsapp_contacts").select("user_id").eq(column, value);
    if (error) throw new Error("whatsapp_contact_lookup");
    for (const row of (data ?? []) as { user_id: string }[]) found.add(row.user_id);
  }
  return [...found];
}

async function applyIncoming(admin: SupabaseClient, message: Incoming): Promise<void> {
  const sender = message.from ?? message.from_user_id;
  if (!sender || !message.id) return;
  const users = await accountsOf(admin, message);
  const to = message.from ? `+${message.from}` : null;

  // Meta reintenta: las respuestas salen una sola vez por mensaje. La baja se aplica antes, porque repetirla no cambia nada
  // y un fallo no debe darla por atendida.
  const once = async () => (await consumeRateLimit({ bucket: "wa_incoming_id", key: message.id!, windowSeconds: 7 * 86_400, max: 1 }, admin)).ok;

  const text = message.text?.body ?? message.button?.text ?? "";
  const stamp = Number(message.timestamp);
  const record = () =>
    recordIncoming(admin, {
      peer: message.from ?? `u:${message.from_user_id}`,
      phone: to,
      userId: users[0] ?? null,
      wamid: message.id!,
      body: text.trim() || `[Mensaje de tipo «${message.type ?? "desconocido"}», visible solo en WhatsApp]`,
      at: Number.isFinite(stamp) && stamp > 0 ? new Date(stamp * 1000) : new Date(),
    });

  if (isOptOutText(text)) {
    if (!(await optOut(admin, users, "whatsapp"))) throw new Error("whatsapp_opt_out");
    // Guardar la conversación es un extra de la baja: un fallo acá no debe impedir ni repetir la baja.
    await record().catch(() => console.error("[whatsapp] no se guardó el mensaje de baja"));
    if (!(await once())) return;
    if (to && users.length > 0) await sendWhatsApp(to, { type: "text", text: { body: OPT_OUT_REPLY } });
    return;
  }
  const conversationId = await record();
  if (!(await once())) return;
  const origin = detectSource(text, Boolean(users[0]));
  // Un aviso por conversación cada 10 minutos: una persona que escribe varias líneas no llena la campana.
  if ((await consumeRateLimit({ bucket: "wa_admin_notify", key: sender, windowSeconds: 600, max: 1 }, admin)).ok) {
    await notifyAdminsSafe(admin, {
      title: "Te escribieron por WhatsApp",
      body: `${users[0] ? "Una persona registrada escribió" : "Una persona escribió"}${origin ? ` (${SOURCE_LABEL[origin]})` : ""}. Respondé desde la bandeja de WhatsApp.`,
      entityType: "whatsapp_conversations",
      entityId: conversationId,
      category: "admin_requests",
    });
  }
  if (!(await consumeRateLimit({ bucket: "wa_auto_reply", key: sender, windowSeconds: 86_400, max: 1 }, admin)).ok) return;
  if (to) await sendWhatsApp(to, { type: "text", text: { body: AUTO_REPLY } });
}

export async function handleWebhook(admin: SupabaseClient, payload: WebhookPayload): Promise<void> {
  for (const entry of payload.entry ?? []) {
    for (const change of entry.changes ?? []) {
      if (change.field !== "messages") continue;
      for (const status of change.value?.statuses ?? []) await applyStatus(admin, status);
      for (const message of change.value?.messages ?? []) await applyIncoming(admin, message);
    }
  }
}
