import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const mocks = vi.hoisted(() => ({ audit: vi.fn() }));
vi.mock("@/lib/audit", () => ({ createAuditLog: mocks.audit }));
vi.mock("@/lib/notifications/notifyAdminsSafe", () => ({ notifyAdminsSafe: async () => {} }));

import { createFamilyAccount, createStudentAccount } from "./accounts";
import { hashInviteToken, redeemInvitation, resolveInvitation } from "./invitations";

const token = "token_de_prueba_sin_datos_reales_123";
const invitation = { id: "inv", inviterUserId: "family", email: "kid@example.test" };
const input = { email: invitation.email, password: "dummy", birthDate: "2010-01-01", age: 16, isMinor: true, invitation, ip: null, userAgent: null };

function fakeAdmin(options: { noMember?: boolean; failLink?: boolean; failRedeem?: boolean } = {}) {
  const memory = createInMemorySupabase({
    preapertura_invitaciones: [{ id: "inv", inviter_user_id: "family", invitee_email: invitation.email, token_hash: hashInviteToken(token), expires_at: "2099-01-01T00:00:00Z", redeemed_at: null, redeemed_by_user_id: null }],
    family_members: options.noMember ? [] : [{ id: "member", user_id: "family" }],
  }, {
    ...(options.failLink ? { failInsert: { family_links: { code: "test", message: "fallo de prueba" } } } : {}),
    ...(options.failRedeem ? { failUpdate: { preapertura_invitaciones: { code: "network", message: "resultado incierto" } } } : {}),
  });
  const remove = vi.fn(async (): Promise<{ error: null | { code: string } }> => {
    // Modelo de la FK de 0080: ON DELETE SET NULL no modifica redeemed_at.
    memory.tables.preapertura_invitaciones[0].redeemed_by_user_id = null;
    return { error: null };
  });
  const admin = Object.assign(memory.client, { auth: { admin: {
    createUser: async () => ({ data: { user: { id: "student" } }, error: null }),
    deleteUser: remove,
  } } }) as SupabaseClient;
  return { admin, remove, tables: memory.tables };
}

beforeEach(() => { vi.clearAllMocks(); mocks.audit.mockResolvedValue(true); });

describe("registro de estudiante invitado", () => {
  it.each(["familiar ausente", "fallo al crear vínculo"])("mantiene disponible la invitación ante %s", async (condition) => {
    const { admin, remove } = fakeAdmin({ noMember: condition === "familiar ausente", failLink: condition === "fallo al crear vínculo" });
    expect((await createStudentAccount(admin, input)).ok).toBe(false);
    expect(remove).toHaveBeenCalledWith("student");
    expect((await resolveInvitation(admin, token)).ok).toBe(true);
  });

  it("canjea una vez tras crear el vínculo", async () => {
    const { admin, tables } = fakeAdmin();
    expect((await createStudentAccount(admin, input)).ok).toBe(true);
    expect(tables.family_links[0].status).toBe("active");
    expect(await resolveInvitation(admin, token)).toEqual({ ok: false, reason: "used" });
    expect(await redeemInvitation(admin, "inv", "other-student")).toBe(false);
  });

  it("un mayor invitado queda vinculado de inmediato (DR95)", async () => {
    const { admin, tables } = fakeAdmin();
    expect((await createStudentAccount(admin, { ...input, birthDate: "2000-01-01", age: 26, isMinor: false })).ok).toBe(true);
    expect(tables.family_links[0].status).toBe("active");
    expect(tables.family_links[0].approved_at).toBeTruthy();
  });

  it("una excepción de auditoría posterior al canje no borra la cuenta creada", async () => {
    mocks.audit.mockRejectedValueOnce(new Error("fallo de auditoría"));
    const { admin, remove } = fakeAdmin();
    expect((await createStudentAccount(admin, input)).ok).toBe(true);
    expect(remove).not.toHaveBeenCalled();
    expect(await resolveInvitation(admin, token)).toEqual({ ok: false, reason: "used" });
  });

  it("no borra el alta si la respuesta del canje es incierta", async () => {
    const { admin, remove } = fakeAdmin({ failRedeem: true });
    expect(await createStudentAccount(admin, input)).toEqual({ ok: false, reason: "invitation_uncertain", userId: "student" });
    expect(remove).not.toHaveBeenCalled();
    expect(mocks.audit).not.toHaveBeenCalled();
  });
});

describe("limpieza de un alta incompleta", () => {
  it.each(["estudiante", "familiar"])("informa si Supabase rechaza el borrado de %s", async (role) => {
    const { admin, remove } = fakeAdmin({ noMember: role === "estudiante" });
    remove.mockResolvedValueOnce({ error: { code: "delete_failed" } });
    if (role === "familiar") mocks.audit.mockRejectedValueOnce(new Error("falla previa"));
    const result = role === "estudiante"
      ? await createStudentAccount(admin, input)
      : await createFamilyAccount(admin, { email: "family@example.test", password: "dummy", inviteeEmail: "kid@example.test", ip: null, userAgent: null });
    expect(result).toEqual({ ok: false, reason: "cleanup_uncertain", userId: "student" });
    expect(remove).toHaveBeenCalledWith("student");
  });

  it.each(["estudiante", "familiar"])("informa si falla la conexión al borrar %s", async (role) => {
    const { admin, remove } = fakeAdmin({ noMember: role === "estudiante" });
    remove.mockRejectedValueOnce(new Error("network"));
    if (role === "familiar") mocks.audit.mockRejectedValueOnce(new Error("falla previa"));
    const result = role === "estudiante"
      ? await createStudentAccount(admin, input)
      : await createFamilyAccount(admin, { email: "family@example.test", password: "dummy", inviteeEmail: "kid@example.test", ip: null, userAgent: null });
    expect(result).toEqual({ ok: false, reason: "cleanup_uncertain", userId: "student" });
  });
});
