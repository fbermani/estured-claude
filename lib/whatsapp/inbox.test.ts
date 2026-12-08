import type { SupabaseClient } from "@supabase/supabase-js";
import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/whatsapp/client", () => ({ sendWhatsApp: vi.fn() }));
const { isWindowOpen, sendReply, MAX_REPLY_LENGTH } = await import("./inbox");

const NOW = Date.parse("2026-12-08T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW - h * 3_600_000).toISOString();

describe("isWindowOpen", () => {
  it("abre dentro de 24 h", () => expect(isWindowOpen(hoursAgo(23), NOW)).toBe(true));
  it("cierra a las 24 h", () => expect(isWindowOpen(hoursAgo(24), NOW)).toBe(false));
  it("cierra sin mensajes entrantes", () => expect(isWindowOpen(null, NOW)).toBe(false));
});

function adminWith(conversation: unknown) {
  const insert = vi.fn(async () => ({ error: null }));
  const update = vi.fn(() => ({ eq: async () => ({ error: null }) }));
  const client = {
    from: (table: string) =>
      table === "whatsapp_conversations"
        ? { select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: conversation }) }) }), update }
        : { insert },
  } as unknown as SupabaseClient;
  return { client, insert };
}

describe("sendReply", () => {
  const send = vi.fn(async () => ({ ok: true as const, wamid: "wamid.out", waId: null, waUserId: null }));

  it("rechaza vacío y largo", async () => {
    const { client } = adminWith(null);
    expect((await sendReply(client, { conversationId: "c", body: "  ", adminUserId: "a" }, send)).ok).toBe(false);
    expect((await sendReply(client, { conversationId: "c", body: "x".repeat(MAX_REPLY_LENGTH + 1), adminUserId: "a" }, send)).ok).toBe(false);
  });
  it("no envía fuera de la ventana de 24 h", async () => {
    const { client } = adminWith({ id: "c", phone_e164: "+5491123456789", last_inbound_at: hoursAgo(30) });
    const result = await sendReply(client, { conversationId: "c", body: "hola", adminUserId: "a" }, send);
    expect(result.ok).toBe(false);
    expect(send).not.toHaveBeenCalled();
  });
  it("no envía sin teléfono", async () => {
    const { client } = adminWith({ id: "c", phone_e164: null, last_inbound_at: hoursAgo(1) });
    expect((await sendReply(client, { conversationId: "c", body: "hola", adminUserId: "a" }, send)).ok).toBe(false);
  });
  it("envía y guarda el saliente dentro de la ventana", async () => {
    const { client, insert } = adminWith({ id: "c", phone_e164: "+5491123456789", last_inbound_at: new Date().toISOString() });
    const result = await sendReply(client, { conversationId: "c", body: " hola ", adminUserId: "a" }, send);
    expect(result).toEqual({ ok: true });
    expect(send).toHaveBeenCalledWith("+5491123456789", { type: "text", text: { body: "hola" } });
    expect(insert).toHaveBeenCalled();
  });
});
