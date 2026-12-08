"use server";

import { revalidatePath } from "next/cache";
import { getAdminSession } from "@/lib/auth/requireAdmin";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { sendReply } from "@/lib/whatsapp/inbox";

export type ReplyActionState = { status: "idle" | "error" | "sent"; message?: string };

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function replyWhatsAppAction(conversationId: string, _prev: ReplyActionState, formData: FormData): Promise<ReplyActionState> {
  const session = await getAdminSession();
  if (!session) return { status: "error", message: "Tu sesión expiró." };
  if (!UUID_RE.test(conversationId)) return { status: "error", message: "No encontramos la conversación." };
  const admin = getSupabaseAdmin();
  if (!admin) return { status: "error", message: "No disponible en este momento." };

  const result = await sendReply(admin, { conversationId, body: String(formData.get("body") ?? ""), adminUserId: session.id });
  if (!result.ok) return { status: "error", message: result.message };
  revalidatePath("/admin/whatsapp");
  return { status: "sent", message: "Mensaje enviado." };
}
