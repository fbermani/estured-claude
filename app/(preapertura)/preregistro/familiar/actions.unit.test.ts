import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  send: vi.fn(), remove: vi.fn(), signIn: vi.fn(), create: vi.fn(), trackFailure: vi.fn(),
  captcha: vi.fn(), signupAllowed: vi.fn(), inviteAllowed: vi.fn(),
}));

vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": "203.0.113.1" }) }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({ auth: { admin: { deleteUser: mocks.remove } } }) }));
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServer: async () => ({ auth: { signInWithPassword: mocks.signIn } }) }));
vi.mock("@/lib/attribution/server", () => ({ readAttribution: async () => null }));
vi.mock("@/lib/preapertura/flag", () => ({ isPreaperturaOn: () => true }));
vi.mock("@/lib/preapertura/devAccounts", () => ({ devAutoAccountsEnabled: () => false, devCredentials: vi.fn() }));
vi.mock("@/lib/preapertura/accounts", () => ({ createFamilyAccount: mocks.create, clientIpOf: () => null }));
vi.mock("@/lib/email/sendEmail", () => ({ isEmailProviderConfigured: () => true, sendEmail: async () => true, sendEmailResult: mocks.send }));
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({ notifyAdminsSafe: async () => {} }));
vi.mock("@/lib/ops/record", () => ({ trackFailure: mocks.trackFailure, trackSubmit: vi.fn() }));
vi.mock("@/lib/preapertura/throttle", () => ({
  PREAPERTURA_TOO_MANY_ATTEMPTS: "Demasiados intentos",
  signupAllowed: mocks.signupAllowed,
  familyInviteMailAllowed: mocks.inviteAllowed,
}));
vi.mock("@/lib/security/turnstile", () => ({ TURNSTILE_ERROR_MESSAGE: "captcha", verifyTurnstile: mocks.captcha }));
vi.mock("@/lib/whatsapp/contacts", () => ({ saveContact: vi.fn(), afterContactSaved: vi.fn() }));
vi.mock("@/lib/whatsapp/phone", () => ({ readPhoneChoice: () => ({ ok: true, e164: null }) }));

import { registerFamilyInvite } from "./actions";

function form(): FormData {
  const value = new FormData();
  for (const [key, data] of Object.entries({ email: "familiar@example.test", student_email: "estudiante@example.test", password: "Testing-1234!", accept_terms: "on", accept_adult: "on" })) value.set(key, data);
  return value;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "production");
  mocks.create.mockResolvedValue({ ok: true, userId: "user-test", inviteToken: "secret-invite-token" });
  mocks.send.mockResolvedValue("accepted");
  mocks.remove.mockResolvedValue({ error: null });
  mocks.signIn.mockResolvedValue({ error: null });
  mocks.captcha.mockResolvedValue(true);
  mocks.signupAllowed.mockResolvedValue(true);
  mocks.inviteAllowed.mockResolvedValue(true);
});

describe("alta familiar: fallos y protecciones", () => {
  it("no crea la cuenta si falla el captcha o el límite de intentos", async () => {
    mocks.captcha.mockResolvedValueOnce(false);
    expect((await registerFamilyInvite({ status: "idle" }, form())).status).toBe("error");
    expect(mocks.create).not.toHaveBeenCalled();
    mocks.signupAllowed.mockResolvedValueOnce(false);
    expect((await registerFamilyInvite({ status: "idle" }, form())).status).toBe("error");
    expect(mocks.create).not.toHaveBeenCalled();
  });

  it("avisa a Soporte cuando no se pudo limpiar la cuenta incompleta", async () => {
    mocks.create.mockResolvedValueOnce({ ok: false, reason: "cleanup_uncertain", userId: "user-test" });
    const result = await registerFamilyInvite({ status: "idle" }, form());
    expect(result.code).toBe("invite_unconfirmed");
    expect(result.message).toContain("antes de volver a intentarlo");
    expect(mocks.trackFailure).toHaveBeenCalledWith("familiar", "cuenta_cleanup_uncertain", expect.objectContaining({ userId: undefined, detail: { auth_user_id: "user-test" } }));
    expect(mocks.send).not.toHaveBeenCalled();
  });

  it("sin envío confirmado, si se borró la cuenta, permite reintentar", async () => {
    mocks.send.mockResolvedValueOnce("rejected");
    const result = await registerFamilyInvite({ status: "idle" }, form());
    expect(result.status).toBe("error");
    expect(result.message).toContain("probá más tarde");
    expect(mocks.remove).toHaveBeenCalledWith("user-test");
    expect(mocks.trackFailure).toHaveBeenCalledWith("familiar", "invitacion_no_enviada_alta_deshecha", expect.any(Object));
  });

  it.each(["error devuelto", "excepción"])("si falla la eliminación (%s), solicita revisión y registra el problema", async (mode) => {
    mocks.send.mockResolvedValueOnce("rejected");
    if (mode === "error devuelto") mocks.remove.mockResolvedValueOnce({ error: { message: "failed" } });
    else mocks.remove.mockRejectedValueOnce(new Error("failed"));
    const result = await registerFamilyInvite({ status: "idle" }, form());
    expect(result.code).toBe("invite_unconfirmed");
    expect(result.message).toContain("antes de volver a intentarlo");
    expect(mocks.trackFailure).toHaveBeenCalledWith("familiar", "invitacion_no_enviada_rollback_fallido", expect.objectContaining({ detail: expect.objectContaining({ auth_user_id: "user-test" }) }));
  });

  it.each(["resultado incierto", "excepción"])("si se pierde la respuesta del proveedor (%s), conserva la invitación", async (mode) => {
    if (mode === "resultado incierto") mocks.send.mockResolvedValueOnce("uncertain");
    else mocks.send.mockRejectedValueOnce(new Error("connection lost"));
    const result = await registerFamilyInvite({ status: "idle" }, form());
    expect(result.code).toBe("invite_unconfirmed");
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("secret-invite-token");
    expect(mocks.trackFailure).toHaveBeenCalledWith("familiar", "invitacion_envio_incierto", expect.objectContaining({ userId: "user-test" }));
  });

  it.each(["error devuelto", "excepción"])("si falla el inicio de sesión (%s), conserva el alta y dirige al ingreso", async (mode) => {
    if (mode === "error devuelto") mocks.signIn.mockResolvedValueOnce({ error: { message: "failed" } });
    else mocks.signIn.mockRejectedValueOnce(new Error("failed"));
    const result = await registerFamilyInvite({ status: "idle" }, form());
    expect(result.status).toBe("success");
    expect(result.redirectTo).toBe("/login");
    expect(mocks.remove).not.toHaveBeenCalled();
    expect(JSON.stringify(result)).not.toContain("secret-invite-token");
    expect(mocks.trackFailure).toHaveBeenCalledWith("familiar", "inicio_sesion", expect.objectContaining({ userId: "user-test" }));
  });

  it("con envío y sesión correctos continúa al registro sin exponer el token", async () => {
    const result = await registerFamilyInvite({ status: "idle" }, form());
    expect(result).toMatchObject({ status: "success", redirectTo: "/preregistro/listo" });
    expect(JSON.stringify(result)).not.toContain("secret-invite-token");
    expect(mocks.send.mock.calls[0][0].to).toBe("estudiante@example.test");
  });
});
