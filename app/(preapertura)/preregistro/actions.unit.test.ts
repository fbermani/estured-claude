import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ create: vi.fn(), signIn: vi.fn(), trackFailure: vi.fn(), resolveInvitation: vi.fn() }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ "x-real-ip": "203.0.113.1" }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn(), unstable_cache: (fn: unknown) => fn }));
vi.mock("@/lib/supabase/admin", () => ({ getSupabaseAdmin: () => ({ from: () => ({ select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: null }) }) }) }) }) }));
vi.mock("@/lib/supabase/server", () => ({ getSupabaseServer: async () => ({ auth: { signInWithPassword: mocks.signIn } }) }));
vi.mock("@/lib/attribution/server", () => ({ readAttribution: async () => null }));
vi.mock("@/lib/preapertura/flag", () => ({ isPreaperturaOn: () => true }));
vi.mock("@/lib/preapertura/devAccounts", () => ({ devAutoAccountsEnabled: () => false, devCredentials: vi.fn(), DEV_BIRTH_DATE: "2000-01-01" }));
vi.mock("@/lib/preapertura/accounts", () => ({ createStudentAccount: mocks.create, clientIpOf: () => null, PREAPERTURA_CONSENT_VERSION: "test" }));
vi.mock("@/lib/preapertura/invitations", async (original) => ({ ...(await original<typeof import("@/lib/preapertura/invitations")>()), resolveInvitation: mocks.resolveInvitation }));
vi.mock("@/lib/email/sendEmail", () => ({ sendEmail: async () => true }));
vi.mock("@/lib/ops/record", () => ({ trackFailure: mocks.trackFailure, trackSubmit: vi.fn() }));
vi.mock("@/lib/preapertura/throttle", () => ({ PREAPERTURA_TOO_MANY_ATTEMPTS: "límite", signupAllowed: async () => true, profileSaveAllowed: async () => true }));
vi.mock("@/lib/security/turnstile", () => ({ TURNSTILE_ERROR_MESSAGE: "captcha", verifyTurnstile: async () => true }));
vi.mock("@/lib/whatsapp/contacts", () => ({ saveContact: vi.fn(), afterContactSaved: vi.fn() }));
vi.mock("@/lib/whatsapp/phone", () => ({ readPhoneChoice: () => ({ ok: true, e164: null }) }));

import { registerStudentStep1 } from "./actions";

function form(invited = false): FormData {
  const data = new FormData();
  for (const [key, value] of Object.entries({ email: "student@example.test", password: "Testing-1234!", birth_date: "2000-01-01", accept_terms: "on", ...(invited ? { invitacion: "token-test" } : {}) })) data.set(key, value);
  return data;
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("NODE_ENV", "production");
  mocks.create.mockResolvedValue({ ok: true, userId: "student-test" });
  mocks.signIn.mockResolvedValue({ error: null });
  mocks.resolveInvitation.mockResolvedValue({ ok: true, invitation: { id: "invite", inviterUserId: "family", email: "student@example.test" } });
});

describe("alta de estudiante: recuperación de fallos", () => {
  it.each(["error devuelto", "excepción"])("si falla la sesión (%s), conserva el alta y dirige a ingreso", async (mode) => {
    if (mode === "error devuelto") mocks.signIn.mockResolvedValueOnce({ error: { message: "failed" } });
    else mocks.signIn.mockRejectedValueOnce(new Error("failed"));
    const result = await registerStudentStep1({ status: "idle" }, form());
    expect(result).toMatchObject({ status: "success", redirectTo: "/login" });
    expect(mocks.trackFailure).toHaveBeenCalledWith("estudiante", "inicio_sesion", expect.objectContaining({ userId: "student-test" }));
  });

  it("deriva a Soporte si no se pudo confirmar el canje y registra la cuenta para revisión", async () => {
    mocks.create.mockResolvedValueOnce({ ok: false, reason: "invitation_uncertain", userId: "student-test" });
    const result = await registerStudentStep1({ status: "idle" }, form(true));
    expect(result.status).toBe("error");
    expect(result.message).toContain("antes de volver a intentarlo");
    expect(mocks.trackFailure).toHaveBeenCalledWith("estudiante", "cuenta_invitation_uncertain", expect.objectContaining({ userId: "student-test" }));
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("deriva a Soporte si no se pudo limpiar el alta incompleta", async () => {
    mocks.create.mockResolvedValueOnce({ ok: false, reason: "cleanup_uncertain", userId: "student-test" });
    const result = await registerStudentStep1({ status: "idle" }, form());
    expect(result.status).toBe("error");
    expect(result.message).toContain("antes de volver a intentarlo");
    expect(mocks.trackFailure).toHaveBeenCalledWith("estudiante", "cuenta_cleanup_uncertain", expect.objectContaining({ userId: undefined, detail: expect.objectContaining({ auth_user_id: "student-test" }) }));
  });
});
