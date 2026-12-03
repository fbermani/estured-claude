import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const notifications: Array<Record<string, unknown>> = [];
const mails: Array<{ to: string; subject: string; html: string }> = [];
vi.mock("@/lib/notifications/createNotification", () => ({
  createNotification: vi.fn(async (_a: unknown, entry: Record<string, unknown>) => {
    notifications.push(entry);
    return true;
  }),
}));
vi.mock("@/lib/email/sendEmail", () => ({
  sendEmail: vi.fn(async (m: { to: string; subject: string; html: string }) => {
    mails.push(m);
    return true;
  }),
}));
vi.mock("@/lib/security/mailQuota", () => ({ teamEventMailAllowed: vi.fn(async () => true) }));
vi.mock("@/lib/ops/record", () => ({ recordOpsEvent: vi.fn() }));

import { createNotification } from "@/lib/notifications/createNotification";
import { sendEmail } from "@/lib/email/sendEmail";
import { teamEventMailAllowed } from "@/lib/security/mailQuota";
import { recordOpsEvent } from "@/lib/ops/record";
import { notifyResidenceTermsChange, RESIDENCE_TERMS_NOTICE_ACTION } from "@/lib/jobs/notifyResidenceTermsChange";
import { LEGAL_DOCUMENTS } from "@/lib/legal/versions";
import { RESIDENCE_TERMS_SECTIONS } from "@/lib/legal/residenceTermsText";

const CURRENT = LEGAL_DOCUMENTS.residence_terms.version;
const user = (id: string, over: Record<string, unknown> = {}) => ({ id, email: `${id}@example.com`, is_active: true, is_blocked: false, ...over });
const owner = (userId: string, residenceId: string, over: Record<string, unknown> = {}) => ({
  user_id: userId,
  residence_id: residenceId,
  role: "owner",
  is_active: true,
  ...over,
});
const world = (extra: Record<string, Record<string, unknown>[]> = {}) => ({
  residence_users: [
    owner("u-1", "res-1"),
    owner("u-1", "res-2"),
    owner("u-2", "res-3"),
    { user_id: "u-staff", residence_id: "res-1", role: "staff", is_active: true },
  ],
  users: [user("u-1"), user("u-2"), user("u-staff")],
  consents: [
    { user_id: "u-1", consent_type: "residence_terms", version: "2026-11-27+sha256:aaaaaaaaaaaaaaaa" },
    { user_id: "u-2", consent_type: "residence_terms", version: "2026-11-27+sha256:aaaaaaaaaaaaaaaa" },
  ],
  audit_logs: [],
  ...extra,
});

beforeEach(() => {
  notifications.length = 0;
  mails.length = 0;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("notifyResidenceTermsChange: aviso Q10 del cambio de condiciones (DR80 (n))", () => {
  it("avisa una vez a cada dueño, aunque tenga varias residencias, y nunca al staff", async () => {
    const admin = createInMemorySupabase(world()).client as unknown as SupabaseClient;
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(2);
    expect(notifications.map((n) => n.userId).sort()).toEqual(["u-1", "u-2"]);
    expect(mails.map((m) => m.to).sort()).toEqual(["u-1@example.com", "u-2@example.com"]);
    expect(notifications[0]).toMatchObject({ relatedEntityType: "residence_terms", category: "deadlines" });
  });

  it("una segunda corrida no repite el aviso (marca en audit_logs por dueño y versión)", async () => {
    const { client, tables } = createInMemorySupabase(world());
    const admin = client as unknown as SupabaseClient;
    await notifyResidenceTermsChange(admin);
    await notifyResidenceTermsChange(admin);
    expect(notifications).toHaveLength(2);
    expect(tables.audit_logs.filter((l) => l.action === RESIDENCE_TERMS_NOTICE_ACTION)).toHaveLength(2);
    expect(tables.audit_logs[0]).toMatchObject({ entity_type: "users", new_value: { version: CURRENT } });
  });

  it("no avisa a quien ya aceptó esta versión al registrarse", async () => {
    const admin = createInMemorySupabase(
      world({ consents: [{ user_id: "u-2", consent_type: "residence_terms", version: `${CURRENT}+sha256:bbbbbbbbbbbbbbbb` }] }),
    ).client as unknown as SupabaseClient;
    await notifyResidenceTermsChange(admin);
    expect(notifications.map((n) => n.userId)).toEqual(["u-1"]);
  });

  it("avisa también al dueño sin consentimiento guardado (residencias anteriores a LEG-013)", async () => {
    const admin = createInMemorySupabase(world({ consents: [] })).client as unknown as SupabaseClient;
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(2);
  });

  it("un aviso de una versión anterior no impide el de la versión nueva", async () => {
    const admin = createInMemorySupabase(
      world({
        audit_logs: [{ action: RESIDENCE_TERMS_NOTICE_ACTION, entity_type: "users", entity_id: "u-1", new_value: { version: "2026-11-27" } }],
      }),
    ).client as unknown as SupabaseClient;
    await notifyResidenceTermsChange(admin);
    expect(notifications.map((n) => n.userId).sort()).toEqual(["u-1", "u-2"]);
  });

  it("no avisa a cuentas bloqueadas ni inactivas", async () => {
    const admin = createInMemorySupabase(
      world({ users: [user("u-1", { is_blocked: true }), user("u-2", { is_active: false })] }),
    ).client as unknown as SupabaseClient;
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(0);
    expect(mails).toHaveLength(0);
  });

  it("el mail no lleva nombres, montos ni revocaciones, y enlaza el texto publicado con la fecha de vigencia", async () => {
    const admin = createInMemorySupabase(world()).client as unknown as SupabaseClient;
    await notifyResidenceTermsChange(admin);
    const html = mails[0].html;
    expect(html).toContain("/terms/residencias");
    expect(html).toContain(LEGAL_DOCUMENTS.residence_terms.effectiveForExistingLabel);
    expect(html).not.toMatch(/revoca|\$|USD|ARS/i);
  });
});

describe("notifyResidenceTermsChange: entrega y marcas (migración 0118)", () => {
  const one = (extra: Record<string, Record<string, unknown>[]> = {}) =>
    world({ residence_users: [owner("u-1", "res-1")], consents: [], residence_terms_notice_marks: [], ...extra });

  it("dos corridas solapadas no duplican el aviso", async () => {
    const admin = createInMemorySupabase(one()).client as unknown as SupabaseClient;
    await Promise.all([notifyResidenceTermsChange(admin), notifyResidenceTermsChange(admin)]);
    expect(notifications).toHaveLength(1);
    expect(mails).toHaveLength(1);
  });

  it("solapadas: la auditoría queda una sola vez, tras la corrida siguiente", async () => {
    const { client, tables } = createInMemorySupabase(one());
    const admin = client as unknown as SupabaseClient;
    await Promise.all([notifyResidenceTermsChange(admin), notifyResidenceTermsChange(admin)]);
    await notifyResidenceTermsChange(admin);
    expect(tables.audit_logs).toHaveLength(1);
  });

  it.each(["XX000", "23505"])("si el reclamo del mail falla (%s), no audita y la corrida siguiente lo envía", async (code) => {
    const { client, tables } = createInMemorySupabase(one());
    const from = client.from.bind(client);
    let fail = true;
    (client as unknown as { from: unknown }).from = (t: string) => {
      const q = from(t) as unknown as { insert: (p: Record<string, unknown>) => unknown };
      const insert = q.insert.bind(q);
      q.insert = (p) => {
        if (t === "residence_terms_notice_marks" && p.channel === "mail" && fail) {
          fail = false;
          return Promise.resolve({ error: { code, message: "boom" } });
        }
        return insert(p);
      };
      return q;
    };
    const admin = client as unknown as SupabaseClient;
    await notifyResidenceTermsChange(admin);
    expect(tables.audit_logs).toHaveLength(0);
    expect(mails).toHaveLength(0);
    await notifyResidenceTermsChange(admin);
    expect(mails).toHaveLength(1);
    expect(notifications).toHaveLength(1);
    expect(tables.audit_logs).toHaveLength(1);
  });

  it("si el aviso en la app no se guarda, libera la marca y reintenta solo ese canal", async () => {
    vi.mocked(createNotification).mockResolvedValueOnce(false);
    const { client, tables } = createInMemorySupabase(one());
    const admin = client as unknown as SupabaseClient;
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(0);
    expect(tables.residence_terms_notice_marks.map((m) => m.channel)).toEqual(["mail"]);
    expect(tables.audit_logs).toHaveLength(0);
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(1);
    expect(notifications).toHaveLength(1);
    expect(mails).toHaveLength(1);
  });

  it.each([
    ["el proveedor rechaza el mail", () => vi.mocked(sendEmail).mockResolvedValueOnce(false)],
    ["no hay cupo de mail", () => vi.mocked(teamEventMailAllowed).mockResolvedValueOnce(false)],
  ])("si %s, libera la marca, lo registra y reintenta sin repetir el aviso en la app", async (_label, fail) => {
    vi.mocked(recordOpsEvent).mockClear();
    fail();
    const { client, tables } = createInMemorySupabase(one());
    const admin = client as unknown as SupabaseClient;
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(0);
    expect(tables.residence_terms_notice_marks.map((m) => m.channel)).toEqual(["app"]);
    expect(recordOpsEvent).toHaveBeenCalledWith(expect.objectContaining({ flow: "mail", code: "terms_notice_not_sent" }));
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(1);
    expect(notifications).toHaveLength(1);
    expect(mails).toHaveLength(1);
  });

  it("sin la tabla de marcas no avisa", async () => {
    const admin = createInMemorySupabase(one(), { missingTables: ["residence_terms_notice_marks"] }).client as unknown as SupabaseClient;
    expect((await notifyResidenceTermsChange(admin)).notifiedCount).toBe(0);
    expect(notifications).toHaveLength(0);
  });

  it("si falla la lectura de usuarios, no marca ni avisa", async () => {
    const { client, tables } = createInMemorySupabase(one(), { missingTables: ["users"] });
    expect((await notifyResidenceTermsChange(client as unknown as SupabaseClient)).notifiedCount).toBe(0);
    expect(tables.residence_terms_notice_marks).toHaveLength(0);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining("users query failed"), expect.anything(), expect.anything());
  });

  it("trocea los .in() en tandas de 100", async () => {
    const ids = Array.from({ length: 230 }, (_, i) => `o-${i}`);
    const { client } = createInMemorySupabase(one({ residence_users: ids.map((id) => owner(id, `r-${id}`)), users: ids.map((id) => user(id)) }));
    const sizes: number[] = [];
    const from = client.from.bind(client);
    (client as unknown as { from: unknown }).from = (t: string) => {
      const q = from(t) as unknown as { in: (c: string, v: unknown[]) => unknown };
      const original = q.in.bind(q);
      q.in = (c, v) => {
        sizes.push(v.length);
        return original(c, v);
      };
      return q;
    };
    expect((await notifyResidenceTermsChange(client as unknown as SupabaseClient)).notifiedCount).toBe(230);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(100);
  });
});

describe("Condiciones para residencias, versión DR80 (n)", () => {
  const text = JSON.stringify(RESIDENCE_TERMS_SECTIONS);

  it("la sección nueva remite a «Suspensión y baja» con el número correcto", () => {
    const suspension = RESIDENCE_TERMS_SECTIONS.find((s) => s.title.endsWith("Suspensión y baja"));
    expect(suspension?.title.startsWith("12.")).toBe(true);
    expect(text).toContain("puede aplicar la sección 12");
  });

  it("no menciona revocaciones, umbrales de la señal ni promete disponibilidad", () => {
    expect(text).not.toMatch(/revoca|50 ?%|90 días|garantiz|mediaci/i);
  });

  it("dice desde cuándo rige para las residencias ya registradas", () => {
    expect(text).toContain(LEGAL_DOCUMENTS.residence_terms.effectiveForExistingLabel);
    expect(LEGAL_DOCUMENTS.residence_terms.effectiveForExisting > CURRENT).toBe(true);
  });
});
