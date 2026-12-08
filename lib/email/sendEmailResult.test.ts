import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ send: vi.fn(), bumpCounter: vi.fn(), recordOpsEvent: vi.fn() }));
vi.mock("resend", () => ({ Resend: class { emails = { send: mocks.send }; } }));
vi.mock("@/lib/ops/record", () => ({ bumpCounter: mocks.bumpCounter, recordOpsEvent: mocks.recordOpsEvent }));

import { sendEmail, sendEmailResult } from "./sendEmail";

const mail = { to: "student@example.test", subject: "Prueba", html: "<p>Prueba</p>" };

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("RESEND_API_KEY", "test-only-key");
});

describe("resultado del proveedor de mail", () => {
  it("distingue confirmación, rechazo y respuesta incierta", async () => {
    mocks.send.mockResolvedValueOnce({ error: null });
    expect(await sendEmailResult(mail)).toBe("accepted");
    mocks.send.mockResolvedValueOnce({ error: { name: "rate_limit_exceeded", message: "limit", statusCode: 429 } });
    expect(await sendEmailResult(mail)).toBe("rejected");
    for (const statusCode of [null, 408, 409, 500, 503]) {
      mocks.send.mockResolvedValueOnce({ error: { name: "application_error", message: "provider error", statusCode } });
      expect(await sendEmailResult(mail)).toBe("uncertain");
    }
    expect(mocks.bumpCounter).toHaveBeenCalledWith("email", "sent");
    expect(mocks.bumpCounter).toHaveBeenCalledWith("email", "failed");
  });

  it("trata una excepción como incierta y mantiene la API booleana compatible", async () => {
    mocks.send.mockRejectedValueOnce(new Error("network"));
    expect(await sendEmailResult(mail)).toBe("uncertain");
    mocks.send.mockResolvedValueOnce({ error: { name: "application_error", message: "network", statusCode: null } });
    expect(await sendEmail(mail)).toBe(false);
    mocks.send.mockResolvedValueOnce({ error: null });
    expect(await sendEmail(mail)).toBe(true);
  });

  it("rechaza destinatarios inválidos sin llamar al proveedor", async () => {
    expect(await sendEmailResult({ ...mail, to: "bad@example.test,other@example.test" })).toBe("rejected");
    expect(mocks.send).not.toHaveBeenCalled();
  });
});
