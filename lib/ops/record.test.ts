import { afterEach, describe, expect, it, vi } from "vitest";

const rpc = vi.hoisted(() => vi.fn());
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({ rpc }) }));

import { underDailyCap } from "./record";

describe("tope diario de errores", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it("reserva el cupo con una sola operación atómica", async () => {
    vi.stubEnv("VITEST", "");
    rpc.mockResolvedValueOnce({ data: true, error: null });
    expect(await underDailyCap("client_error", 300)).toBe(true);
    expect(rpc).toHaveBeenCalledOnce();
    expect(rpc).toHaveBeenCalledWith("ops_consume_event_quota", {
      p_day: expect.stringMatching(/^\d{4}-\d{2}-\d{2}$/), p_kind: "client_error", p_cap: 300,
    });
  });

  it("no registra si el cupo se agotó o si la base devuelve error", async () => {
    vi.stubEnv("VITEST", "");
    rpc.mockResolvedValueOnce({ data: false, error: null });
    rpc.mockResolvedValueOnce({ data: null, error: { code: "missing" } });
    expect(await underDailyCap("client_error", 300)).toBe(false);
    expect(await underDailyCap("client_error", 300)).toBe(false);
  });
});
