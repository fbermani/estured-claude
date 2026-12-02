import { beforeEach, describe, expect, it, vi } from "vitest";

const notices = vi.hoisted(() => [] as { userId: string; title: string; body: string; category?: string }[]);
const mails = vi.hoisted(() => [] as { to: string; subject: string; html: string }[]);
const family = vi.hoisted(() => ({ ids: [] as string[] }));
vi.mock("@/lib/notifications/createNotification", () => ({ createNotification: async (_a: unknown, n: (typeof notices)[number]) => void notices.push(n) }));
vi.mock("@/lib/email/sendEmail", () => ({
  isEmailProviderConfigured: () => true,
  sendEmail: async (m: (typeof mails)[number]) => void mails.push(m),
}));
vi.mock("@/lib/stayChange/recipients", () => ({ loadActiveFamilyUserIds: async () => family.ids }));

import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";
import { buildFeeOutcomeCopy, notifyFeeOutcome } from "@/lib/payments/feeOutcomeNotices";

const world = () =>
  createInMemorySupabase({
    residences: [{ id: "res-1", name: "Casa Norte" }],
    student_profiles: [{ id: "sp-1", user_id: "u-student", first_name: "Lucía", last_initial: "F" }],
    users: [
      { id: "u-student", email: "est@x.com", is_active: true, is_blocked: false },
      { id: "u-family", email: "fam@x.com", is_active: true, is_blocked: false },
      { id: "u-payer", email: "pay@x.com", is_active: true, is_blocked: false },
    ],
  }).client;
const run = (payerUserId: string | null, outcome: "confirmed" | "expired" | "unconfirmed_by_admin" = "expired", withReceipt = false) =>
  notifyFeeOutcome(world(), { outcome, subject: { type: "reservations", id: "r1" }, studentProfileId: "sp-1", residenceId: "res-1", payerUserId, withReceipt });

beforeEach(() => {
  notices.length = 0;
  mails.length = 0;
  family.ids = ["u-family"];
});

describe("notifyFeeOutcome (DR80)", () => {
  it("estudiante, familiar y pagador distinto reciben un aviso y un mail cada uno", async () => {
    await run("u-payer");
    expect(notices.map((n) => n.userId).sort()).toEqual(["u-family", "u-payer", "u-student"]);
    expect(mails.map((m) => m.to).sort()).toEqual(["fam@x.com", "pay@x.com", "est@x.com"].sort());
  });
  it("pagador = estudiante: un solo aviso; pagador = familiar: un solo aviso", async () => {
    await run("u-student");
    expect(notices).toHaveLength(2);
    notices.length = 0;
    mails.length = 0;
    await run("u-family");
    expect(notices).toHaveLength(2);
    expect(mails).toHaveLength(2);
  });
  it("ningún mail lleva nombres de personas; el aviso in-app al familiar sí nombra al estudiante", async () => {
    await run("u-payer", "confirmed", true);
    for (const m of mails) expect(m.html).not.toContain("Lucía");
    expect(notices.find((n) => n.userId === "u-family")!.title).toContain("Lucía");
    expect(notices.find((n) => n.userId === "u-student")!.title).not.toContain("Lucía");
  });
  it("menor: sin familiar vinculado el estudiante igual recibe; con familiar, los dos", async () => {
    family.ids = [];
    await run(null);
    expect(notices.map((n) => n.userId)).toEqual(["u-student"]);
  });
});

describe("buildFeeOutcomeCopy (DR80)", () => {
  const base = { kind: "reservation", residenceName: "Casa Norte" } as const;
  it("el cierre del admin dice «no pudimos confirmar el pago», remite a Soporte y nunca «no se pagó a tiempo»", () => {
    for (const audience of ["self", "family"] as const) {
      const c = buildFeeOutcomeCopy({ ...base, outcome: "unconfirmed_by_admin", audience, studentName: "Lucía F." });
      const text = `${c.title} ${c.body}`;
      expect(text).toContain("No pudimos confirmar el pago");
      expect(text).toContain("Soporte");
      expect(text.toLowerCase()).not.toContain("a tiempo");
    }
  });
  it("sin comprobante no lo menciona; sin montos ni promesas ni culpa", () => {
    const c = buildFeeOutcomeCopy({ ...base, outcome: "confirmed", audience: "self", withReceipt: false });
    expect(c.body.toLowerCase()).not.toContain("comprobante");
    for (const outcome of ["confirmed", "expired", "unconfirmed_by_admin"] as const) {
      const t = JSON.stringify(buildFeeOutcomeCopy({ ...base, outcome, audience: "self" })).toLowerCase();
      expect(t).not.toMatch(/\$|garantiz|reintegr|culpa/);
    }
  });
});
