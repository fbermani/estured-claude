import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const send = vi.fn(async () => ({ ok: true }));
const optOut = vi.fn(async () => true);
const limit = vi.fn(async () => ({ ok: true }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/whatsapp/client", () => ({ sendWhatsApp: send }));
vi.mock("@/lib/whatsapp/contacts", () => ({ optOut }));
vi.mock("@/lib/security/rateLimit", () => ({ consumeRateLimit: limit, hashRateLimitKey: (key: string) => `hash:${key}` }));
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({ notifyAdminsSafe: vi.fn() }));
const recordIncoming = vi.fn(async () => "c1");
vi.mock("@/lib/whatsapp/inbox", () => ({ recordIncoming }));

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

describe("webhook: fallo del aviso de bienvenida", () => {
  const failed = (id: string) => ({ entry: [{ changes: [{ field: "messages", value: { statuses: [{ id, status: "failed", errors: [{ code: 131042 }] }] } }] }] });
  function fakeAdmin(message: { user_id: string | null; kind: string | null } | null) {
    const deleted: Record<string, string>[] = [];
    const client = {
      from: (table: string) => {
        if (table === "rate_limit_hits") {
          const filters: Record<string, string> = {};
          const chain = {
            eq: (col: string, value: string) => {
              filters[col] = value;
              if (Object.keys(filters).length === 2) deleted.push({ ...filters });
              return chain;
            },
            then: (resolve: (v: { error: null }) => void) => resolve({ error: null }),
          };
          return { delete: () => chain };
        }
        const data = table === "whatsapp_messages" ? message : { phone_e164: "+5491112345678" };
        return {
          upsert: async () => ({ error: null }),
          update: () => ({ eq: () => ({ in: async () => ({ error: null }) }) }),
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data, error: null }) }) }),
        };
      },
    } as unknown as SupabaseClient;
    return { client, deleted };
  }
  it("libera el límite por número cuando Meta marca failed", async () => {
    const { client, deleted } = fakeAdmin({ user_id: "u1", kind: "welcome" });
    await handleWebhook(client, failed("wamid.a"));
    expect(deleted).toEqual([{ bucket: "wa_welcome_phone", key_hash: "hash:+5491112345678" }]);
  });
  it("no libera nada si el mensaje no es una bienvenida", async () => {
    const { client, deleted } = fakeAdmin({ user_id: "u1", kind: "other" });
    await handleWebhook(client, failed("wamid.b"));
    expect(deleted).toEqual([]);
  });
});
