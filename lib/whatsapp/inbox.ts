import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { sendWhatsApp } from "@/lib/whatsapp/client";
import { detectSource, type WhatsAppSource } from "@/lib/whatsapp/source";

/** Meta solo permite texto libre dentro de las 24 h desde el último mensaje de la persona. */
export const REPLY_WINDOW_MS = 24 * 60 * 60 * 1000;
export const MAX_REPLY_LENGTH = 1000;

export type ConversationRow = {
  id: string;
  peer: string;
  phone_e164: string | null;
  user_id: string | null;
  last_inbound_at: string | null;
  last_message_at: string;
  unread_count: number;
  source: WhatsAppSource | null;
};

export function isWindowOpen(lastInboundAt: string | null, now: number = Date.now()): boolean {
  if (!lastInboundAt) return false;
  const at = Date.parse(lastInboundAt);
  return Number.isFinite(at) && now - at < REPLY_WINDOW_MS;
}

export type IncomingChat = { peer: string; phone: string | null; userId: string | null; wamid: string; body: string; at: Date };

/** Guarda un mensaje entrante. Idempotente por `wamid`: un reintento de Meta no duplica ni suma no leídos. */
export async function recordIncoming(admin: SupabaseClient, input: IncomingChat): Promise<string> {
  const at = input.at.toISOString();
  const { data: existing, error: lookupError } = await admin.from("whatsapp_conversations").select("id, unread_count, last_inbound_at, source").eq("peer", input.peer).maybeSingle();
  if (lookupError) throw new Error("whatsapp_inbox_lookup");

  let conversationId = existing?.id as string | undefined;
  if (!conversationId) {
    const { data: created, error } = await admin
      .from("whatsapp_conversations")
      .upsert({ peer: input.peer, phone_e164: input.phone, user_id: input.userId, last_message_at: at }, { onConflict: "peer" })
      .select("id")
      .single();
    if (error || !created) throw new Error("whatsapp_inbox_conversation");
    conversationId = created.id as string;
  }

  const { data: inserted, error: insertError } = await admin
    .from("whatsapp_chat_messages")
    .upsert({ conversation_id: conversationId, direction: "in", wamid: input.wamid, body: input.body.slice(0, 4096), created_at: at }, { onConflict: "wamid", ignoreDuplicates: true })
    .select("id");
  if (insertError) throw new Error("whatsapp_inbox_message");
  if (!inserted || inserted.length === 0) return conversationId; // reintento: ya estaba guardado

  const source = (existing?.source as WhatsAppSource | null | undefined) ?? detectSource(input.body, Boolean(input.userId));
  const previousInbound = existing?.last_inbound_at ? Date.parse(existing.last_inbound_at as string) : 0;
  const { error: updateError } = await admin
    .from("whatsapp_conversations")
    .update({
      unread_count: ((existing?.unread_count as number | undefined) ?? 0) + 1,
      last_message_at: at,
      last_inbound_at: input.at.getTime() >= previousInbound ? at : existing?.last_inbound_at,
      ...(input.phone ? { phone_e164: input.phone } : {}),
      ...(input.userId ? { user_id: input.userId } : {}),
      ...(source && !existing?.source ? { source } : {}),
    })
    .eq("id", conversationId);
  if (updateError) throw new Error("whatsapp_inbox_update");
  return conversationId;
}

export type ReplyResult = { ok: true } | { ok: false; message: string };

/** Responde desde el panel. Valida ventana de 24 h, largo y que haya teléfono; guarda el mensaje saliente. */
export async function sendReply(
  admin: SupabaseClient,
  input: { conversationId: string; body: string; adminUserId: string },
  send: typeof sendWhatsApp = sendWhatsApp,
): Promise<ReplyResult> {
  const body = input.body.trim();
  if (!body) return { ok: false, message: "Escribí un mensaje." };
  if (body.length > MAX_REPLY_LENGTH) return { ok: false, message: `El mensaje supera los ${MAX_REPLY_LENGTH} caracteres.` };

  const { data: conversation } = await admin.from("whatsapp_conversations").select("id, phone_e164, last_inbound_at").eq("id", input.conversationId).maybeSingle();
  if (!conversation) return { ok: false, message: "No encontramos la conversación." };
  if (!conversation.phone_e164) return { ok: false, message: "Esta persona no compartió su número: no se le puede responder desde acá." };
  if (!isWindowOpen(conversation.last_inbound_at as string | null)) {
    return { ok: false, message: "Pasaron más de 24 horas desde su último mensaje. WhatsApp ya no permite responder con texto libre." };
  }

  const result = await send(conversation.phone_e164 as string, { type: "text", text: { body } });
  if (!result.ok) {
    return { ok: false, message: result.reason === "off" ? "El envío por WhatsApp está apagado." : "WhatsApp no aceptó el mensaje. Probá de nuevo en un rato." };
  }

  const now = new Date().toISOString();
  const { error } = await admin.from("whatsapp_chat_messages").insert({ conversation_id: input.conversationId, direction: "out", wamid: result.wamid, body, sent_by: input.adminUserId, created_at: now });
  if (error) console.error("[whatsapp] no se guardó la respuesta enviada");
  await admin.from("whatsapp_conversations").update({ last_message_at: now }).eq("id", input.conversationId);
  return { ok: true };
}

export async function markRead(admin: SupabaseClient, conversationId: string): Promise<void> {
  await admin.from("whatsapp_conversations").update({ unread_count: 0 }).eq("id", conversationId);
}
