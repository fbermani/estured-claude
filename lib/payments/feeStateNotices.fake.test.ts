import { beforeEach, describe, expect, it, vi } from "vitest";

const notices = vi.hoisted(() => [] as { userId: string; title: string; body: string; category?: string; relatedEntityType?: string }[]);
const mails = vi.hoisted(() => [] as { to: string; subject: string; html: string }[]);
const residenceEvents = vi.hoisted(() => [] as { residenceId: string; event: string; entityId: string }[]);
const family = vi.hoisted(() => ({ ids: [] as string[] }));
vi.mock("@/lib/notifications/createNotification", () => ({ createNotification: async (_a: unknown, n: (typeof notices)[number]) => void notices.push(n) }));
vi.mock("@/lib/email/sendEmail", () => ({
  isEmailProviderConfigured: () => true,
  sendEmail: async (m: (typeof mails)[number]) => void mails.push(m),
}));
vi.mock("@/lib/stayChange/recipients", () => ({ loadActiveFamilyUserIds: async () => family.ids }));
vi.mock("@/lib/residences/notifyResidenceTeam", () => ({
  notifyResidenceTeam: async (_a: unknown, p: (typeof residenceEvents)[number]) => void residenceEvents.push(p),
}));

import { createInMemorySupabase } from "@/lib/testing/inMemorySupabase";
import { notifyFeeState } from "@/lib/payments/feeStateNotices";

const world = () =>
  createInMemorySupabase({
    reservations: [{ id: "resv-1", student_profile_id: "sp-1", residence_id: "res-1", application_request_id: "app-1" }],
    residences: [{ id: "res-1", name: "Casa Norte" }],
    student_profiles: [{ id: "sp-1", user_id: "u-student", first_name: "Lucía", last_initial: "F" }],
    users: [
      { id: "u-student", email: "est@x.com", is_active: true, is_blocked: false },
      { id: "u-family", email: "fam@x.com", is_active: true, is_blocked: false },
      { id: "u-payer", email: "pay@x.com", is_active: true, is_blocked: false },
    ],
  }).client;
const run = (event: "in_review" | "window_reopened" | "paid_unconfirmed", payerUserId: string | null) =>
  notifyFeeState(world(), { event, reservationId: "resv-1", payerUserId });
const ids = () => notices.map((n) => n.userId).sort();

beforeEach(() => {
  notices.length = 0;
  mails.length = 0;
  residenceEvents.length = 0;
  family.ids = ["u-family"];
});

describe("F-6 «No recibí el pago» (in_review)", () => {
  it("avisa al estudiante aunque pague otro y a la residencia; no repite al pagador ni al familiar; sin mail", async () => {
    await run("in_review", "u-payer");
    expect(ids()).toEqual(["u-student"]);
    expect(notices[0].title).toMatch(/revisión/);
    expect(mails).toHaveLength(0);
    expect(residenceEvents).toEqual([{ residenceId: "res-1", event: "reservation_fee_in_review", entityId: "app-1" }]);
  });
  it("si el estudiante es el pagador no recibe un segundo aviso (ya tiene «Todavía no encontramos tu pago»)", async () => {
    await run("in_review", "u-student");
    expect(ids()).toEqual([]);
    expect(residenceEvents).toHaveLength(1);
  });
  it("el texto es neutro: sin «no recibí», montos, comprobante ni promesas", async () => {
    await run("in_review", "u-payer");
    const t = `${notices[0].title} ${notices[0].body}`.toLowerCase();
    expect(t).not.toMatch(/no recib|\$|comprobante|garantiz|culpa/);
  });
});

describe("F-9 plazo reabierto tras vencer (window_reopened)", () => {
  it("avisa al estudiante (si no es el pagador) con mail por el plazo, y a la residencia", async () => {
    await run("window_reopened", "u-payer");
    expect(ids()).toEqual(["u-student"]);
    expect(mails.map((m) => m.to)).toEqual(["est@x.com"]);
    expect(residenceEvents[0].event).toBe("reservation_fee_reopened");
  });
  it("estudiante pagador: no se le repite el aviso que ya recibe por el helper del pagador; la residencia igual se entera", async () => {
    await run("window_reopened", "u-student");
    expect(ids()).toEqual([]);
    expect(mails).toHaveLength(0);
    expect(residenceEvents).toHaveLength(1);
  });
});

describe("F-10 fee cobrado sin confirmar la reserva (paid_unconfirmed)", () => {
  it("avisa a estudiante, familiar, pagador y residencia, una vez cada uno y sin mail", async () => {
    await run("paid_unconfirmed", "u-payer");
    expect(ids()).toEqual(["u-family", "u-payer", "u-student"]);
    expect(mails).toHaveLength(0);
    expect(residenceEvents[0]).toMatchObject({ event: "reservation_fee_paid_unconfirmed", entityId: "app-1" });
  });
  it("pagador = estudiante o familiar: un solo aviso por persona", async () => {
    await run("paid_unconfirmed", "u-student");
    expect(ids()).toEqual(["u-family", "u-student"]);
    notices.length = 0;
    await run("paid_unconfirmed", "u-family");
    expect(ids()).toEqual(["u-family", "u-student"]);
  });
  it("el aviso al familiar nombra al estudiante; el del estudiante no; nunca promete ni dice que la reserva está confirmada", async () => {
    await run("paid_unconfirmed", "u-payer");
    expect(notices.find((n) => n.userId === "u-family")!.title).toContain("Lucía");
    expect(notices.find((n) => n.userId === "u-student")!.title).not.toContain("Lucía");
    for (const n of notices) expect(`${n.title} ${n.body}`.toLowerCase()).not.toMatch(/garantiz|\$|reserva está confirmada/);
  });
});

describe("robustez", () => {
  it("una falla al leer la reserva no lanza ni avisa", async () => {
    const empty = createInMemorySupabase({}).client;
    await expect(notifyFeeState(empty, { event: "in_review", reservationId: "nope", payerUserId: null })).resolves.toBeUndefined();
    expect(notices).toHaveLength(0);
    expect(residenceEvents).toHaveLength(0);
  });
});
