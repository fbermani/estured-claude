import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";

const notifications: Array<Record<string, unknown>> = [];
const mails: Array<{ to: string; subject: string; html: string }> = [];
let failMail = false;
let mailQuota = true;
vi.mock("@/lib/notifications/createNotification", () => ({
  createNotification: vi.fn(async (_a: unknown, e: Record<string, unknown>) => {
    notifications.push(e);
  }),
}));
vi.mock("@/lib/email/sendEmail", () => ({
  sendEmail: vi.fn(async (m: { to: string; subject: string; html: string }) => {
    if (failMail) throw new Error("mail caído");
    mails.push(m);
    return true;
  }),
}));
vi.mock("@/lib/security/mailQuota", () => ({ teamEventMailAllowed: vi.fn(async () => mailQuota) }));
vi.mock("@/lib/audit", () => ({ createAuditLog: vi.fn(async () => undefined) }));
vi.mock("@/lib/residences/privateDetails", () => ({ saveResidencePrivateDetails: vi.fn(async () => null) }));

import { setQualityVisibilityByAdmin } from "@/lib/residences/setQualityVisibilityByAdmin";

const world = () =>
  createInMemorySupabase({
    residences: [{ id: "res-1", name: "Casa Norte" }],
    residence_users: [
      { user_id: "u-owner", residence_id: "res-1", role: "owner", is_active: true },
      { user_id: "u-staff", residence_id: "res-1", role: "staff", is_active: true, permissions: { "operations.rooms_availability": true } },
      { user_id: "u-off", residence_id: "res-1", role: "staff", is_active: false },
    ],
    users: [
      { id: "u-owner", email: "owner@example.com", is_active: true, is_blocked: false },
      { id: "u-staff", email: "staff@example.com", is_active: true, is_blocked: false },
      { id: "u-off", email: "off@example.com", is_active: true, is_blocked: false },
    ],
  }).client as unknown as SupabaseClient;

const run = (admin: SupabaseClient, reason = "Tasa de respuesta baja en el último mes.") =>
  setQualityVisibilityByAdmin(admin, { residenceId: "res-1", actorUserId: "adm", actorRole: "admin", newStatus: "reduced_visibility", reason });

beforeEach(() => {
  notifications.length = 0;
  mails.length = 0;
  failMail = false;
  mailQuota = true;
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("setQualityVisibilityByAdmin: aviso a la residencia (Q7)", () => {
  it("la app y el push salen con categoría, repiten el motivo y llegan solo al dueño (no al staff)", async () => {
    expect((await run(world())).status).toBe("ok");
    expect(notifications.map((n) => n.userId)).toEqual(["u-owner"]);
    for (const n of notifications) {
      expect(n.category).toBe("requests_reservations");
      expect(String(n.body)).toContain("Tasa de respuesta baja en el último mes.");
    }
  });

  it("el mail sale a quien puede recibirlo, sin el motivo ni nombres y sin hablar de revocaciones", async () => {
    await run(world());
    expect(mails.map((m) => m.to)).toEqual(["owner@example.com"]);
    const text = `${mails[0].subject} ${mails[0].html}`.toLowerCase();
    expect(text).toContain("casa norte");
    expect(text).not.toContain("tasa de respuesta");
    expect(text).not.toMatch(/revoc|estudiante|mediaci|garantiz|culpa/);
  });

  it("los tres avisos repiten el motivo, con tono positivo y sin acusar (DR80 (m))", async () => {
    for (const newStatus of ["warning", "reduced_visibility", "normal_visibility"] as const) {
      await setQualityVisibilityByAdmin(world(), { residenceId: "res-1", actorUserId: "adm", actorRole: "admin", newStatus, reason: "Motivo de prueba." });
    }
    expect(notifications).toHaveLength(3);
    for (const n of notifications) {
      expect(String(n.body)).toContain("Motivo: Motivo de prueba.");
      expect(`${n.title} ${n.body}`.toLowerCase()).not.toMatch(/revoc|garant|mediaci|deb[eé]s|incumpl|culpa|penaliz/);
    }
  });

  it("sin cuota diaria de mails, el aviso queda en la app y no rompe", async () => {
    mailQuota = false;
    expect((await run(world())).status).toBe("ok");
    expect(notifications).toHaveLength(1);
    expect(mails).toHaveLength(0);
  });

  it("si el mail falla, la acción termina bien y el aviso de la app ya salió", async () => {
    failMail = true;
    expect((await run(world())).status).toBe("ok");
    expect(notifications).toHaveLength(1);
    expect(console.error).toHaveBeenCalled();
  });

  it("el mail lleva al panel del dueño y su texto es neutro, sin tono de reproche", async () => {
    await run(world());
    expect(mails[0].html).toContain("/residence/res-1");
    expect(mails[0].html.toLowerCase()).not.toMatch(/te ayuda a gestionar|deb[eé]s|incumpl/);
  });

  it("sin motivo no cambia nada ni avisa", async () => {
    expect((await run(world(), "hi")).status).toBe("error");
    expect(notifications).toHaveLength(0);
    expect(mails).toHaveLength(0);
  });
});
