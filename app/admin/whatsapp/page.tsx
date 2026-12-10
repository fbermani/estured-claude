import type { Metadata } from "next";
import Link from "next/link";
import { formatDayMonthTime } from "@/lib/dates/format";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { requireAdmin } from "@/lib/auth/requireAdmin";
import { SOURCE_LABEL } from "@/lib/whatsapp/source";
import { isWindowOpen, markRead, type ConversationRow } from "@/lib/whatsapp/inbox";
import { cmd } from "@/components/admin/ui/tokens";
import { AdminCard } from "@/components/admin/ui/AdminCard";
import { AdminBadge } from "@/components/admin/ui/AdminBadge";
import { QueueLayout } from "@/components/admin/ui/QueueLayout";
import { PushPermissionCard } from "@/components/push/PushPermissionCard";
import { ReplyForm } from "@/app/admin/whatsapp/ReplyForm";

export const metadata: Metadata = { title: "WhatsApp" };
export const dynamic = "force-dynamic";

type ChatMessage = { id: string; direction: "in" | "out"; body: string; created_at: string };
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function AdminWhatsAppPage({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  await requireAdmin();
  const { id: rawId } = await searchParams;
  const selectedId = rawId && UUID_RE.test(rawId) ? rawId : undefined;
  const admin = getSupabaseAdmin();

  const conversations = admin
    ? (((await admin.from("whatsapp_conversations").select("id, peer, phone_e164, user_id, last_inbound_at, last_message_at, unread_count, source").order("last_message_at", { ascending: false }).limit(200)).data as ConversationRow[] | null) ?? [])
    : [];

  const emails = new Map<string, string>();
  const userIds = [...new Set(conversations.map((c) => c.user_id).filter((v): v is string => Boolean(v)))];
  if (admin && userIds.length > 0) {
    const { data } = await admin.from("users").select("id, email").in("id", userIds);
    for (const row of (data ?? []) as { id: string; email: string }[]) emails.set(row.id, row.email);
  }
  const label = (c: ConversationRow) => c.phone_e164 ?? "Número no compartido";

  const detail = conversations.find((c) => c.id === selectedId) ?? (selectedId ? null : conversations[0] ?? null);
  let messages: ChatMessage[] = [];
  if (admin && detail) {
    const { data } = await admin.from("whatsapp_chat_messages").select("id, direction, body, created_at").eq("conversation_id", detail.id).order("created_at", { ascending: true }).limit(500);
    messages = (data as ChatMessage[] | null) ?? [];
    if (detail.unread_count > 0) await markRead(admin, detail.id);
  }
  const unreadTotal = conversations.reduce((sum, c) => sum + c.unread_count, 0);
  const open = detail ? isWindowOpen(detail.last_inbound_at) : false;

  return (
    <QueueLayout
      explicit={Boolean(selectedId)}
      backHref="/admin/whatsapp"
      queue={
        <>
          <div className="border-b p-4" style={{ borderColor: cmd.border }}>
            <h1 className="text-lg font-bold" style={{ color: cmd.onSurface }}>
              WhatsApp
            </h1>
            <p className="text-xs" style={{ color: cmd.outline }}>
              {unreadTotal} sin leer · {conversations.length} conversaciones
            </p>
            <div className="mt-3 empty:hidden">
              <PushPermissionCard audience="admin" />
            </div>
          </div>
          {conversations.length === 0 ? (
            <p className="p-4 text-sm" style={{ color: cmd.outline }}>
              Todavía no escribió nadie.
            </p>
          ) : (
            <ul>
              {conversations.map((c) => (
                <li key={c.id} style={{ borderBottom: `1px solid ${cmd.border}` }}>
                  <Link href={`/admin/whatsapp?id=${c.id}`} className="block px-4 py-3" style={c.id === detail?.id ? { backgroundColor: cmd.onPrimaryContainer } : undefined}>
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-bold tabular-nums" style={{ color: cmd.onSurface }}>
                        {label(c)}
                      </p>
                      {c.unread_count > 0 && c.id !== detail?.id && <AdminBadge tone="amber">{c.unread_count} nuevo(s)</AdminBadge>}
                    </div>
                    <p className="truncate text-xs" style={{ color: cmd.outline }}>
                      {(c.user_id && emails.get(c.user_id)) || "Sin cuenta de EstuRed"} · {formatDayMonthTime(c.last_message_at)}
                    </p>
                    <p className="mt-1">
                      <AdminBadge tone={c.source ? "primary" : "neutral"}>{c.source ? SOURCE_LABEL[c.source] : "Origen sin identificar"}</AdminBadge>
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      }
      detail={
        detail ? (
          <AdminCard className="max-w-2xl p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-bold tabular-nums" style={{ color: cmd.onSurface }}>
                  {label(detail)}
                </p>
                <p className="text-sm" style={{ color: cmd.onSurfaceVariant }}>
                  {(detail.user_id && emails.get(detail.user_id)) || "Sin cuenta de EstuRed"}
                </p>
              </div>
              <AdminBadge tone={open ? "emerald" : "neutral"}>{open ? "Podés responder" : "Pasaron 24 h"}</AdminBadge>
            </div>

            <ul className="mt-4 space-y-2">
              {messages.map((m) => (
                <li key={m.id} className={m.direction === "out" ? "flex justify-end" : "flex justify-start"}>
                  <div className="max-w-[85%] rounded-lg px-3 py-2" style={{ backgroundColor: m.direction === "out" ? cmd.onPrimaryContainer : cmd.surfaceContainerLow }}>
                    <p className="whitespace-pre-wrap text-sm" style={{ color: cmd.onSurface }}>
                      {m.body}
                    </p>
                    <p className="mt-1 text-xs" style={{ color: cmd.outline }}>
                      {m.direction === "out" ? "Vos" : "Ellos"} · {formatDayMonthTime(m.created_at)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>

            {!detail.phone_e164 ? (
              <p className="mt-4 text-sm" style={{ color: cmd.outline }}>
                Esta persona no compartió su número: no se le puede responder desde acá.
              </p>
            ) : open ? (
              <ReplyForm conversationId={detail.id} />
            ) : (
              <p className="mt-4 text-sm" style={{ color: cmd.outline }}>
                WhatsApp solo permite responder con texto libre durante 24 horas desde su último mensaje. Cuando vuelva a escribir, se habilita.
              </p>
            )}
          </AdminCard>
        ) : (
          <p className="text-sm" style={{ color: cmd.outline }}>
            Elegí una conversación de la lista.
          </p>
        )
      }
    />
  );
}
