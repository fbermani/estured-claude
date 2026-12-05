import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn(async () => ({ ok: true }));
const optOut = vi.fn(async () => true);
const limit = vi.fn(async () => ({ ok: true }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/whatsapp/client", () => ({ sendWhatsApp: send }));
vi.mock("@/lib/whatsapp/contacts", () => ({ optOut }));
vi.mock("@/lib/security/rateLimit", () => ({ consumeRateLimit: limit }));
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({ notifyAdminsSafe: vi.fn() }));

const { handleWebhook, OPT_OUT_REPLY } = await import("./webhook");

const admin = {
  from: () => ({ select: () => ({ eq: async () => ({ data: [{ user_id: "u1" }], error: null }) }) }),
} as unknown as SupabaseClient;
const incoming = (body: string) => ({ entry: [{ changes: [{ field: "messages", value: { messages: [{ id: "wamid.in", from: "5491123456789", text: { body } }] } }] }] });

beforeEach(() => vi.clearAllMocks());

describe("webhook: baja", () => {
  it("aplica BAJA y confirma", async () => {
    await handleWebhook(admin, incoming("Baja"));
    expect(optOut).toHaveBeenCalledWith(admin, ["u1"], "whatsapp");
    expect(send).toHaveBeenCalledWith("+5491123456789", { type: "text", text: { body: OPT_OUT_REPLY } });
  });
  it("si la baja falla, no marca el mensaje como atendido", async () => {
    optOut.mockResolvedValueOnce(false);
    await expect(handleWebhook(admin, incoming("BAJA"))).rejects.toThrow("whatsapp_opt_out");
    expect(limit).not.toHaveBeenCalled();
  });
  it("un reintento de Meta no repite la respuesta", async () => {
    limit.mockResolvedValueOnce({ ok: false });
    await handleWebhook(admin, incoming("hola"));
    expect(send).not.toHaveBeenCalled();
  });
});
