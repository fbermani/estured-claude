import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { isValidSignature } from "@/lib/whatsapp/client";
import { handleWebhook, type WebhookPayload } from "@/lib/whatsapp/webhook";

export const dynamic = "force-dynamic";

/** Verificación del webhook que hace Meta al configurarlo. */
export function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const expected = process.env.WHATSAPP_VERIFY_TOKEN;
  if (expected && params.get("hub.mode") === "subscribe" && params.get("hub.verify_token") === expected) {
    return new Response(params.get("hub.challenge") ?? "", { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return new Response("forbidden", { status: 403 });
}

/** Entregas y respuestas. Solo con firma válida. Un 500 hace que Meta reintente. */
export async function POST(request: Request) {
  const raw = await request.text();
  if (raw.length > 3_500_000 || !isValidSignature(raw, request.headers.get("x-hub-signature-256"), process.env.WHATSAPP_APP_SECRET)) {
    return new Response("forbidden", { status: 401 });
  }
  const admin = getSupabaseAdmin();
  if (!admin) return new Response("unavailable", { status: 500 });
  try {
    await handleWebhook(admin, JSON.parse(raw) as WebhookPayload);
  } catch (error) {
    console.error("[whatsapp] webhook:", error instanceof Error ? error.message.slice(0, 60) : "sin detalle");
    return new Response("error", { status: 500 });
  }
  return new Response("ok", { status: 200 });
}
