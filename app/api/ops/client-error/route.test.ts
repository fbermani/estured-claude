import { beforeEach, describe, expect, it, vi } from "vitest";

const ops = vi.hoisted(() => ({
  bumpCounter: vi.fn(),
  recordOpsEventNow: vi.fn(),
  seenRecently: vi.fn(() => false),
  underDailyCap: vi.fn(async () => true),
}));

vi.mock("@/lib/ops/record", () => ops);

import { POST } from "./route";

function request(body: Record<string, unknown>): Request {
  return new Request("https://estured.test/api/ops/client-error", {
    method: "POST",
    headers: { "user-agent": "Mozilla/5.0 Instagram", "sec-fetch-site": "same-origin" },
    body: JSON.stringify(body),
  });
}

describe("errores de navegador", () => {
  beforeEach(() => vi.clearAllMocks());

  it("cuenta por separado el error confirmado del navegador interno de Meta", async () => {
    const response = await POST(request({
      message: "Error invoking postMessage: Java object is gone",
      source: "iabjs://navigation_performance_logger_android:1",
      stack: "Error: Error invoking postMessage: Java object is gone\n at iabjs://navigation_performance_logger_android:1:1",
      path: "/preregistro",
    }));
    expect(response.status).toBe(204);
    expect(ops.bumpCounter).toHaveBeenCalledWith("ignored", "meta_iab_postmessage");
    expect(ops.underDailyCap).toHaveBeenCalledWith("meta_iab_postmessage", 300);
    expect(ops.recordOpsEventNow).not.toHaveBeenCalled();
  });

  it("conserva errores sin origen conocido o con otro mensaje", async () => {
    await POST(request({ message: "Script error.", path: "/preregistro" }));
    await POST(request({ message: "Error invoking postMessage: Java object is gone", source: "https://estured.test/app.js", path: "/" }));
    await POST(request({ message: "Otro error", source: "iabjs://navigation_performance_logger_android:1", path: "/" }));
    expect(ops.recordOpsEventNow).toHaveBeenCalledTimes(3);
    expect(ops.bumpCounter).not.toHaveBeenCalled();
  });

  it("no guarda ni cuenta el error de Meta cuando se agotó su cupo", async () => {
    ops.underDailyCap.mockResolvedValueOnce(false);
    await POST(request({ message: "Error invoking postMessage: Java object is gone", source: "iabjs://navigation_performance_logger_android:1" }));
    expect(ops.bumpCounter).not.toHaveBeenCalled();
    expect(ops.recordOpsEventNow).not.toHaveBeenCalled();
  });
});
