import type { SupabaseClient } from "@supabase/supabase-js";
import { afterAll, describe, expect, it, vi } from "vitest";
import { getSupabaseAdmin } from "@/lib/supabase/admin";
import { createFamilyAccount, createStudentAccount } from "@/lib/preapertura/accounts";
import { resolveInvitation } from "@/lib/preapertura/invitations";
import { sendEmail } from "@/lib/email/sendEmail";
import { WHATSAPP_CONSENT_LABEL, WHATSAPP_GUARDIAN_LABEL } from "@/lib/legal/clauses";
import { consentVersion } from "@/lib/legal/consentVersion";
import { afterContactSaved, loadChildAuthorization, loadContact, optOut, saveContact, sendWelcomeNotice, setGuardianAuthorization } from "@/lib/whatsapp/contacts";
import { pendingInvites } from "@/lib/whatsapp/inviteMails";

// Apagado por defecto; el caso de reintento lo enciende con un envío falso.
const meta = vi.hoisted(() => ({ config: null as object | null, send: vi.fn() }));

/** Integración contra `estured-dev` (necesita 0080 y 0120). Ningún mail ni WhatsApp sale de verdad. */
vi.mock("@/lib/email/sendEmail", () => ({ sendEmail: vi.fn(async () => true), isEmailProviderConfigured: () => false }));
vi.mock("@/lib/whatsapp/client", async (original) => ({
  ...(await original<typeof import("@/lib/whatsapp/client")>()),
  whatsappSendConfig: () => meta.config,
  sendWhatsApp: meta.send,
}));

const admin: SupabaseClient | null = getSupabaseAdmin();
const ready = admin ? !(await admin.from("whatsapp_contacts").select("user_id").limit(1)).error : false;
const created: string[] = [];
const stamp = `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
const emailOf = (tag: string) => `test-wa-${tag}-${stamp}@estured.test`;
const PASSWORD = `Tmp-${Math.random().toString(36).slice(2)}-Aa1!`;
const META = { ip: null, userAgent: "vitest" } as const;
const PHONE = `+54911${String(Date.now()).slice(-8)}`;

afterAll(async () => {
  if (!admin) return;
  for (const id of [...created].reverse()) await admin.auth.admin.deleteUser(id).catch(() => {});
});

async function student(tag: string) {
  const result = await createStudentAccount(admin!, { email: emailOf(tag), password: PASSWORD, birthDate: "2000-01-01", age: 26, isMinor: false, invitation: null, ...META });
  if (!result.ok) throw new Error(result.reason);
  created.push(result.userId);
  return result.userId;
}

describe.skipIf(!ready)("WhatsApp: permiso, baja, menor y mail a registros anteriores", () => {
  it("guarda número, fecha, texto y versión; la baja web lo corta", async () => {
    const id = await student("adulto");
    expect(await saveContact(admin!, id, PHONE, META)).toBe(true);
    const { data: row } = await admin!.from("whatsapp_contacts").select("phone_e164, consent_text, consent_version, consented_at").eq("user_id", id).single();
    expect(row).toMatchObject({ phone_e164: PHONE, consent_text: WHATSAPP_CONSENT_LABEL, consent_version: consentVersion("whatsapp_notices") });
    expect(row?.consented_at).toBeTruthy();
    const { data: consent } = await admin!.from("consents").select("version").eq("user_id", id).eq("consent_type", "whatsapp_notices").single();
    expect(consent?.version).toBe(consentVersion("whatsapp_notices"));
    expect(await optOut(admin!, [id], "web")).toBe(true);
    expect((await loadContact(admin!, id))?.opted_out_at).toBeTruthy();
  });

  it("menor: mail al familiar, autoriza y retira", async () => {
    const kidEmail = emailOf("hijo");
    const family = await createFamilyAccount(admin!, { email: emailOf("familiar"), password: PASSWORD, inviteeEmail: kidEmail, ...META });
    if (!family.ok) throw new Error(family.reason);
    created.push(family.userId);
    const resolved = await resolveInvitation(admin!, family.inviteToken);
    if (!resolved.ok) throw new Error(resolved.reason);
    const birth = `${new Date().getFullYear() - 16}-01-02`;
    const kid = await createStudentAccount(admin!, { email: kidEmail, password: PASSWORD, birthDate: birth, age: 16, isMinor: true, invitation: resolved.invitation, ...META });
    if (!kid.ok) throw new Error(kid.reason);
    created.push(kid.userId);

    await saveContact(admin!, kid.userId, PHONE, META);
    vi.mocked(sendEmail).mockClear();
    await afterContactSaved(admin!, kid.userId);
    expect(vi.mocked(sendEmail).mock.calls.map(([mail]) => mail.to)).toEqual([emailOf("familiar")]);
    expect(await loadChildAuthorization(admin!, family.userId)).toMatchObject({ studentUserId: kid.userId, authorized: false });

    expect(await setGuardianAuthorization(admin!, family.userId, true, META)).toBe(true);
    const { data: row } = await admin!.from("whatsapp_contacts").select("guardian_user_id, guardian_text, guardian_authorized_at").eq("user_id", kid.userId).single();
    expect(row).toMatchObject({ guardian_user_id: family.userId, guardian_text: WHATSAPP_GUARDIAN_LABEL });
    expect(row?.guardian_authorized_at).toBeTruthy();
    expect(await setGuardianAuthorization(admin!, family.userId, false, META)).toBe(true);
    expect((await loadContact(admin!, kid.userId))?.guardian_authorized_at).toBeNull();
  });

  it("un envío fallido no bloquea el número; uno enviado sí", async () => {
    const id = await student("reintento");
    await saveContact(admin!, id, `+54911${String(Date.now() + 1).slice(-8)}`, META);
    meta.config = {};
    vi.stubEnv("WHATSAPP_TEMPLATE_WELCOME", "hello_world");
    meta.send.mockResolvedValueOnce({ ok: false });
    expect(await sendWelcomeNotice(admin!, id)).toBe(false);
    const wamid = `test-wamid-${stamp}`;
    meta.send.mockResolvedValue({ ok: true, wamid, waId: null, waUserId: null });
    expect(await sendWelcomeNotice(admin!, id)).toBe(true);
    await admin!.from("whatsapp_messages").delete().eq("wamid", wamid);
    expect(await sendWelcomeNotice(admin!, id)).toBe(false);
    expect(meta.send).toHaveBeenCalledTimes(2);
    meta.config = null;
    vi.unstubAllEnvs();
  });

  it("el mail «Sumá tu WhatsApp» va solo a quien aceptó Términos anteriores al campo", async () => {
    const after = await student("nuevo");
    const before = await student("anterior");
    await admin!.from("consents").update({ version: "2026-11-29" }).eq("user_id", before).eq("consent_type", "terms");
    const draft = await student("borrador");
    await admin!.from("consents").update({ version: "v0.1-borrador-preapertura" }).eq("user_id", draft).eq("consent_type", "terms");
    const pending = await pendingInvites(admin!);
    expect(pending).toContain(draft);
    expect(pending).toContain(before);
    expect(pending).not.toContain(after);
  });
});
