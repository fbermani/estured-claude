import { beforeEach, describe, expect, it, vi } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";

/** DR81 (h), S1: la propuesta del familiar avisa al estudiante (app y push, sin mail, sin nombre del familiar). */
const sent: Array<{ profileId: string | null | undefined; entry: Record<string, unknown> }> = [];
vi.mock("@/lib/notifications/notifyStudent", () => ({
  notifyStudentByProfileId: vi.fn(async (_admin: unknown, profileId: string | null | undefined, entry: Record<string, unknown>) => {
    sent.push({ profileId, entry });
  }),
}));

import { familyProposalCreatedCopy, notifyStudentFamilyProposalCreated } from "@/lib/family/notifyFamilyProposalCreated";

function fakeAdmin(row: Record<string, unknown> | null): SupabaseClient {
  const builder: Record<string, unknown> = {
    select: () => builder,
    eq: () => builder,
    maybeSingle: () => Promise.resolve({ data: row, error: null }),
  };
  return { from: () => builder } as unknown as SupabaseClient;
}

beforeEach(() => {
  sent.length = 0;
});

describe("S1: propuesta del familiar creada", () => {
  it("el texto da el plazo de 48 horas, aclara que nada llega a la residencia sin su aprobación y no promete disponibilidad", () => {
    const c = familyProposalCreatedCopy("Casa Norte");
    expect(c.title).toContain("Casa Norte");
    expect(c.body).toMatch(/48 horas/);
    expect(c.body).toMatch(/hasta que la apruebes/);
    expect(`${c.title} ${c.body}`).not.toMatch(/garantiz|mediaci|whatsapp|\$|usd|solicit/i);
  });

  it("avisa una vez al estudiante, con destino a las propuestas y categoría de solicitudes", async () => {
    await notifyStudentFamilyProposalCreated(fakeAdmin({ student_profile_id: "sp1", residences: { name: "Casa Norte" } }), "prop1");
    expect(sent).toHaveLength(1);
    expect(sent[0].profileId).toBe("sp1");
    expect(sent[0].entry).toMatchObject({ relatedEntityType: "family_application_proposals", relatedEntityId: "prop1", category: "requests_reservations" });
  });

  it("no avisa si la propuesta no existe y nunca lanza", async () => {
    await notifyStudentFamilyProposalCreated(fakeAdmin(null), "nada");
    expect(sent).toHaveLength(0);
    const broken = { from: () => { throw new Error("boom"); } } as unknown as SupabaseClient;
    vi.spyOn(console, "error").mockImplementation(() => {});
    await expect(notifyStudentFamilyProposalCreated(broken, "x")).resolves.toBeUndefined();
  });
});
